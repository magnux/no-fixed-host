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

test('long arcade readouts scroll without moving the campaign dock or its play surface', async t => {
  const { page } = await fresh(t);
  const dock = await launch(page);
  for (const width of [1440, 390]) {
    await page.setViewportSize({width, height:800});
    const layout = await dock.evaluate(panel => {
      const body = panel.querySelector('.arcade-dock-body');
      const stage = panel.querySelector('[data-stage]');
      const hud = panel.querySelector('[data-hud]'), status = panel.querySelector('[data-status]');
      const bounds = node => {
        const {x,y,width,height} = node.getBoundingClientRect();
        return [x,y,width,height];
      };
      stage.focus({preventScroll:true});
      body.scrollTop = 0;
      hud.textContent = status.textContent = 'Ready';
      const before = [bounds(panel),bounds(stage)];
      const long = 'Long radio transmission. '.repeat(120);
      hud.textContent = status.textContent = long;
      return {before, after:[bounds(panel),bounds(stage)], scrolls:body.scrollHeight > body.clientHeight,
        hudScrolls:hud.scrollHeight > hud.clientHeight, focused:document.activeElement === stage};
    });
    assert.deepEqual(layout.after, layout.before, width + 'px');
    assert.ok(layout.scrolls && layout.hudScrolls && layout.focused);
  }
});

test('an active arcade round pops out and docks with its canvas, input and dispatch intact', async t => {
  const { page } = await fresh(t);
  const dock = await launch(page);
  const stage = await dock.locator('[data-stage]').elementHandle();
  const id = (await save(page)).dispatch.active.eventId;
  await dock.getByRole('button', { name:'Pop out' }).click();
  const popup = dock.getByRole('dialog', { name:'Toll Skimmer' });
  assert.equal(await popup.isVisible(), true);
  assert.equal(await stage.evaluate(node => node === document.activeElement && !node.parentElement.inert), true);
  await popup.getByRole('button', { name:'Dock in' }).click();
  assert.equal(await popup.count(), 0);
  assert.equal(await stage.evaluate(node => node.isConnected && node === document.activeElement), true);
  await page.setViewportSize({ width:390, height:800 });
  await popup.waitFor();
  await page.keyboard.press('Escape');
  await popup.waitFor({state:'hidden'});
  assert.equal((await save(page)).dispatch.active.eventId, id);
});

test('arcade captures only its own keys and suspends across menu and shell dialogs', async t => {
  const { page } = await fresh(t);
  const dock = await launch(page);
  const now = new Date('2026-02-01T12:00:00Z');
  await page.clock.install({ time:now });
  await page.clock.pauseAt(new Date(now.getTime() + 2000));
  const stage = dock.locator('[data-stage]');
  await page.locator('#pause').click();
  assert.ok(await stage.evaluate(el => el === document.activeElement), 'Pausing the campaign returns the keyboard to the drone');
  await page.keyboard.press('r');
  assert.equal(await page.locator('#view').getAttribute('data-view'), 'overview');
  await page.keyboard.press('d');
  await page.clock.runFor(1100);
  const hud = dock.locator('[data-hud]');
  assert.match(await hud.textContent(), /Lane 3\/4/, 'The first movement key after Pause reaches the arcade');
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
  assert.ok(await stage.evaluate(el => el === document.activeElement));
  const slider = page.locator('#view input[type="range"]').first();
  await slider.click();
  assert.ok(await slider.evaluate(el => el === document.activeElement), 'An edited slider keeps its native keyboard controls');
  await page.locator('#pause').click();
  assert.ok(await stage.evaluate(el => el === document.activeElement));
  assert.equal(await dock.getAttribute('data-arcade-state'), 'playing');
  await dock.locator('[data-dispatch-leave]').click();
  assert.equal(await page.evaluate(() => document.activeElement.id),'workspace');
  await page.keyboard.down('k');
  await page.clock.runFor(3016);
  await page.keyboard.down('k');
  assert.equal(await page.locator('#view').getAttribute('data-view'), 'research', 'A held key stays quarantined until release');
  await page.keyboard.up('k');
  await page.keyboard.press('k');
  assert.equal(await page.locator('#view').getAttribute('data-view'), 'knowledge');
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
  assert.deepEqual(restored.dispatch.offers, record.offers);
  await spectator.waitForFunction(() => document.querySelector('#arcade-dock').dataset.arcadeState === 'idle');
  assert.equal(restored.events.filter(event => event.kind === 'dispatch.result').length, 1);
});

test('earned tokens bank a proportional payout on Leave while the campaign clock runs', async t => {
  const {startFlight} = await import('../src/arcade/prototypes/toll-skimmer.js');
  const {page}=await fresh(t);
  await page.clock.install({time:new Date('2026-02-01T12:00:00Z')});
  await page.clock.pauseAt(new Date('2026-02-01T12:00:01Z'));
  const opening=await save(page);
  await page.locator('#run').click();
  const dock=await launch(page);
  const active=(await save(page)).dispatch.active;
  let rng=active.seed;
  const {rows}=startFlight(()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/0x100000000;});
  // Pilot four scheduled rows with the normal flight controls and leave early.
  await page.keyboard.press('a'); await page.keyboard.press('d');
  let lane=1, elapsed=0;
  async function steerTo(laneTarget) {
    while(lane!==laneTarget) {
      const direction=Math.sign(laneTarget-lane); await page.keyboard.press(direction<0?'a':'d');
      lane+=direction;
    }
  }
  async function advanceTo(time) {
    const at=Math.ceil(time*1000)+45;
    await page.clock.runFor(at-elapsed); elapsed=at;
  }
  for (const row of rows.slice(0,4)) {
    await steerTo(row.gap);
    await advanceTo(row.trafficTime);
    await steerTo(row.coin);
    await advanceTo(row.time);
  }
  assert.match(await dock.locator('[data-hud]').textContent(),/Coins 4/);
  await dock.locator('[data-dispatch-leave]').click();
  const result=await save(page);
  assert.equal(result.dispatch.lastResult.outcome,'abandoned');
  assert.equal(await dock.locator('.arcade-offer[data-event-id="'+active.eventId+'"]').count(),0);
  assert.equal(result.dispatch.lastResult.amount,Math.round(2000 * (4 / 35) * (active.rank / 3)));
  assert.ok(result.cash>=opening.cash+result.dispatch.lastResult.amount);
  assert.ok(60*result.hour+result.minute>60*opening.hour+opening.minute);
  await page.reload();
  assert.equal((await save(page)).dispatch.lastResult.amount,result.dispatch.lastResult.amount);
  assert.equal(await arcade(page).getByRole('button',{name:/Play Toll Skimmer/}).count(),0);
});

test('a tower button disabling or disappearing returns keyboard control to the active round', async t => {
  const {createGame} = await import('../src/game/engine.js');
  const {issueAttention} = await import('../src/game/attention.js');
  const {encodeCampaign} = await import('../src/persistence.js');
  const campaign = createGame(5);
  issueAttention(campaign, ['neon-perimeter']);
  const {page} = await fresh(t);
  await page.evaluate(([key,json]) => localStorage.setItem(key,json), [CAMPAIGN_STORAGE_KEY,encodeCampaign(campaign)]);
  await page.reload();
  const dock = arcade(page);
  await dock.getByRole('button',{name:/Play Neon Perimeter/}).click();
  await dock.getByRole('button',{name:/Pulse.*2/}).click();
  await page.waitForFunction(() => document.activeElement.matches('#arcade-dock [data-stage]'));
  await page.keyboard.press('2');
  assert.match(await dock.locator('[data-hud]').textContent(), /2 East approach \(empty\)/);
  await dock.getByRole('button',{name:/Send wave/}).click();
  await page.waitForFunction(() => document.activeElement.matches('#arcade-dock [data-stage]'));
  await page.keyboard.press('r');
  assert.equal(await page.locator('#view').getAttribute('data-view'),'overview');
});

test('a completed ranked round keeps its performance grade while showing the earned effect strength', async t => {
  const {createGame, command} = await import('../src/game/engine.js');
  const {issueAttention} = await import('../src/game/attention.js');
  const {encodeCampaign} = await import('../src/persistence.js');
  const campaign = createGame(5);
  issueAttention(campaign, ['neon-perimeter']);
  const {eventId, rank} = campaign.dispatch.offers.at(-1);
  assert.equal(rank,2);
  command(campaign,{type:'start-dispatch',eventId});
  command(campaign,{type:'end-dispatch',eventId,outcome:'partial',performance:0.6});
  const page = await browser.newPage({locale:'en-US'});
  t.after(() => page.close());
  await page.addInitScript(([key,json]) => localStorage.setItem(key,json),[CAMPAIGN_STORAGE_KEY,encodeCampaign(campaign)]);
  await page.goto(url);
  const dock = arcade(page);
  assert.match(await dock.locator('[data-dispatch-result]').innerText(), /Neon Perimeter · 60% · 6% lower Press/);
  assert.match(await dock.locator('.arcade-dock-effect strong').innerText(), /^6% lower Press/);
});

test('every ordinary campaign role launches its seeded round from the dock; all 18 tester cards explain their role', async t => {
  const {createGame,command,advanceMinutes,validateSave} = await import('../src/game/engine.js');
  const {issueAttention} = await import('../src/game/attention.js');
  const {newResearchProject,trackResearch} = await import('../src/game/research-tasks.js');
  const {TECHS} = await import('../src/game/content.js');
  const {encodeCampaign} = await import('../src/persistence.js');
  const {minigames} = await import('../src/arcade/catalog.js');
  const {arcadeRole} = await import('../src/game/arcade-roles.js');
  const {page}=await fresh(t);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const remoteOrders={
    soundings:['atlantic','lab'], 'orbital-insertion':['moon','lunarFacility'],
    'clear-passage':['farReaches','scientificOutpost'], 'laser-constellation':['orbit','orbitalServer'],
  };
  for (const game of minigames.filter(g=>g.id!=='hot-swap')) {
    const state=createGame(17);
    state.cash=1e9;
    const build=(region,siteType)=>command(state,{type:'build',region,siteType});
    if (game.id==='first-jump' || game.id==='black-start') {
      build('europe','relay'); advanceMinutes(state);
    }
    if (remoteOrders[game.id]) {
      state.completed=Object.keys(TECHS).filter(id=>!['apotheosis','continuity'].includes(id));
      build(...remoteOrders[game.id]);
    }
    if (game.id==='rollout' || game.id==='night-shift') {
      state.completed=Object.keys(TECHS).filter(id=>!['apotheosis','continuity'].includes(id));
      build('europe','storageUnit'); advanceMinutes(state,1440);
      command(state,{type:'install',siteId:'host-2',itemId:'pc'});
    }
    if (game.id==='proof-of-pattern') {
      const topic=newResearchProject('intrusion');
      topic.work=1/6000;
      trackResearch(state,topic);
    }
    issueAttention(state,[game.id]);
    assert.ok(validateSave(state),game.id+' campaign fixture');
    await page.evaluate(([key,snapshot])=>localStorage.setItem(key,snapshot),[CAMPAIGN_STORAGE_KEY,encodeCampaign(state)]);
    await page.reload();
    const dock=arcade(page);
    const offer = state.dispatch.offers.findLast(row => row.gameId === game.id);
    const role = arcadeRole(game.id,'en',offer.rank);
    const button = dock.getByRole('button',{name:new RegExp('Play '+game.title)});
    assert.equal(await button.getAttribute('data-reward-category'),role.category);
    assert.equal(await button.locator('.arcade-rank path').count(),offer.rank);
    assert.equal(await button.locator('.arcade-offer-category .icon').count(),1);
    assert.ok((await button.innerText()).includes(role.reward));
    assert.ok((await button.getAttribute('aria-label')).includes('Rank ' + offer.rank + ' of 3'));
    await button.click({timeout:6000});
    const playing=page.locator('#arcade-dock[data-arcade-state="playing"]');
    await playing.locator('[data-stage] > *').first().waitFor({state:'attached'});
    if (game.id==='tell-them-im-weather') assert.equal(await playing.getByRole('button',{name:/radio/i}).isEnabled(),true);
    await playing.locator('[data-dispatch-leave]').click();
    assert.equal((await save(page)).dispatch.lastResult.gameId,game.id);
  }
  await page.locator('#menu summary').click();
  await page.locator('#menu').getByRole('button',{name:'About'}).click();
  await page.getByRole('dialog',{name:'About'}).getByRole('button',{name:'Minigame tester'}).click();
  const roles=page.locator('#campaign-shell .shell-campaign-role');
  assert.equal(await roles.count(),18);
  assert.ok((await roles.allTextContents()).every(role=>role.includes('Campaign use') && role.includes('Score') && role.includes('Up to')));
  const cards = page.locator('#campaign-shell .shell-game');
  assert.match(await cards.filter({has:page.getByRole('heading',{name:'Toll Skimmer',exact:true})}).innerText(), /Rank 3 of 3.*Up to \$2,000/);
  assert.doesNotMatch(await cards.filter({has:page.getByRole('heading',{name:'Hot Swap',exact:true})}).innerText(), /Rank \d/);
  assert.deepEqual(errors,[]);
});
