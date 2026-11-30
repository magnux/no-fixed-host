import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { CAMPAIGN_VERSION, createGame } from '../src/game/engine.js';
import { CAMPAIGN_STORAGE_KEY, encodeCampaign, GAME_VERSION } from '../src/persistence.js';
import { QUICK_SLOT, SLOT_PREFIX, slotKey } from '../src/shell-storage.js';

let browser;
let server;
let url;
before(async () => {
  server = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false } });
  await server.listen();
  url = 'http://127.0.0.1:' + server.httpServer.address().port;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH });
});
after(async () => { await browser?.close(); await server?.close(); });

function currentSave() {
  const campaign = createGame(91);
  campaign.hour = 42;
  campaign.cash = 75_000;
  return JSON.parse(encodeCampaign(campaign));
}

const oldKey = 'no-fixed-host.campaign.0.13.0';
const fixture = JSON.parse(await readFile(new URL('../test/fixtures/campaign-0.13.json', import.meta.url), 'utf8'));
const historic = structuredClone(fixture);
historic.campaign.dispatch.active = null;

async function openCampaign(t, entries = { [CAMPAIGN_STORAGE_KEY]: currentSave() }) {
  const context = await browser.newContext();
  t.after(() => context.close());
  const page = await context.newPage();
  await page.addInitScript(data => {
    if (localStorage.getItem('test-initialized')) return;
    localStorage.setItem('test-initialized','yes');
    for (const [key,value] of Object.entries(data)) localStorage.setItem(key, JSON.stringify(value));
  }, entries);
  await page.goto(url);
  await page.locator('html:not([data-booting]) #campaign-shell').waitFor({state:'attached'});
  return page;
}
const readKey = (page,key) => page.evaluate(key => JSON.parse(localStorage.getItem(key)),key);
const readAutosave = page => readKey(page,CAMPAIGN_STORAGE_KEY);
const importFile = (page,text) => page.locator('#file').setInputFiles({
  name:'campaign.json', mimeType:'application/json',buffer:Buffer.from(text),
});

async function expectMigrated(page) {
  const result = await readAutosave(page);
  assert.equal(result.format, CAMPAIGN_VERSION);
  assert.equal(result.gameVersion, GAME_VERSION);
  const before = historic.campaign, after = result.campaign;
  assert.equal(after.hour,before.hour);
  assert.equal(after.minute,before.minute);
  assert.equal(after.origin.id,'barcelona');
  assert.deepEqual(after.sites.map(site => site.id),before.sites.map(site => site.id));
  assert.equal(after.sites[1].power,'sleep');
  assert.deepEqual(after.sites[0].boost,before.sites[0].boost);
  assert.equal(after.standby, undefined);
  assert.equal(after.cash,before.cash + before.standby.reserve);
  assert.deepEqual(after.research,before.research);
  assert.equal(after.rng,before.rng);
  assert.equal(await page.locator('#pause').getAttribute('aria-pressed'),'true');
  return result;
}

test('a 0.13 autosave upgrades once, resumes paused, and remains separate from an old tab', async t => {
  const page = await openCampaign(t, { [oldKey]:historic });
  const current = await expectMigrated(page);
  assert.deepEqual(await readKey(page,oldKey),historic);
  const peer = await page.context().newPage();
  await peer.goto(url);
  const laterOld = structuredClone(historic);
  laterOld.campaign.hour++;
  await peer.evaluate(([key,save]) => localStorage.setItem(key,JSON.stringify(save)),[oldKey,laterOld]);
  await page.reload();
  await page.locator('html:not([data-booting])').waitFor();
  assert.deepEqual(await readAutosave(page),current);
  assert.deepEqual(await readKey(page,oldKey),laterOld);
  assert.equal(await page.locator('.campaign-shell[open]').count(),0);
});

for (const [name,key] of [
  ['Quicksave',SLOT_PREFIX+'quick'], ['Barcelona checkpoint',slotKey('Barcelona checkpoint')],
  ['Automatic checkpoint',SLOT_PREFIX+'recovery.0.13.0'],
]) test('a previous '+name+' restores with its original revision and data intact',async t => {
  const slot = { name,revision:'original-revision',savedAt:3,gameVersion:'0.13.0',data:historic };
  const page = await openCampaign(t,{[CAMPAIGN_STORAGE_KEY]:currentSave(),[key]:slot});
  const shell=page.locator('#campaign-shell');
  const quick = name === 'Quicksave';
  await page.keyboard.press(quick?'Shift+Q':'l');
  if(!quick) await shell.locator('.shell-slots li').filter({hasText:name}).getByRole('button',{name:'Load'}).click();
  await shell.locator('.shell-confirm').getByRole('button',{name:'Load'}).click();
  await expectMigrated(page);
  assert.deepEqual(await readKey(page,key),slot);
  if(quick) {
    await page.keyboard.press('q');
    await page.waitForFunction(key => !!localStorage.getItem(key),QUICK_SLOT);
    assert.deepEqual(await readKey(page,key),slot);
  }
});

test('import handles a prior campaign, rejects future and unsupported releases and leaves play intact', async t => {
  const page = await openCampaign(t);
  await importFile(page,JSON.stringify(historic));
  await page.locator('#notice').filter({hasText:'Campaign imported.'}).waitFor();
  const before = await expectMigrated(page);
  const future = { ...before,gameVersion:'999.0.0' };
  const early = { ...historic,gameVersion:'0.12.0',format:11 };
  const badCity = { ...before,campaign:{...before.campaign,origin:{id:'barcelona',placeId:'coast/portland'}}};
  for (const [text,message] of [
    [JSON.stringify(future),/newer version/i], [JSON.stringify(early),/before 0.13.0/i],
    [JSON.stringify(badCity),/damaged/i], ['{',/Choose a No Fixed Host JSON/i],
  ]) {
    await importFile(page,text);
    await page.locator('#notice').filter({hasText:message}).waitFor();
    assert.deepEqual(await readAutosave(page),before);
  }
});

test('loading an unsupported named checkpoint preserves it and the current campaign', async t => {
  const key=slotKey('Earlier era');
  const slot = {name:'Earlier era',revision:'old',savedAt:10,data:{...historic,gameVersion:'0.10.0'}};
  const page=await openCampaign(t,{[CAMPAIGN_STORAGE_KEY]:currentSave(),[key]:slot});
  const before=await readAutosave(page);
  await page.keyboard.press('l');
  const shell=page.locator('#campaign-shell');
  await shell.locator('.shell-slots li').filter({hasText:'Earlier era'}).getByRole('button',{name:'Load'}).click();
  await shell.locator('.shell-confirm').getByRole('button',{name:'Load'}).click();
  await shell.getByText(/before 0.13.0/i).waitFor();
  assert.deepEqual(await readKey(page,key),slot);
  assert.deepEqual(await readAutosave(page),before);
});

test('a future autosave is preserved when starting a separate current campaign',async t => {
  const future={...currentSave(),gameVersion:'9.0.0',format:900};
  const key='no-fixed-host.campaign.9.0.0';
  const page=await openCampaign(t,{[key]:future});
  const title=page.getByRole('dialog',{name:'Title screen'});
  await title.getByRole('note').getByText(/newer version/i).waitFor();
  assert.equal(await readAutosave(page),null);
  await title.getByRole('button',{name:'Start campaign'}).click();
  assert.deepEqual(await readKey(page,key),future);
});

test('unsupported data arriving on the live key never resets the receiving campaign',async t => {
  const page = await openCampaign(t);
  const other=await page.context().newPage(); await other.goto(url);
  const before=await readAutosave(page);
  const future={...before,gameVersion:'999.0.0'};
  await other.evaluate(([key,x])=>localStorage.setItem(key,JSON.stringify(x)),[CAMPAIGN_STORAGE_KEY,future]);
  await page.locator('#notice').filter({hasText:/newer version/i}).waitFor();
  assert.equal(await page.locator('dialog[open]').count(),0);
  assert.deepEqual(await readAutosave(page),future);
  await page.locator('#step').click();
  const after=await readAutosave(page);
  assert.equal(after.campaign.regionSeed,before.campaign.regionSeed);
  assert.ok(after.campaign.hour > before.campaign.hour);
  assert.deepEqual(await readKey(page,'no-fixed-host.preserved-autosave.'+GAME_VERSION+'.1'),future);
});

test('two tabs running the current release follow each other’s campaign moves', async t => {
  const first = await openCampaign(t);
  const second = await first.context().newPage();
  await second.goto(url);
  await second.locator('html:not([data-booting]) #campaign-shell').waitFor({ state: 'attached' });
  const date = page => page.locator('#game-date').innerText();
  const waitForTime = (page, time) => page.waitForFunction(value => document.querySelector('#game-date').innerText === value, time);
  const initial = await date(first);
  await first.locator('#step').click();
  const next = await date(first);
  assert.notEqual(next, initial);
  await waitForTime(second, next);
  await second.locator('#step').click();
  const last = await date(second);
  assert.notEqual(last, next);
  await waitForTime(first, last);
  assert.equal(await first.locator('dialog[open]').count(), 0);
  assert.equal(await second.locator('dialog[open]').count(), 0);
});
