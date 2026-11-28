import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { CAMPAIGN_STORAGE_KEY } from '../src/persistence.js';
import { startCampaign } from './support/start-campaign.mjs';

let browser, server, url;
before(async () => {
  server = await createServer({ logLevel: 'error', server: { host:'127.0.0.1', port:0, hmr:false, watch:null } });
  await server.listen();
  url = 'http://127.0.0.1:' + server.httpServer.address().port;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH });
});
after(async () => { await browser?.close(); await server?.close(); });

async function fresh(t) {
  const context = await browser.newContext({ viewport:{ width:1440, height:900 } });
  t.after(() => context.close());
  const page = await context.newPage();
  await page.goto(url);
  await startCampaign(page);
  return { page, context };
}
const save = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)).campaign, CAMPAIGN_STORAGE_KEY);
const arcade = page => page.locator('#arcade-dock');

async function launch(page) {
  const dock = arcade(page);
  await dock.getByRole('button', {name:/Play Toll Skimmer/}).click();
  await dock.getByRole('button', {name:'Launch drone'}).click();
  return dock;
}

test('arcade captures only its own keys and suspends across menu and shell dialogs', async t => {
  const { page } = await fresh(t);
  const dock = await launch(page);
  const now = new Date('2026-02-01T12:00:00Z');
  await page.clock.install({ time:now });
  await page.clock.pauseAt(new Date(now.getTime() + 2000));
  await dock.locator('[data-stage]').focus();
  await page.keyboard.press('r');
  assert.equal(await page.locator('#view').getAttribute('data-view'), 'overview');
  await page.keyboard.press('d');
  await page.clock.runFor(1100);
  const hud = dock.locator('[data-hud]');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.querySelector('#menu').open);
  const held = await hud.textContent();
  assert.equal(await dock.locator('[data-dispatch-controls]').evaluate(el => el.inert), true);
  await page.clock.runFor(2300);
  assert.equal(await hud.textContent(), held);
  await page.locator('#menu [data-shell-open="about"]').click();
  const about = page.getByRole('dialog', {name:'About', exact:true});
  await about.waitFor();
  await page.clock.runFor(2200);
  assert.equal(await hud.textContent(), held);
  await page.keyboard.press('Escape');
  await about.waitFor({state:'hidden'});
  await page.clock.runFor(1700);
  assert.notEqual(await hud.textContent(), held);
  await page.locator('#nav button[data-id="research"]').click();
  assert.equal(await page.locator('#view').getAttribute('data-view'), 'research');
  assert.equal(await dock.getAttribute('data-arcade-state'), 'playing');
  await dock.locator('[data-dispatch-leave]').click();
  const state = await save(page);
  assert.equal(state.dispatch.active, null);
  assert.equal(state.dispatch.lastResult.outcome, 'abandoned');
  assert.ok(state.dispatch.cooldowns['toll-skimmer'] > 0);
});

test('a second tab reads an active dispatch passively and reloading the owning tab spends that attempt once', async t => {
  const { page, context } = await fresh(t);
  await launch(page);
  const record = (await save(page)).dispatch;
  const spectator = await context.newPage();
  await spectator.goto(url);
  await spectator.locator('#arcade-dock[data-arcade-state="interrupted"]').waitFor({state:'attached'});
  assert.equal((await save(spectator)).dispatch.active.eventId, record.active.eventId);
  assert.equal((await save(spectator)).dispatch.lastResult, null);
  assert.equal(await arcade(page).getAttribute('data-arcade-state'), 'playing');

  await page.reload();
  await page.waitForFunction(key => JSON.parse(localStorage.getItem(key)).campaign.dispatch.lastResult?.outcome === 'abandoned', CAMPAIGN_STORAGE_KEY);
  const restored = await save(page);
  assert.equal(restored.dispatch.active, null);
  assert.deepEqual(restored.dispatch.cooldowns, record.cooldowns);
  assert.deepEqual(restored.dispatch.used, record.used);
  await spectator.waitForFunction(() => document.querySelector('#arcade-dock').dataset.arcadeState === 'idle');
  assert.equal(restored.events.filter(event => event.kind === 'dispatch.result').length, 1);
});
