import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { CAMPAIGN_STORAGE_KEY } from '../src/persistence.js';
import { startCampaign } from './support/start-campaign.mjs';

let browser, server;
before(async () => {
  server = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } });
  await server.listen();
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH });
});
after(async () => { await browser?.close(); await server?.close(); });

test('a city pin opens a dispatch, a keyword yields one find across screens and the arcade stays independent', async t => {
  const page = await browser.newPage({viewport:{width:1536,height:900}, locale:'en-US'});
  t.after(() => page.close());
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port);
  await startCampaign(page);
  const save = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)).campaign, CAMPAIGN_STORAGE_KEY);
  const opening = await save();
  const pin = page.locator('#world-atlas [data-action="read-news"]').first();
  assert.equal(await pin.getAttribute('data-place-id'), opening.sites[0].placeId);
  await pin.click();
  const story = page.getByRole('dialog', {name:'Dispatches'});
  assert.equal(await story.locator('[data-action="play-dispatch"]').count(), 0);
  const word = story.getByRole('button', {name:'tokens',exact:true});
  await word.focus();
  await page.keyboard.press('Enter');
  assert.match(await story.locator('[role="status"]').innerText(), /paid \$/);
  const paid = await save();
  assert.ok(paid.cash >= opening.cash+50 && paid.cash <= opening.cash+200);
  await story.getByRole('button', {name:'Keep paused'}).click();
  assert.equal(await page.locator('#newswire [data-action="claim-bounty"]').count(), 0);
  assert.equal(await page.locator('#newswire [data-action="play-dispatch"]').count(), 0);
  await page.reload();
  await page.locator('#world-atlas [data-action="read-news"]').first().click();
  assert.equal(await story.locator('[data-action="claim-bounty"]').count(), 0);
  assert.equal((await save()).cash, paid.cash);
  assert.deepEqual(errors, []);
});

test('two clippings from the same city share an exact pin and can each be read in Spanish', async t => {
  const {createGame,log} = await import('../src/game/engine.js');
  const {encodeCampaign} = await import('../src/persistence.js');
  const {placeById} = await import('../src/game/places.js');
  const s = createGame(50);
  const first = s.events.at(-1);
  const second = log(s, 'news.bulletin', 'A university sky survey saw a moth.', {
    storyId:'skySurvey',headline:'Night survey',region:first.region,placeId:first.placeId
  });
  const page = await browser.newPage({viewport:{width:1440,height:900},locale:'es-ES'});
  t.after(() => page.close());
  await page.addInitScript(([key, save]) => localStorage.setItem(key, save), [CAMPAIGN_STORAGE_KEY,encodeCampaign(s)]);
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port);
  const pins = page.locator('#world-atlas .atlas-wire-pin');
  assert.equal(await pins.count(),1);
  assert.equal(await pins.getAttribute('data-event-ids'),[first.id,second.id].join(','));
  const pos = await pins.evaluate(pin => [parseFloat(pin.style.left),parseFloat(pin.style.top)]);
  const {lon,lat} = placeById(first.placeId);
  assert.ok(Math.abs(pos[0]-(lon+180)/3.6) < .001 && Math.abs(pos[1]-(90-lat)/1.8) < .001);
  await pins.click();
  const reader = page.locator('.chronicle-dialog');
  assert.equal(await reader.getByRole('button', {name:'polilla'}).count(),1);
  await reader.locator('button').filter({hasText:'Anterior'}).click();
  const receipt = reader.locator('[data-bounty-receipt]');
  await reader.getByRole('button',{name:'fichas',exact:true}).click();
  assert.match(await receipt.innerText(),/Recorte/);
});
