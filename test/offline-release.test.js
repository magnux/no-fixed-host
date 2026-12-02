import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';
import { offlineRelease } from '../scripts/offline/build.mjs';

const origin = 'https://game.example/no-fixed-host/';

async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), 'nfh-release-'));
  t.after(() => rm(dir, {recursive:true, force:true}));
  await mkdir(join(dir, 'assets'));
  const server = new Map(), storage = new Map(), requests = [], workers = [];
  let offline = false;
  const caches = {
    keys: async () => [...storage.keys()],
    async open(name) {
      if (!storage.has(name)) storage.set(name, new Map());
      const files = storage.get(name);
      return {
        match: async path => files.get(path)?.clone(),
        keys: async () => [...files.keys()].map(url => ({url})),
        put: async (path, response) => files.set(path, response.clone()),
      };
    },
    delete: async name => storage.delete(name),
  };
  async function build(version) {
    await writeFile(join(dir,'index.html'), '<title>NFH ' + version + '</title>');
    await writeFile(join(dir,'assets/game.js'), 'game-v' + version);
    await writeFile(join(dir,'assets/unplayed.js'), 'minigame');
    const plugin = offlineRelease();
    plugin.configResolved({root:dir,build:{outDir:'.'}});
    plugin.closeBundle();
    for (const file of ['assets/game.js','assets/unplayed.js','offline-start.txt','sw.js']) server.set(file, await readFile(join(dir,file),'utf8'));
    const worker = server.get('sw.js');
    workers.push(worker);
    return worker;
  }
  function boot(source) {
    const handlers = {}, sent = [];
    const clients = { matchAll: async () => [{ url:origin, postMessage:msg => sent.push(msg) }], claim:async () => {} };
    vm.runInNewContext(source, {
      URL, Headers, Response, crypto:webcrypto, Uint8Array, caches,
      self:{registration:{scope:origin},clients,addEventListener:(type, fn) => { handlers[type] = fn; }},
      fetch: async (url, options) => {
        if (String(url) === origin && options.method === 'HEAD' && !offline) {
          return new Response(null, {headers:{'Content-Security-Policy':"default-src 'self'"}});
        }
        const path = String(url).slice(origin.length);
        requests.push(path);
        if (offline || !server.has(path)) throw Error('Disconnected');
        return new Response(server.get(path));
      },
    });
    function emit(type, payload = {}) {
      let result;
      handlers[type]({ ...payload, waitUntil:p => { result = p; }, respondWith:p => { result = p; } });
      return result;
    }
    return {
      install:() => emit('install'), activate:() => emit('activate'),
      check:() => emit('message', {data:{type:'check'},source:{postMessage:msg => sent.push(msg)}}), sent,
      fetch:(path, navigation = false) => emit('fetch', {request:{method:'GET',mode:navigation?'navigate':'cors',url:new URL(path, origin).href}}),
    };
  }
  return { build, boot, requests, server, goOffline: value => { offline = value; } };
}

test('reopening a complete installation serves its entry and unplayed chunks offline under a subpath', async t => {
  const f = await fixture(t);
  const bytes = await f.build('1');
  const first = f.boot(bytes);
  await first.install();
  await first.activate();
  f.goOffline(true);
  f.requests.length = 0;
  // A brand new worker has no in-memory state from the previous visit.
  const cold = f.boot(bytes);
  await cold.check();
  assert.equal(cold.sent.at(-1).type, 'ready');
  const page = await cold.fetch('?bookmark', true);
  assert.match(page.headers.get('Content-Type'), /text\/html/);
  assert.equal(page.headers.get('Content-Security-Policy'), "default-src 'self'");
  assert.equal(await page.text(), '<title>NFH 1</title>');
  assert.equal(await (await cold.fetch('assets/unplayed.js')).text(), 'minigame');
  assert.equal(cold.fetch('../other', true), undefined);
  assert.deepEqual(f.requests, []);
});

test('a corrupt or interrupted update keeps the prior release playable and reuses verified files on retry', async t => {
  const f = await fixture(t);
  const original = f.boot(await f.build('1'));
  await original.install();
  await original.activate();
  const nextBytes = await f.build('2');
  const valid = f.server.get('assets/game.js');
  f.server.set('assets/game.js', 'WRONG!!');
  f.requests.length = 0;
  await assert.rejects(f.boot(nextBytes).install(), /Changed asset/);
  assert.equal(f.requests.includes('assets/unplayed.js'), false);
  f.goOffline(true);
  assert.equal(await (await original.fetch('index.html', true)).text(), '<title>NFH 1</title>');
  assert.equal(await (await original.fetch('assets/game.js')).text(), 'game-v1');
  f.goOffline(false);
  f.server.set('assets/game.js', valid);
  f.requests.length = 0;
  const resumed = f.boot(nextBytes);
  await resumed.install();
  await resumed.activate();
  assert.deepEqual(f.requests, ['assets/game.js']);
  assert.equal(await (await resumed.fetch('index.html', true)).text(), '<title>NFH 2</title>');
});
