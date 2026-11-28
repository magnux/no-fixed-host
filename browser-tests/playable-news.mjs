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

test('the opening map story launches a scored flight alongside the strategy clock and pays only once', async t => {
  const page = await browser.newPage({ viewport: { width: 1536, height: 900 }, locale: 'en-US' });
  t.after(() => page.close());
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  // A repeatable route puts the toll tokens in the leftmost lane.
  await page.addInitScript(() => { Math.random = () => .12; });
  await page.clock.install();
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port);
  await startCampaign(page);
  const save = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)).campaign, CAMPAIGN_STORAGE_KEY);
  const opening = await save();
  await page.locator('#run').click();
  await page.locator('#world-atlas [data-action="read-news"]').first().click();
  const story = page.getByRole('dialog', { name: 'Dispatches' });
  await story.getByRole('button', { name: /Play.*Toll Skimmer/ }).click();
  const dock = page.locator('#arcade-dock[data-game-id="toll-skimmer"]');
  await dock.locator('canvas').waitFor();
  await page.waitForFunction(() => document.getElementById('run').getAttribute('aria-pressed') === 'true');
  await dock.getByRole('button', { name: 'Launch drone' }).click();
  await page.keyboard.press('a');
  await page.keyboard.press('d');
  await page.keyboard.press('a');
  await page.clock.runFor(60_700);
  await page.locator('#arcade-dock [data-dispatch-result]').waitFor();
  const result = await save();
  const minutesPlayed = 60 * (result.hour - opening.hour) + result.minute - opening.minute;
  assert.ok(minutesPlayed >= 59, `Only ${minutesPlayed} campaign minutes elapsed during the flight`);
  assert.equal(result.dispatch.lastResult.gameId, 'toll-skimmer');
  assert.equal(result.dispatch.lastResult.outcome, 'complete');
  assert.equal(result.dispatch.lastResult.amount, 2000);
  assert.ok(result.cash >= opening.cash + 2000);
  assert.equal(await page.locator('#newswire button[data-action="play-dispatch"]').isDisabled(), true);
  await page.reload();
  assert.equal((await save()).dispatch.lastResult.amount, 2000);
  assert.equal(await page.locator('#newswire button[data-action="play-dispatch"]').isDisabled(), true);
  assert.deepEqual(errors, []);
});
