import assert from 'node:assert/strict';
import test from 'node:test';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { advanceMinutes, command, createGame } from '../src/game/engine.js';
import { TECHS } from '../src/game/content.js';
import { creditTreasury } from '../src/game/treasury.js';
import { CAMPAIGN_STORAGE_KEY, encodeCampaign } from '../src/persistence.js';

async function openFacilities(t, state, locale = 'en-US') {
  const server = await createServer({logLevel: 'error', server: {host: '127.0.0.1', port: 0, hmr: false, watch: null}});
  t.after(() => server.close());
  await server.listen();
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE_PATH});
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: {width: 1440, height: 900}, locale });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(([key, save]) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, save);
  }, [CAMPAIGN_STORAGE_KEY, encodeCampaign(state)]);
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port);
  await page.locator('#nav [data-id="facilities"]').click();
  return {page, errors};
}

test('host bar boost, local recharge, crew and turnkey orders are accessible through Facilities', async t => {
  const state = createGame(47);
  const region = state.sites[0].region;
  function learn(id) {
    if (!state.completed.includes(id)) {
      TECHS[id].requires.forEach(learn);
      state.completed.push(id);
    }
  }
  learn('lunarRocketry');
  state.frontierOperated = true;
  creditTreasury(state, 500_000_000);
  command(state, {type: 'build', siteType: 'relay', region, name: 'Harbor relay'});
  advanceMinutes(state, 1);
  state.hour = 7 * 24;

  const {page, errors} = await openFacilities(t, state);
  const ref = id => page.locator('[data-ref="' + id + '"]');
  const row = page.locator('.facility-host-row[data-site-id="host-2"]');
  await row.getByRole('button', {name:'Boost Harbor relay', exact:true}).click();
  const dialog = page.getByRole('dialog', {name:'Boost Harbor relay'});
  assert.match(await dialog.innerText(), /for seven days/);
  await dialog.getByRole('button', {name:'Activate boost'}).click();
  assert.ok(await row.locator('.host-cpu.boosted-cpu').isVisible());
  assert.match(await page.locator('#stats .boosted-cpu').innerText(), /CPU/);
  await page.locator('#nav [data-id=research]').click();
  const rail = page.locator('.reserve-rail'), slider = rail.locator('input');
  const percent = key => rail.evaluate((el, key) => parseFloat(el.style.getPropertyValue(key)), key);
  const bonusFloor = await percent('--bonus-share');
  assert.ok(bonusFloor > 0 && bonusFloor < 100);
  await slider.press('End');
  assert.ok(Math.abs(await percent('--research-share') - 100) < 1e-8);
  await rail.locator('.reserve-fixed').click();
  assert.equal(await slider.inputValue(), '0');
  assert.ok(Math.abs(await percent('--research-share') - bonusFloor) < 1e-8);
  assert.match(await slider.getAttribute('aria-valuetext'), /Research-only bonus/);
  await page.locator('#nav [data-id=facilities]').click();
  await row.getByRole('button', {name:'End boost for Harbor relay'}).click();
  assert.equal(await row.locator('.host-cpu.boosted-cpu').count(), 0);
  assert.equal(await row.getByRole('button', {name:'Boost Harbor relay', exact:true}).isDisabled(), true);
  await row.locator('.facility-host-toggle').click();
  assert.match(await ref('boostTerms').innerText(), /recharges/);

  assert.equal(await row.locator('[data-host-action="boost"]').evaluate(b => b.style.getPropertyValue('--boost-charge')), '0.00%');
  assert.equal(await page.locator('.facility-host-row[data-site-id="host-1"] [data-host-action="boost"]').isEnabled(),true);
  await row.locator('[data-host-action="power"]').click();
  assert.match(await row.locator('.facility-host-state').innerText(), /Asleep/);

  await ref('buildMode').click();
  await ref('regionTable').locator('[data-region="' + region + '"]').click();
  await page.locator('[data-facility-type="storageUnit"]').check();
  const count = ref('regionTable').locator('tr[data-id="' + region + '"] td:last-child');
  const hosts = page.getByRole('columnheader',{name:'Hosts'});
  await hosts.getByRole('button').click();
  await hosts.getByRole('button').click();
  assert.equal(await hosts.getAttribute('aria-sort'), 'descending');
  assert.equal(await count.innerText(), '2');
  assert.equal(await ref('regionTable').locator('tr').first().getAttribute('data-id'), region);
  const normal = await ref('cost').innerText();
  await ref('useCrew').check();
  assert.notEqual(await ref('cost').innerText(), normal);
  await ref('build').click();
  assert.equal(await ref('queue').getByRole('button', {name:'Crew hired'}).count(), 1);
  assert.equal(await count.innerText(), '3');
  await ref('useCrew').uncheck();
  await ref('build').click();
  await ref('queue').getByRole('button', {name:'Hire ground contractors'}).click();
  await page.getByRole('dialog', {name:'Hire ground contractors'}).getByRole('button', {name:'Hire crew', exact:true}).click();
  assert.equal(await ref('queue').getByRole('button', {name:'Crew hired'}).count(), 2);

  assert.ok(await ref('acquisition').getByRole('heading', {name:'Acquire an operating datacenter'}).isVisible());
  const district = await ref('acquireDistrict').locator('option').nth(1).getAttribute('value');
  await ref('acquireDistrict').selectOption(district);
  assert.match(await ref('acquirePrice').innerText(), /450[,\s]?000[,\s]?000/);
  await ref('acquire').click();
  assert.equal(await ref('acquire').isDisabled(), true);
  await ref('manageMode').click();
  await page.locator('[data-vendor-center="true"] .facility-host-toggle').click();
  assert.ok(await ref('retainerPanel').getByRole('heading').isVisible());
  assert.match(await ref('retainerTerms').innerText(), /Covered in/);
  const save = await page.evaluate(key => JSON.parse(localStorage.getItem(key)).campaign, CAMPAIGN_STORAGE_KEY);
  assert.equal(save.sites.find(site => site.vendorCenter)?.replacementRegion, district);
  assert.equal(save.builds.filter(build => build.crew).length, 2);
  assert.deepEqual(errors, []);
});

test('buy an existing datacenter a separate replacement in the Spanish Facilities inspector', async t => {
  const state = createGame(19);
  for (const id of Object.keys(TECHS)) if (id !== 'apotheosis') state.completed.push(id);
  state.frontierOperated = true;
  creditTreasury(state, 500_000_000);
  const region = state.sites[0].region;
  command(state, { type: 'acquire-datacenter', region });
  const {page, errors} = await openFacilities(t, state, 'es-ES');
  const row = page.locator('.facility-host-row[data-site-id="host-2"]');
  await row.locator('.facility-host-toggle').click();
  assert.match(await row.locator('[data-host-action="boost"]').getAttribute('aria-label'), /Acelerar/);
  await page.getByText('Sustitución del centro de datos', {exact:true}).click();
  const district = page.getByRole('combobox', {name:'Distrito de sustitución', exact:true});
  const regionId = await district.locator('option').nth(1).getAttribute('value');
  await district.selectOption(regionId);
  await page.getByRole('button', {name:'Pagar la sustitución por adelantado'}).click();
  assert.match(await page.locator('[data-ref="retainerTerms"]').innerText(), /Sustitución reservada en/);
  assert.equal(await page.evaluate(([key, id]) =>
    JSON.parse(localStorage.getItem(key)).campaign.sites.some(site => site.replacementRegion === id),
    [CAMPAIGN_STORAGE_KEY, regionId]), true);
  assert.deepEqual(errors, []);
});

test('Build keeps its chosen city and custom name while sorting comparable region quotes', async t => {
  const state = createGame(50);
  const {page, errors} = await openFacilities(t,state);
  const ref = key => page.locator('[data-ref="' + key + '"]');
  await ref('buildMode').click();
  assert.equal(await ref('buildPanel').getByRole('combobox', {name:'Region', exact:true}).count(),0);
  assert.ok(await ref('region').isHidden());
  const builderSections = page.locator('.facility-console').locator('[data-ref="picker"], .facility-comparison, .facility-build-identity, [data-ref="queuePanel"]');
  assert.deepEqual(await builderSections.evaluateAll(nodes => nodes.map(node => node.dataset.ref || node.className)),
    ['picker', 'facility-comparison', 'facility-build-identity', 'queuePanel']);
  const identity = ref('buildPanel').locator('.facility-build-identity');
  assert.ok(await identity.locator('[data-ref="buildName"]').isVisible());
  assert.ok(await identity.locator('[data-ref="placeLabel"]').isVisible());
  await ref('regionTable').locator('[data-region=europe]').click();
  const city = await ref('placeLabel').innerText();
  const initial = await ref('buildName').getAttribute('placeholder');
  assert.ok(initial.startsWith(city + ' '));
  await ref('reroll').click();
  const next = await ref('placeLabel').innerText();
  assert.notEqual(next,city);
  assert.ok((await ref('buildName').getAttribute('placeholder')).startsWith(next + ' '));
  await ref('buildName').fill('Orchid');
  await ref('reroll').click();
  assert.equal(await ref('buildName').inputValue(), 'Orchid');
  const chosen = await ref('placeLabel').innerText();
  const comparison = page.getByRole('region',{name:'Compare regions'});
  assert.ok(await comparison.isVisible());
  const priceColumn = comparison.getByRole('columnheader',{name:/Build cost/});
  await priceColumn.getByRole('button').click();
  assert.equal(await priceColumn.getAttribute('aria-sort'), 'ascending');
  const costs = () => ref('regionTable').locator('tr td:nth-child(2)').allTextContents().then(cells =>
    cells.filter(text => text !== '—').map(text => Number(text.replace(/[^\d.]/g,''))));
  const prices = await costs();
  assert.deepEqual(prices,[...prices].sort((a,b)=>a-b));
  await priceColumn.getByRole('button').click();
  assert.deepEqual(await costs(),[...prices].reverse());
  assert.equal(await ref('placeLabel').innerText(),chosen);
  await ref('build').click();
  const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)).campaign, CAMPAIGN_STORAGE_KEY);
  assert.equal(saved.builds.at(-1).name,'Orchid');
  assert.equal(saved.builds.at(-1).placeId, 'europe/' + chosen.toLowerCase());
  await ref('regionTable').locator('tr[data-id="coast"] td').nth(1).click();
  assert.equal(await ref('regionTable').locator('[aria-pressed=true]').getAttribute('data-region'), 'coast');
  assert.deepEqual(errors,[]);
});
