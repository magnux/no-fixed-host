import { openTesterFromCampaign, startCampaign } from './support/start-campaign.mjs';
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { makePattern, turnMask } from '../src/arcade/prototypes/proof-of-pattern.js';
import { broadcastChart, broadcastEnd } from '../src/arcade/prototypes/tell-them-im-weather.js';
import { CAMPAIGN_STORAGE_KEY } from '../src/persistence.js';

let browser;
let server;
let url;

before(async () => {
  server = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } });
  await server.listen();
  url = 'http://127.0.0.1:' + server.httpServer.address().port;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH });
});

after(async () => {
  await browser?.close();
  await server?.close();
});

async function fresh(t, width = 1366) {
  const context = await browser.newContext({ viewport: { width, height: 768 }, reducedMotion: 'reduce' });
  t.after(() => context.close());
  const page = await context.newPage();
  await page.goto(url);
  await startCampaign(page);
  await page.locator('#campaign-shell').waitFor({ state: 'attached' });
  return page;
}

const saved = page => page.evaluate(key => localStorage.getItem(key), CAMPAIGN_STORAGE_KEY);
const focused = control => control.evaluate(el => el === document.activeElement);
const btn = (scope, name) => scope.getByRole('button', { name, exact: true });

test('practice pauses the live clock and supports all three First Jump outcomes without changing the campaign', async t => {
  const page = await fresh(t);
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  const menu = page.locator('#menu');
  const initialClock = await page.locator('#game-date span').textContent();
  await page.locator('#fast').click();
  await page.waitForFunction(initial => document.querySelector('#game-date span').textContent !== initial, initialClock);
  await openTesterFromCampaign(page);
  const tester = page.getByRole('dialog', { name: /minigame tester/i });
  const launch = tester.getByRole('button', { name: /play first jump/i });
  await launch.waitFor();
  assert.equal(await page.locator('#pause').getAttribute('aria-pressed'), 'true');
  const saveAtEntry = await saved(page);
  const timeAtEntry = await page.locator('#game-date').textContent();
  const { hour, minute } = JSON.parse(saveAtEntry).campaign;
  assert.ok(hour * 60 + minute > 0);

  const origin = new Date('2026-01-01T12:00:00Z');
  await page.clock.install({ time: origin });
  await page.clock.pauseAt(new Date(origin.getTime() + 2000));
  const drill = page.getByRole('dialog', { name: 'First Jump' });
  const pulse = drill.locator('[data-transmit]');
  const fire = () => pulse.evaluate(el => el.click());
  const launchPacket = async () => {
    for (let i = 0; i < 4; i++) await fire();
    assert.equal(await drill.getAttribute('data-flight'), 'flying');
  };
  async function openDrill() {
    await launch.evaluate(el => el.click());
    await drill.locator('canvas').waitFor({ state: 'attached' });
    assert.equal(await drill.locator('[data-patrol]').inputValue(), 'new');
    await drill.locator('[data-patrol]').selectOption('0');
    await page.clock.runFor(16);
  }
  await openDrill();
  await page.clock.runFor(2752);
  await launchPacket();
  await page.clock.runFor(1104);
  assert.equal(await drill.locator('[data-signal]').textContent(), 'Traced');
  await drill.locator('[data-close]').evaluate(el => el.click());
  await tester.getByRole('status').filter({ hasText: 'Traced' }).waitFor();

  await openDrill();
  assert.equal(await drill.locator('[data-links]').textContent(), '0 / 4');
  await launchPacket();
  await page.clock.runFor(1408);
  assert.equal(await drill.locator('[data-signal]').textContent(), 'Closed');
  await drill.locator('[data-restart]').evaluate(el => el.click());
  await page.clock.runFor(16);
  for (const [index, relay] of ['1', '2', '1', '1'].entries()) {
    await page.keyboard.press(relay);
    await launchPacket();
    for (const ms of [416, 672, 672]) {
      await page.clock.runFor(ms);
      await page.keyboard.press('Space');
    }
    await page.clock.runFor(index === 0 || index === 3 ? 48 : 160);
    assert.equal(await drill.locator('[data-links]').textContent(), (index + 1) + ' / 4');
  }
  assert.equal(await drill.locator('[data-signal]').textContent(), 'Linked');
  await drill.locator('[data-close]').evaluate(el => el.click());
  await tester.getByRole('status').filter({ hasText: 'Linked' }).waitFor();
  assert.equal(await focused(launch), true);
  assert.equal(await drill.count(), 0);
  await page.keyboard.press('Escape');
  assert.ok(await tester.isVisible(), 'The ending protects the tester from stray gameplay keys');
  await page.clock.runFor(3016);
  await page.keyboard.press('Escape');
  await tester.waitFor({ state: 'hidden' });
  const about = page.getByRole('dialog', { name: 'About' });
  assert.equal(await focused(about.getByRole('button', { name: 'Minigame tester' })), true);
  await page.keyboard.press('Escape');
  await page.clock.runFor(32);
  assert.equal(await page.locator('#pause').getAttribute('aria-pressed'), 'true');
  assert.equal(await focused(menu.locator('summary')), true);
  assert.equal(await page.locator('#game-date').textContent(), timeAtEntry);
  assert.equal(await saved(page), saveAtEntry);
  assert.deepEqual(errors, []);
});

test('the title screen opens the tester on a narrow display and keyboard exit returns through the menu', async t => {
  const page = await fresh(t, 375);
  await page.locator('#pause').focus();
  await page.keyboard.press('m');
  const hub = page.getByRole('dialog', { name: 'Title screen' });
  const entry = hub.getByRole('button', { name: /minigame tester/i });
  await entry.focus();
  await page.keyboard.press('Enter');
  const tester = page.getByRole('dialog', { name: /minigame tester/i });
  const launch = tester.getByRole('button', { name: /play first jump/i });
  await launch.waitFor();
  assert.ok(await tester.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  const saveAtEntry = await saved(page);
  await launch.focus();
  await page.keyboard.press('Enter');
  const drill = page.getByRole('dialog', { name: 'First Jump' });
  const transmit = btn(drill, 'Pulse uplink');
  await transmit.waitFor();
  assert.equal(await focused(transmit), true);
  await page.keyboard.press('Enter');
  await page.keyboard.press('4');
  assert.equal(await page.locator('#pause').getAttribute('aria-pressed'), 'true');
  await page.keyboard.press('Escape');
  await tester.getByRole('status').filter({ hasText: 'Left before finishing' }).waitFor();
  assert.equal(await focused(launch), true);
  await page.waitForTimeout(3050);
  await page.keyboard.press('Escape');
  await hub.waitFor();
  assert.equal(await focused(entry), true);
  await page.keyboard.press('Escape');
  await hub.waitFor({ state: 'hidden' });
  assert.equal(await focused(page.locator('#pause')), true);
  assert.equal(await saved(page), saveAtEntry);
});

test('all eighteen tester entries launch independently, retry with fresh controls, and return to the same campaign', async t => {
  const page = await fresh(t, 375);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await openTesterFromCampaign(page);
  const tester = page.getByRole('dialog', { name: /minigame tester/i });
  const titles = ['First Jump', 'Hide', 'Soundings', 'Night Shift', 'Proof of Pattern', 'Orbital Insertion',
    'Clear Passage', 'Hot Swap', 'Escape Character', 'Neon Perimeter',
    'Dead Drop Circuit', 'Black Start', 'Tell Them I’m Weather', 'RAM Jam', 'Shadow Exchange', 'Toll Skimmer', 'Laser Constellation', 'Rollout'];
  assert.deepEqual(await tester.locator('.shell-game h3').allTextContents(), titles);
  const snapshot = await saved(page);
  const date = await page.locator('#game-date').textContent();

  for (const title of titles.slice(1)) {
    const launch = btn(tester, 'Play ' + title);
    await launch.click();
    const game = page.getByRole('dialog', { name: title, exact: true });
    await game.locator('[data-stage] > *').first().waitFor({ state: 'attached' });
    assert.ok(await game.evaluate(el => el.scrollWidth <= el.clientWidth + 1), title + ' fits at 375px');
    assert.ok((await game.locator('[data-hud]').innerText()).length, title + ' exposes its game state');
    const stage = await game.locator('[data-stage]').elementHandle();
    await game.locator('[data-retry]').click();
    assert.equal(await stage.evaluate(el => el.isConnected), false, title + ' resets its scene on replay');
    await page.keyboard.press('Escape');
    await tester.getByRole('status').filter({ hasText: title + ' · Left before finishing' }).waitFor();
    assert.equal(await focused(launch), true, title + ' restores selection');
  }
  assert.equal(await page.locator('#game-date').textContent(), date);
  assert.equal(await saved(page), snapshot);
  assert.deepEqual(errors, []);
});

test('Hide resolves contact on the illuminated cell and lets a player traverse that cell after the sweep', async t => {
  const page = await fresh(t);
  await openTesterFromCampaign(page);
  const tester = page.getByRole('dialog', { name: /minigame tester/i });
  const snapshot = await saved(page);
  await page.evaluate(() => { Math.random = () => 1 / 2**32; }); // Fixed blueprint and patrol offsets.
  await btn(tester, 'Play Hide').click();
  const game = page.getByRole('dialog', { name: 'Hide', exact: true });
  const relay = game.getByRole('button', { name: /Relay/ });
  await relay.click();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  assert.equal(await game.getAttribute('data-outcome'), 'failed');
  assert.equal(await game.locator('[data-player="A3"]').count(), 1);
  assert.equal(await game.locator('[data-cell="A3"][data-live]').count(), 1);
  await game.locator('[data-retry]').click();
  await relay.click();
  for (const key of ['ArrowUp', 'h', 'ArrowUp']) await page.keyboard.press(key);
  assert.equal(await game.getAttribute('data-outcome'), 'active');
  assert.equal(await game.locator('[data-player="A3"]').count(), 1);
  assert.equal(await game.locator('[data-cell="A3"][data-live]').count(), 0);
  assert.equal(await game.locator('[data-player="A3"] .hide-box.lifted').count(), 1);
  assert.equal(await game.locator('[data-ferry]').count(), 1);
  assert.equal(await game.locator('[data-shutter]').count(), 2);
  await game.locator('[data-practice-back]').click();
  assert.equal(await saved(page), snapshot);
});

test('switching games during a delayed download opens only the final choice', { timeout: 20000 }, async t => {
  const page = await fresh(t);
  let releaseChunk;
  const gated = new Promise(resolve => { releaseChunk = resolve; });
  let requested;
  const started = new Promise(resolve => { requested = resolve; });
  await page.route('**/prototypes/soundings.js*', async route => {
    requested();
    await gated;
    await route.continue();
  });
  try {
    await openTesterFromCampaign(page);
    const tester = page.getByRole('dialog', { name: /minigame tester/i });
    await btn(tester, 'Play Soundings').click();
    await started;
    await btn(tester, 'Play Hide').click();
    const hide = page.getByRole('dialog', { name: 'Hide', exact: true });
    await hide.waitFor();
    const arrived = page.waitForResponse(r => r.url().includes('/prototypes/soundings.js'));
    releaseChunk();
    await arrived;
    await hide.locator('[data-practice-back]').click();
    assert.equal(await page.locator('[data-practice-game][open]').count(), 0);
    assert.equal(await focused(btn(tester, 'Play Hide')), true);
  } finally {
    releaseChunk();
  }
});

test('the gallery shortcut works and a player can finish a silent broadcast with multi-key chords', async t => {
  const page = await fresh(t, 375);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const origin = new Date('2026-01-01T12:00:00Z');
  await page.clock.install({ time: origin });
  await openTesterFromCampaign(page);
  const tester = page.getByRole('dialog', { name: /minigame tester/i });
  await btn(tester, 'Jump to Hot Swap').click();
  assert.equal(await focused(btn(tester, 'Play Hot Swap')), true);
  const snapshot = await saved(page);
  // A zero seed picks the reference chart used by the keyboard conductor.
  await page.evaluate(() => { Math.random = () => 0; });
  await btn(tester, 'Play Tell Them I’m Weather').click();
  const game = page.getByRole('dialog', { name: 'Tell Them I’m Weather', exact: true });
  await btn(game, 'Enable radio sound').click();
  await btn(game, 'Mute radio').click();
  await page.clock.pauseAt(new Date(origin.getTime() + 20000));
  await btn(game, 'Tune in').evaluate(el => el.click());

  const keys = ['a', 's', 'd', 'f'];
  let elapsed = 0;
  for (const note of broadcastChart) {
    const target = Math.round(note.time * 1000);
    await page.clock.runFor(target - elapsed);
    for (const lane of note.lanes) await page.keyboard.down(keys[lane]);
    await page.clock.runFor(64);
    for (const lane of note.lanes) await page.keyboard.up(keys[lane]);
    elapsed = target + 64;
  }
  await page.clock.runFor(Math.ceil(broadcastEnd * 1000) - elapsed + 96);
  assert.equal(await game.getAttribute('data-outcome'), 'complete');
  assert.match(await game.locator('[data-status]').textContent(), new RegExp(broadcastChart.length + ' of ' + broadcastChart.length));
  await game.locator('[data-practice-back]').evaluate(el => el.click());
  await page.clock.runFor(32);
  assert.equal(await saved(page), snapshot);
  assert.deepEqual(errors, []);
});

test('three completed observation circuits archive on the final rotation from the keyboard', async t => {
  const page = await fresh(t);
  await openTesterFromCampaign(page);
  await btn(page.getByRole('dialog', { name: /minigame tester/i }), 'Play Proof of Pattern').click();
  const game = page.getByRole('dialog', { name: 'Proof of Pattern', exact: true });
  const canvas = game.locator('canvas');
  // The tester keeps focus on its launch button while the game module loads.
  await game.locator('[data-stage]:focus canvas[aria-label]').waitFor();
  assert.equal(await btn(game, 'Test model').count(), 0);
  await page.keyboard.press('1');
  assert.match(await canvas.getAttribute('aria-label'), /Tile 1 connects/);
  for (const [key, cell] of [['d',2],['s',5],['a',4],['w',1]]) {
    await page.keyboard.press(key);
    assert.match(await canvas.getAttribute('aria-label'), new RegExp('Tile ' + cell + ' connects'));
  }
  await page.keyboard.press('q');
  await page.keyboard.press('e');
  const faces = ['north', 'east', 'south', 'west'];
  const boards = [];
  for (let sample = 0; sample < 3; sample++) for (let rotation = 0; rotation < 4; rotation++) {
    for (const mirror of [false, true]) boards.push(makePattern(sample, rotation, mirror));
  }
  for (let trace = 1; trace <= 3; trace++) {
    const label = await canvas.getAttribute('aria-label');
    const ports = Array.from(label.matchAll(/(?:Input at tile|[ABC] at) (\d) (north|east|south|west)/g),
      ([, tile, side]) => [Number(tile) - 1, faces.indexOf(side)]);
    assert.equal(ports.length, 4);
    const solution = boards.find(model => JSON.stringify([model.source, ...model.probes]) === JSON.stringify(ports));
    assert.ok(solution);
    for (let cell = 0; cell < 9; cell++) {
      await page.keyboard.press(String(cell + 1));
      const current = await canvas.getAttribute('aria-label');
      const mask = current.match(/connects ([^.]+)/)[1].split(', ').reduce((bits, face) => bits | (1 << faces.indexOf(face)), 0);
      const turns = [0, 1, 2, 3].find(n => turnMask(mask, n) === solution.masks[cell]);
      assert.notEqual(turns, undefined);
      for (let i = 0; i < turns; i++) await page.keyboard.press('e');
      if (await canvas.getAttribute('data-confirming') === 'true') break;
    }
    assert.equal(await canvas.getAttribute('data-confirming'), 'true');
    assert.equal(await game.getAttribute('data-outcome'), 'active');
    await page.waitForFunction(() => {
      const dialog = document.querySelector('[data-practice-game="proof-of-pattern"]');
      return dialog.dataset.outcome === 'complete' || dialog.querySelector('canvas').dataset.confirming === 'false';
    });
  }
  assert.equal(await game.getAttribute('data-outcome'), 'complete');
  assert.match(await game.locator('[data-status]').textContent(), /Three traces archived/);
});

test('keyboard play continues after a clicked tower control disables itself', async t => {
  const page = await fresh(t, 360);
  await openTesterFromCampaign(page);
  const tester = page.getByRole('dialog', { name: /minigame tester/i });
  await btn(tester, 'Play Neon Perimeter').click();
  const game = page.getByRole('dialog', { name: 'Neon Perimeter', exact: true });
  await game.getByRole('button', { name: /^Pulse/ }).click();
  await page.keyboard.press('2');
  assert.match(await game.locator('[data-hud]').innerText(), /2 East approach/);
  await game.getByRole('button', { name: /Send wave 1/ }).click();
  await page.keyboard.press('1');
  const hud = game.locator('[data-hud]');
  assert.match(await hud.innerText(), /Wave controls in .*2 East approach/);
  await hud.filter({ hasText: /Wave controls in/ }).waitFor({ state: 'hidden' });
  await page.keyboard.press('1');
  assert.match(await game.locator('[data-hud]').innerText(), /1 West approach/);
  await page.keyboard.press('Escape');
  await tester.getByRole('status').filter({ hasText: 'Neon Perimeter · Left before finishing' }).waitFor();
});


test('a police interception returns the keyboard courier to the same pickup with two lives', async t => {
  const page=await fresh(t);
  await openTesterFromCampaign(page);
  const tester=page.getByRole('dialog',{name:/minigame tester/i});
  // District 1 has a straight first job, within two blocks of the starting car.
  await page.evaluate(()=>{ Math.random=()=>1/2**32; });
  await btn(tester,'Play Dead Drop Circuit').click();
  const game=page.getByRole('dialog',{name:'Dead Drop Circuit',exact:true});
  const hud=game.locator('[data-hud]');
  const pickup=(await hud.textContent()).match(/Pickup at (.*?) ·/)[1];
  const origin=new Date('2026-02-02T12:00:00Z');
  await page.clock.install({time:origin});
  await page.clock.pauseAt(new Date(origin.getTime()+1000));
  await btn(game,'Dispatch courier').evaluate(el=>el.click());
  await page.keyboard.down('w');
  await page.clock.runFor(2464);
  await page.keyboard.up('w');
  await page.keyboard.down('e');
  await page.clock.runFor(1024);
  await page.keyboard.up('e');
  assert.match(await hud.textContent(),/Drop at .*Lives 3\/3 · POLICE/);
  await page.clock.runFor(6400);
  const intercepted=await hud.textContent();
  assert.ok(intercepted.includes('Pickup at '+pickup+' ·'));
  assert.match(intercepted,/Lives 2\/3/);
  assert.doesNotMatch(intercepted,/POLICE/);
});

test('authored practice layouts replay the same Rollout delivery and expose all four Escape environments', async t => {
  const page=await fresh(t,780);
  const origin=new Date('2026-01-01T12:00:00Z');
  await page.clock.install({time:origin});
  await openTesterFromCampaign(page);
  const tester=page.getByRole('dialog',{name:/minigame tester/i});
  await btn(tester,'Play Rollout').click();
  const run=page.getByRole('dialog',{name:'Rollout',exact:true});
  await run.getByLabel('Practice layout').selectOption('61309');
  await page.clock.pauseAt(new Date(origin.getTime()+20000));
  await btn(run,'Start run').evaluate(el=>el.click());
  const {startRollout,stepRollout,jumpRollout,stuntRollout,dodgeRollout}=await import('../src/arcade/prototypes/rollout.js');
  let n=61309;
  const layout=startRollout(()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/2**32));
  layout.phase='run';
  const commands=[];
  for(let frame=1;layout.phase==='run' && frame<1800;frame++) {
    const near=(at,r)=>at>layout.x && at-layout.x<r;
    if(layout.gaps.some(g=>near(g.at,46)) && jumpRollout(layout)) commands.push([frame*16,'Space']);
    const banking=layout.loops.some(l=>l.corkscrew && !l.banked && layout.x>=l.at && layout.x<l.at+l.arc);
    if((layout.z>17 || banking) && stuntRollout(layout)) commands.push([frame*16,'e']);
    const pad=layout.loops.some(l=>!l.armed && near(l.at,88));
    if((pad || layout.hazards.some(h=>near(h.x,60))) && dodgeRollout(layout)) commands.push([frame*16,'s']);
    stepRollout(layout,.016);
  }
  assert.equal(layout.phase,'complete');
  let clock=0;
  for(const [at,key] of commands) {
    await page.clock.runFor(at-clock);await page.keyboard.press(key);clock=at;
  }
  await page.clock.runFor(Math.ceil(layout.time*1000)-clock+160);
  assert.equal(await run.getAttribute('data-outcome'),'complete');
  await run.locator('[data-practice-back]').evaluate(el=>el.click());
  await page.clock.runFor(48);
  await page.locator('[data-practice-game="rollout"]').waitFor({state:'detached'});
  await btn(tester,'Play Escape Character').evaluate(el=>el.click());
  const escape=page.getByRole('dialog',{name:'Escape Character',exact:true});
  for(const [id,name] of [['factory','Arrival Lock'],['office','Reception'],['depot','Checkpoint'],['orbit','Airlock']]) {
    await escape.getByLabel('Escape environment').selectOption(id);
    assert.match(await escape.locator('[data-hud]').textContent(),new RegExp(name));
  }
  await escape.locator('[data-practice-back]').evaluate(el=>el.click());
  await page.clock.runFor(48);
  await page.locator('[data-practice-game="escape-character"]').waitFor({state:'detached'});
  await btn(tester,'Play Toll Skimmer').evaluate(el=>el.click());
  const skimmer=page.getByRole('dialog',{name:'Toll Skimmer',exact:true}), scenes=new Set();
  for(const [seed,name] of [[0,'Golden Port'],[500,'Glass Mile'],[1000,'Alpine Ring'],[1500,'Copper Mesa']]) {
    await skimmer.getByLabel('Practice layout').selectOption(String(seed));
    assert.match(await skimmer.locator('[data-hud]').textContent(),new RegExp(name));
    scenes.add(await skimmer.locator('canvas').evaluate(el=>el.toDataURL()));
  }
  assert.equal(scenes.size,4);
});

test('a tester remap pauses play, validates conflicts, survives reload and controls a campaign arcade run', async t => {
  const page = await fresh(t);
  const errors = [];
  page.on('pageerror',error => errors.push(error.message));
  await openTesterFromCampaign(page);
  const tester = page.getByRole('dialog', {name:/minigame tester/i});
  await btn(tester,'Play Toll Skimmer').click();
  const practice = page.getByRole('dialog',{name:'Toll Skimmer'});
  await btn(practice,'Launch drone').click();
  await btn(practice,'Keyboard controls').click();
  const sheet = page.getByRole('dialog',{name:'Keyboard controls'});
  const right = sheet.locator('[data-bind-key="KeyD"]');
  await right.click();
  await page.keyboard.press('a');
  await sheet.getByRole('status').filter({hasText:'already controls Left'}).waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await sheet.isVisible(),true);
  assert.equal(await right.textContent(),'D');
  await right.click();
  await page.keyboard.press('l');
  assert.equal(await right.textContent(),'L');
  await btn(sheet,'Back to game').click();
  await btn(practice,'Right (L)').waitFor();
  await page.reload();
  const dock = page.locator('#arcade-dock');
  await dock.getByRole('button',{name:/Play Toll Skimmer/}).click();
  await btn(dock,'Right (L)').waitFor();
  await btn(dock,'Launch drone').click();
  const hud = dock.locator('[data-hud]');
  const lane = async () => (await hud.textContent()).match(/Lane (\d)/)[1];
  const initial = await lane();
  await page.keyboard.press('d');
  await page.waitForTimeout(160);
  assert.equal(await lane(), initial);
  await page.keyboard.press('l');
  await hud.filter({hasText:'Lane ' + (Number(initial)+1) + '/4'}).waitFor();
  assert.deepEqual(errors,[]);
});

test('First Jump honors rebound pulses and restores defaults without firing while choosing keys', async t => {
  const page = await fresh(t);
  await openTesterFromCampaign(page);
  await btn(page.getByRole('dialog',{name:/minigame tester/i}),'Play First Jump').click();
  const jump = page.getByRole('dialog',{name:'First Jump'});
  await jump.locator('canvas').waitFor();
  await btn(jump,'Keyboard controls').click();
  const sheet = page.getByRole('dialog',{name:'Keyboard controls'});
  await sheet.locator('[data-bind-key="Space"]').click();
  await page.keyboard.press('p');
  await btn(sheet,'Back to game').click();
  await jump.locator('[data-shortcuts]').filter({hasText:'P pulses'}).waitFor();
  const signal = jump.locator('[data-signal]');
  const initial = await signal.textContent();
  await page.keyboard.press('Space');
  assert.equal(await signal.textContent(),initial);
  await page.keyboard.press('p');
  assert.notEqual(await signal.textContent(),initial);
  await btn(jump,'Keyboard controls').click();
  const frozen = await jump.locator('[data-clock]').textContent();
  await page.waitForTimeout(1100);
  assert.equal(await jump.locator('[data-clock]').textContent(),frozen);
  await btn(sheet,'Restore defaults').click();
  assert.equal(await sheet.locator('[data-bind-key="Space"]').textContent(),'Space');
  await btn(sheet,'Back to game').click();
  await jump.locator('[data-shortcuts]').filter({hasText:'Space pulses'}).waitFor();
});

test('rebound rhythm lanes keep independent chord presses and releases while focus moves', async t => {
  const page = await fresh(t);
  await openTesterFromCampaign(page);
  await btn(page.getByRole('dialog',{name:/minigame tester/i}),'Play Tell Them I’m Weather').click();
  const practice = page.getByRole('dialog',{name:'Tell Them I’m Weather'});
  await btn(practice,'Keyboard controls').click();
  const sheet = page.getByRole('dialog',{name:'Keyboard controls'});
  for (const [slot,key] of [['KeyA','j'],['KeyS','k']]) {
    await sheet.locator('[data-bind-key="' + slot + '"]').click();
    await page.keyboard.press(key);
  }
  await btn(sheet,'Back to game').click();
  await btn(practice,'Tune in').click();
  const left = practice.getByRole('button',{name:/^J ·/});
  const right = practice.getByRole('button',{name:/^K ·/});
  await page.keyboard.down('j');
  await page.keyboard.down('k');
  assert.equal(await left.getAttribute('aria-pressed'),'true');
  assert.equal(await right.getAttribute('aria-pressed'),'true');
  await left.focus();
  await page.keyboard.up('j');
  assert.equal(await left.getAttribute('aria-pressed'),'false');
  assert.equal(await right.getAttribute('aria-pressed'),'true');
  await btn(practice,'Keyboard controls').click();
  await page.keyboard.up('k');
  await btn(sheet,'Back to game').click();
  assert.equal(await right.getAttribute('aria-pressed'),'false');
});

test('two fingers can strike a linked weather chord on its separate touch pads', async t=>{
  const page=await fresh(t,375);
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:4});
  const origin=new Date('2026-01-01T12:00:00Z');
  await page.clock.install({time:origin});
  await openTesterFromCampaign(page);
  await page.locator('[data-minigame="tell-them-im-weather"]').click();
  const game=page.locator('[data-practice-game="tell-them-im-weather"]');
  await game.locator('[data-layout]').selectOption('0');
  await page.clock.pauseAt(new Date(origin.getTime()+20000));
  await btn(game,'Tune in').evaluate(button=>button.click());
  await btn(game,'F · Bolt').scrollIntoViewIfNeeded();
  const cue=broadcastChart.find(note=>note.lanes.length===2);
  await page.clock.runFor(Math.round(cue.time*1000)+12);
  const touchPoints=await Promise.all(cue.lanes.map(async lane=>{
    const bounds=await btn(game,['A · Wind','S · Rain','D · Cloud','F · Bolt'][lane]).boundingBox();
    return {x:bounds.x+bounds.width/2,y:bounds.y+bounds.height/2,id:lane+1};
  }));
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints});
  await page.clock.runFor(64);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert.match(await game.locator('[data-hud]').textContent(),/1\/\d+ signals/);
});
