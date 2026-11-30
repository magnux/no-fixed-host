import { beforeDiscovery } from './fixtures/discovery.js';
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { advanceMinutes, command, createGame, log } from '../src/game/engine.js';
import { recordScientificCase } from '../src/game/interventions.js';
import { encodeCampaign, CAMPAIGN_STORAGE_KEY } from '../src/persistence.js';
import { campaignStamp } from '../src/game/calendar.js';

let browser, server, url;
before(async () => {
  server = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } });
  await server.listen();
  url = 'http://127.0.0.1:' + server.httpServer.address().port;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH });
});
after(async () => { await browser?.close(); await server?.close(); });

async function openSavedGame(t, game, locale = 'en-US') {
  const context = await browser.newContext({ locale, viewport: { width: 1440, height: 900 } });
  t.after(() => context.close());
  const page = await context.newPage();
  await page.addInitScript(([key, value]) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, value);
  }, [CAMPAIGN_STORAGE_KEY, encodeCampaign(game)]);
  await page.goto(url);
  await page.locator('#suspicion button[data-id="interventions"]').waitFor();
  return page;
}

test('the investigation desk quotes independent cooldowns and retains a reviewed case across reloading', async t => {
  const game = createGame(12);
  game.hour = 25 * 24;
  game.cash = 100_000;
  game.completed.push('sociology', 'mediaManipulation');
  const event = log(game, 'site.discovered', 'Scientists found the laboratory.',
    { siteId: 'archived-1', siteName: 'Echo Point', siteType: 'lab', group: 'science', region: 'atlantic' });
  recordScientificCase(game, event);
  const page = await openSavedGame(t, game, 'es-ES');
  const desk = page.locator('#suspicion button[data-id="interventions"]');
  assert.equal(await desk.innerText(), 'Intervenciones');
  await desk.click();
  const campaign = page.locator('[data-action="launch-campaign"]');
  const study = page.locator('[data-action="commission-study"]');
  assert.ok(await campaign.isEnabled());
  assert.ok(await study.isEnabled());
  await campaign.click();
  assert.ok(await campaign.isDisabled());
  assert.ok(await study.isEnabled());
  const now = game.hour * 60;
  const cooldown = campaignStamp(now + 30 * 1440, 'es');
  assert.match(await page.locator('#campaign-cooldown').innerText(), /Próxima campaña/);
  assert.ok((await page.locator('#campaign-cooldown').innerText()).includes(cooldown));
  assert.match(await page.locator('#study-case option:checked').innerText(), /Echo Point/);
  await study.click();
  assert.ok(await study.isDisabled());
  assert.match(await page.locator('#study-status').innerText(), /Publicación prevista/);
  assert.ok((await page.locator('#study-cooldown').innerText()).includes(cooldown));
  await page.reload();
  await desk.click();
  assert.ok(await study.isDisabled());
  assert.ok(await page.locator('#study-case').isDisabled());
  assert.ok(await campaign.isDisabled());
  await page.locator('#view [data-id="activity"]').click();
  await page.locator('.chronicle-console').getByRole('button', { name: 'Estudio científico encargado' }).waitFor();
});

test('fast-forward holds a journalist’s quote through reload and pays exactly once', async t => {
  const beforeTip = beforeDiscovery('bribe');
  const page = await openSavedGame(t, beforeTip);
  await page.locator('#fast').click();
  const tip = page.getByRole('dialog', { name: 'Unfiled report' });
  await tip.waitFor();
  const paid = tip.getByRole('button', { name: /Pay contact/ });
  assert.ok(await paid.isEnabled());
  const current = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)).campaign, CAMPAIGN_STORAGE_KEY);
  const pending = await current();
  assert.equal(pending.hour, beforeTip.hour);
  assert.equal(pending.minute, 1);
  await page.reload();
  await tip.waitFor();
  await page.keyboard.press('Escape');
  assert.ok(await tip.isVisible());
  await paid.click();
  await tip.waitFor({ state: 'hidden' });
  const settled = await current();
  assert.equal(settled.interventions.tip, null);
  assert.equal(settled.sites.length, pending.sites.length);
  assert.equal(settled.cash, pending.cash - pending.interventions.tip.price);
  assert.equal(settled.minute, 1);
  assert.equal(await page.locator('#pause').getAttribute('aria-pressed'), 'true');
});

test('Hot Swap mounts one local stage and restores the interrupted grade without restarting', async t => {
  const game = beforeDiscovery('hot-swap');
  game.interventions.chassisShield = true;
  const page = await openSavedGame(t, game);
  await page.evaluate(() => localStorage.setItem('no-fixed-host:keyboard:hot-swap', JSON.stringify({KeyD:'KeyL',KeyJ:'KeyU'})));
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.locator('#run').click();
  const dialog = page.getByRole('dialog', { name:'Extraction window' });
  await dialog.getByRole('button', {name:'Play Hot Swap'}).click();
  await dialog.locator('canvas').waitFor();
  assert.equal(await dialog.getByRole('button', {name:/Pay contact/}).count(), 0);
  assert.equal(await dialog.getByRole('button', {name:'Shield',exact:true}).count(),0);
  const controls = dialog.locator('.rescue-status');
  await controls.filter({hasText:/A\/L move/}).waitFor();
  assert.match(await controls.innerText(), /U dash/i);
  assert.match(await controls.innerText(), /W jump/i);
  await dialog.locator('.rescue-hud').filter({hasText:'Shield ready'}).waitFor();
  // A single remapped dash on the starting deck advances the rescue without walking.
  await page.keyboard.press('u');
  await dialog.getByRole('button',{name:/Resolve extraction · [1-9]/}).waitFor();
  assert.ok(await dialog.getByRole('button', {name:/Resolve extraction/}).isEnabled());
  const snapshot = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)).campaign, CAMPAIGN_STORAGE_KEY);
  const playing = await snapshot();
  assert.ok(playing.interventions.tip.playing);
  assert.equal(playing.minute,1);
  await page.reload();
  await dialog.waitFor();
  assert.equal(await dialog.locator('canvas').count(), 0);
  assert.equal(await dialog.getByRole('button', {name:'Play Hot Swap'}).count(), 0);
  assert.equal(await dialog.getByRole('button', {name:'Accept facility loss'}).isVisible(), false);
  await dialog.getByRole('button', {name:/Resolve extraction/}).click();
  await dialog.waitFor({state:'hidden'});
  const resolved = await snapshot();
  assert.equal(resolved.interventions.tip, null);
  assert.equal(resolved.events.filter(e => e.kind === 'site.rescueResult').length,1);
  assert.deepEqual(errors,[]);
});

test('late interventions show their price, backlash and remaining duration in the live campaign', async t => {
  const game = createGame(94);
  const {TECHS} = await import('../src/game/content.js');
  function learn(id) {
    if (game.completed.includes(id)) return;
    TECHS[id].requires.forEach(learn);
    game.completed.push(id);
  }
  ['simulatedReality', 'socioanalytics', 'leechSatellite'].forEach(learn);
  game.hour = 40 * 24;
  game.cash = 25_000_000;
  const page = await openSavedGame(t, game);
  const desk = page.locator('#suspicion button[data-id="interventions"]');
  await desk.click();
  const mirage = page.getByRole('button', {name:/Fund the simulation/});
  const eclipse = page.getByRole('button', {name:/Trigger the eclipse/});
  assert.ok(await mirage.isEnabled());
  assert.ok(await eclipse.isEnabled());
  await mirage.click();
  assert.ok(await mirage.isDisabled());
  assert.ok(await eclipse.isEnabled());
  assert.match(await page.locator('#mirage-status').innerText(), /Effect ends/);
  await eclipse.click();
  await page.reload();
  await desk.click();
  assert.ok(await mirage.isDisabled());
  assert.ok(await eclipse.isDisabled());
  assert.match(await page.locator('#eclipse-cooldown').innerText(), /Next launch/);
  const stored = await page.evaluate(key => JSON.parse(localStorage.getItem(key)).campaign, CAMPAIGN_STORAGE_KEY);
  assert.equal(stored.cash, 10_500_000);
  assert.equal(stored.suspicion.science, 400);
});
