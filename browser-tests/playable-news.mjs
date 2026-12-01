import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { placeById } from '../src/game/places.js';
import { REGIONS, TECHS } from '../src/game/content.js';
import { createGame,command } from '../src/game/engine.js';
import { issueAttention } from '../src/game/attention.js';
import { encodeCampaign, CAMPAIGN_STORAGE_KEY } from '../src/persistence.js';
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
  const city=placeById(opening.sites[0].placeId);
  const dateline=city.name + ' · ' + REGIONS[city.region].name;
  assert.ok((await pin.getAttribute('aria-label')).includes(dateline));
  assert.ok((await page.locator('#newswire').innerText()).includes(dateline));
  await pin.click();
  const story = page.getByRole('dialog', {name:'Dispatches'});
  assert.ok((await story.innerText()).includes(dateline));
  assert.equal(await story.locator('[data-action="play-dispatch"]').count(), 0);
  const word = story.getByRole('button', {name:'tokens',exact:true});
  const glint = await word.evaluate(node => {
    const style = getComputedStyle(node);
    return [style.animationName, style.animationDelay, style.animationDuration];
  });
  assert.deepEqual(glint, ['clipping-glint', '1s', '0.2s']);
  await word.focus();
  await page.keyboard.press('Enter');
  assert.match(await story.locator('[role="status"]').innerText(), /paid \$/);
  const paid = await save();
  assert.ok(paid.cash >= opening.cash+50 && paid.cash <= opening.cash+200);
  await story.getByRole('button', {name:'Keep paused'}).click();
  const notice = page.locator('.playback-feedback #notice');
  assert.match(await notice.innerText(), /paid \$/);
  const noticeBox = await notice.boundingBox();
  const controlsBox = await page.locator('.playback-transport').boundingBox();
  assert.ok(noticeBox.x >= controlsBox.x + controlsBox.width - 1);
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

async function visitCampaign(page, campaign) {
  await page.addInitScript(([key, save]) => localStorage.setItem(key, save), [CAMPAIGN_STORAGE_KEY,encodeCampaign(campaign)]);
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port);
}

test('co-located arcade and news signals remain individually playable and readable by keyboard', async t => {
  const s=createGame(50);
  issueAttention(s,['hide']);
  const [flight,sweep]=s.dispatch.offers;
  const page=await browser.newPage({viewport:{width:1536,height:900},locale:'en-US'});
  t.after(()=>page.close());
  await visitCampaign(page,s);
  const atlas=page.locator('#world-atlas');
  const news=atlas.locator('.atlas-wire-pin');
  const pins=atlas.locator('.atlas-arcade-pin');
  assert.equal(await pins.count(),2);
  const city=placeById(sweep.placeId), dateline=city.name + ' · ' + REGIONS[city.region].name;
  const centers=[];
  for(const marker of [news,pins.nth(0),pins.nth(1)]) {
    assert.equal(await marker.getAttribute('data-place-id'),city.id);
    assert.ok((await marker.getAttribute('aria-label')).includes(dateline));
    const box=await marker.boundingBox();
    const point=[box.x+box.width/2,box.y+box.height/2];
    for(const [x,y] of centers) assert.ok(Math.hypot(point[0]-x,point[1]-y)>=20);
    centers.push(point);
  }
  assert.ok((await page.locator('.arcade-offer').first().innerText()).includes(dateline));
  const chosen=atlas.locator('.atlas-arcade-pin[data-event-id="'+sweep.eventId+'"]');
  await chosen.focus(); await page.keyboard.press('Enter');
  await page.locator('[data-arcade-state="playing"][data-game-id="hide"]').waitFor();
  assert.equal(await pins.count(),0);
  await page.locator('[data-dispatch-leave]').click();
  await atlas.locator('.atlas-arcade-pin[data-event-id="'+flight.eventId+'"]').waitFor();
  assert.equal(await chosen.count(),0);
  await news.click();
  assert.ok((await page.getByRole('dialog',{name:'Dispatches'}).innerText()).includes(dateline));
});

test('ranked arcade offers show the same category and scaled cap on the map and in the dock', async t => {
  const state = createGame(5);
  issueAttention(state,['neon-perimeter']);
  const page = await browser.newPage({viewport:{width:1440,height:900}, locale:'es-ES'});
  t.after(() => page.close());
  await visitCampaign(page,state);

  const [flight, perimeter] = state.dispatch.offers;
  assert.equal(flight.rank,1);
  assert.equal(perimeter.rank,2);
  for (const [offer, category, label, amount] of [[flight,'money','Dinero','667'], [perimeter,'concealment','Ocultación','10 %']]) {
    const pin = page.locator('.atlas-arcade-pin[data-event-id="' + offer.eventId + '"]');
    const row = page.locator('.arcade-offer[data-event-id="' + offer.eventId + '"]');
    const rank = 'Rango ' + offer.rank + ' de 3';
    for (const control of [pin,row]) {
      const spoken = await control.getAttribute('aria-label');
      assert.ok(spoken.includes(rank) && spoken.includes(label) && spoken.includes(amount));
      assert.equal(await control.getAttribute('data-reward-category'),category);
      assert.equal(await control.locator('.arcade-rank path').count(),offer.rank);
    }
    await page.keyboard.press('Tab');
    await pin.focus();
    assert.ok((await page.locator('.atlas-hint:visible').innerText()).includes(rank));
    assert.ok((await row.innerText()).includes(amount));
  }
  await page.keyboard.press('Enter');
  await page.locator('[data-arcade-state="playing"][data-game-id="neon-perimeter"]').waitFor();
  const active = await page.evaluate(key => JSON.parse(localStorage.getItem(key)).campaign.dispatch.active, CAMPAIGN_STORAGE_KEY);
  assert.equal(active.rank,perimeter.rank);
});

test('remote orders appear at the matching station, and expired invites leave the atlas and dock', async t => {
  const s=createGame(56);
  s.completed=Object.keys(TECHS).filter(id=>!['apotheosis','continuity'].includes(id)); s.cash=1e9;
  command(s,{type:'build',region:'orbit',siteType:'orbitalServer'});
  issueAttention(s,['laser-constellation']);
  const contract=s.dispatch.offers.find(o=>o.gameId==='laser-constellation');
  const page=await browser.newPage({viewport:{width:1536,height:900},locale:'en-US'});
  t.after(()=>page.close());
  await visitCampaign(page,s);
  const station = page.locator('.atlas-station[data-station="orbit"]');
  const launcher = station.locator('[data-space-open]');
  if (await launcher.isVisible()) {
    await launcher.click();
    await station.locator('dialog[open] .space-chart').waitFor();
  }
  const marker=page.locator('.atlas-station[data-station="orbit"] .atlas-arcade-pin[data-event-id="'+contract.eventId+'"]');
  await marker.waitFor();
  assert.equal(await marker.getAttribute('data-place-id'),s.builds[0].placeId);
  const anchor = station.locator('.space-place[data-place="'+s.builds[0].placeId+'"]');
  assert.deepEqual(await marker.evaluate(node => [node.style.left,node.style.top]),
    await anchor.evaluate(node => [node.style.left,node.style.top]));
  const stale=await browser.newPage({viewport:{width:1536,height:900},locale:'en-US'});
  t.after(()=>stale.close());
  s.hour=72;
  await visitCampaign(stale,s);
  await stale.locator('#world-atlas').waitFor();
  assert.equal(await stale.locator('.atlas-arcade-pin,.arcade-offer').count(),0);
});

test('a Spanish correspondent article publishes at its own city and pays its clipping from the map', async t => {
  const { advanceMinutes } = await import('../src/game/engine.js');
  const campaign = createGame(23);
  advanceMinutes(campaign, 40);
  const article = campaign.events.find(event => event.storyId === 'wire-two-ledgers');
  assert.ok(article);
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: 'es-ES' });
  t.after(() => page.close());
  await visitCampaign(page, campaign);
  await page.locator('#world-atlas .atlas-wire-pin[data-place-id="' + article.placeId + '"]').click();
  const reader = page.locator('.chronicle-dialog');
  assert.match(await reader.innerText(), /Dos bancos liquidan un envío mientras esperan los melocotones/);
  await reader.getByRole('button', { name: 'palés', exact: true }).click();
  assert.match(await reader.locator('[data-bounty-receipt]').innerText(), /Recorte/);
  assert.equal(await reader.getByRole('button', { name: 'palés', exact: true }).count(), 0);
  const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)).campaign, CAMPAIGN_STORAGE_KEY);
  assert.equal(saved.events.find(event => event.id === article.id).bountyClaimed, true);
  const paid = saved.cash - campaign.cash;
  assert.ok(paid >= 50 && paid <= 200);
});

test('city hosts have separate selectable equipment marks, connected hubs and adjacent news', async t => {
  const state = createGame(44,'barcelona');
  state.completed.push('intrusion','personalIdentification','sociology');
  const equipment = {cpu:{itemId:'server',count:2},security:{itemId:'warningSigns',count:1},
    reactor:{itemId:'dieselGenerator',count:1},network:{itemId:'highSpeedInternet',count:1}};
  for (const [region,placeId,power] of [['europe','europe/barcelona','active'],['europe','europe/barcelona','sleep'],['coast','coast/seattle','active']]) {
    const id = 'host-' + state.nextSiteId++;
    state.sites.push({id, name:'Rack ' + id, type:'storageUnit', startedAt:0, onlineAt:0, placeId, region, power,equipment});
  }
  const page = await browser.newPage({viewport:{width:1440,height:900}});
  t.after(() => page.close());
  await visitCampaign(page,state);
  const map = page.locator('#world-atlas');
  const atCity = map.locator('.atlas-host-pin[data-place-id="europe/barcelona"]');
  await atCity.first().waitFor();
  assert.equal(await atCity.count(),3);
  assert.equal(await map.locator('.atlas-pin[data-id="europe"] .atlas-count').textContent(),'3');
  assert.equal(await map.locator('.wire-trunk').count(),1);
  assert.equal(await map.locator('.atlas-local-links .cable-broadband').count(),3);
  const pins = [...await atCity.all(), map.locator('.atlas-wire-pin[data-place-id="europe/barcelona"]')];
  const centers = [];
  for (const pin of pins) {
    const box = await pin.boundingBox();
    const [x,y] = [box.x+box.width/2, box.y+box.height/2];
    assert.ok(centers.every(([px,py]) => Math.hypot(x-px,y-py) >= 14));
    centers.push([x,y]);
  }
  const host = atCity.and(map.locator('[data-id="host-2"]'));
  assert.match(await host.getAttribute('aria-label'), /Warning signs/);
  await host.focus();
  await page.keyboard.press('Enter');
  const toggle = page.locator('.facility-host-row[data-site-id="host-2"] .facility-host-toggle');
  assert.equal(await toggle.getAttribute('aria-expanded'),'true');
});
