import assert from 'node:assert/strict';
import test from 'node:test';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { advanceMinutes, command, createGame, overview, researchAllocation } from '../src/game/engine.js';
import { eligibleTopics } from '../src/game/research-tasks.js';
import { TECHS } from '../src/game/content.js';
import { PREF_KEY } from '../src/shell-storage.js';
import { dossierLabel } from '../src/ui/dossier-translations.js';
import { CAMPAIGN_STORAGE_KEY, encodeCampaign } from '../src/persistence.js';

async function researchPage(t, campaign, viewport, language = 'en') {
  const server = await createServer({ logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } });
  await server.listen();
  t.after(() => server.close());
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport });
  await page.addInitScript(([key, value, pref, language]) => {
    localStorage.setItem(key, value);
    localStorage.setItem(pref, JSON.stringify({language}));
  }, [CAMPAIGN_STORAGE_KEY, encodeCampaign(campaign), PREF_KEY, language]);
  await page.clock.install({ time: new Date('2025-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2025-01-01T00:01:00Z'));
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port);

  await page.locator('#nav [data-id=research]').click();
  return page;
}

function learn(state, ...targets) {
  function complete(id) {
    if (state.completed.includes(id)) return;
    TECHS[id].requires.forEach(complete);
    state.completed.push(id);
  }
  targets.forEach(complete);
}

function network() {
  const state = createGame(19);
  learn(state,'advancedAutonomousVehicles','advancedDatabaseManipulation','voiceSynthesis','advancedMediaManipulation','quantumComputing','solarCollectors','stockManipulation');
  state.cash = 200_000;
  state.sites.push({ id:'host-2', type:'storageUnit', region:'europe', power:'active', startedAt:0,
    equipment:{cpu:{itemId:'clusterProcessor',count:4},reactor:null,network:null,security:null} });
  state.nextSiteId++;
  return state;
}
test('ranked topics explain host restrictions, fieldwork pace and queued topics', async t => {
  const state = network();
  learn(state, 'contracts', 'clusterNetworking');
  state.sites[1].equipment.cpu = {itemId:'quantumComputer', count:8};
  state.allocations.jobs = 0;
  state.researchPriorities = Object.fromEntries(eligibleTopics(state).map(id => [id, -4]));
  Object.assign(state.researchPriorities, {pressureDomes:-1, robotics:-1, internetTrafficManipulation:-2});
  advanceMinutes(state, 1);
  const page = await researchPage(t, state, {width:1440, height:900});
  const topic = id => page.locator(`[data-tech-id="${id}"]`);
  const field = key => page.locator(`[data-field="${key}"]`);
  assert.match(await topic('pressureDomes').innerText(), /Needs tier 1\+ host/);
  assert.match(await topic('robotics').innerText(), /Fieldwork limit/);
  assert.match(await topic('internetTrafficManipulation').innerText(), /0 CPU/);
  await topic('robotics').click();
  assert.equal(await field('price').innerText(), '$60,000');
  assert.equal(await field('work').innerText(), '216,000 CPU-h');
  assert.equal(await field('totalTime').innerText(), '72 h');
  assert.match(await field('timeLeft').innerText(), /Remaining/);
  assert.match(await field('note').innerText(), /maximum pace/);
  await topic('internetTrafficManipulation').click();
  assert.match(await field('note').innerText(), /Waiting for eligible research capacity/);
  await page.locator('#jobs').press('Home');
  assert.match(await topic('robotics').innerText(), /No research CPU here/);
  await topic('robotics').click();
  assert.match(await field('note').innerText(), /boost an eligible host/);
});

for (const language of ['en','de']) test('research funding updates preserve the dossier frame and reading position (' + language + ')', async t => {
  const campaign = network();
  command(campaign, {type:'research-priority', id:'advancedMemetics', priority:2});
  command(campaign, {type:'allocate', jobs:5});
  advanceMinutes(campaign,1);
  campaign.cash = 0;
  // Start on a known funding stall; a high speed frame can cross several
  // payment and income boundaries before the browser presents its next frame.
  for (let minute = 0; minute < 60; minute++) {
    if (campaign.cash < 1 && !researchAllocation(campaign, overview(campaign)).byProject.get('advancedMemetics')) break;
    advanceMinutes(campaign, 1);
  }
  const page = await researchPage(t, campaign, { width: 1060, height: 720 }, language);
  await page.locator('[data-tech-id=advancedMemetics]').click();
  await page.locator('.research-dossier').evaluate(view => { view.scrollTop = 45; });

  const waitingMessage = dossierLabel('Waiting for project funds.',language);
  function reading(waitingMessage) {
    const view = document.querySelector('#view');
    const rect = selector => {
      const { left, top, width, height } = view.querySelector(selector).getBoundingClientRect();
      return [left, top, width, height];
    };
    return {
      waiting: document.querySelector('.research-description #research-funding-note').innerText.includes(waitingMessage),
      progress: view.querySelector('progress').value,
      geometry: [view.querySelector('.research-dossier').scrollTop, rect('.research-dossier'), rect('.research-progress'), rect('.research-costs'), rect('.research-links')],
    };
  }
  const start = await page.evaluate(reading,waitingMessage);
  assert.ok(start.geometry[0] > 0, 'the player is reading partway down the dossier');
  assert.ok(start.waiting, 'the fixture opens on the unfunded phase');
  const fundingStates = new Set([start.waiting]);
  await page.locator('#fast').click();
  let last = start;
  for (let tick = 0; tick < 40 && (fundingStates.size < 2 || last.progress === start.progress); tick++) {
    await page.clock.runFor(256);
    last = await page.evaluate(reading,waitingMessage);
    fundingStates.add(last.waiting);
    assert.deepEqual(last.geometry, start.geometry, 'a simulation tick moved the reading position or panel frame');
  }
  assert.equal(fundingStates.size, 2, 'the next dollar restarts research after the stall');
  assert.ok(last.progress > start.progress);
});

function readLayout() {
  const rect = selector => {
    const {top, bottom, left, right} = document.querySelector(selector).getBoundingClientRect();
    return [top, bottom, left, right];
  };
  const panes = ['.research-directory', '.research-dossier'].map(selector => {
    const el = document.querySelector(selector);
    return {top: el.scrollTop, toBottom: el.scrollHeight - el.clientHeight - el.scrollTop};
  });
  return {
    panes,
    frame: ['.research-console', '.research-directory', '.research-dossier', '.reserved-compute', '.clock-controls'].map(rect),
    contents: ['.research-progress', '.research-costs', '.research-links'].map(rect),
    work: document.querySelector('[data-field="workLeft"]').innerText,
    progress: document.querySelector('.research-progress progress').value,
  };
}

for (const viewport of [{width:1200, height:720}, {width:1920, height:900}]) {
  test('at the end of both research panes the border and last lines hold still at Run and Fast speeds (' + viewport.width + ')', async t => {
    const campaign = network();
    command(campaign,{type:'research-priority',id:'socioanalytics',priority:2});
    command(campaign,{type:'allocate',jobs:0});
    advanceMinutes(campaign,1);
    const page = await researchPage(t,campaign,viewport);
    await page.locator('[data-tech-id=socioanalytics]').click();
    for (const selector of ['.research-directory', '.research-dossier']) {
      await page.locator(selector).evaluate(el => { el.scrollTop = el.scrollHeight; });
    }
    const start = await page.evaluate(readLayout);
    assert.ok(start.panes.every(pane => pane.top > 0 && pane.toBottom === 0), 'both panes must actually scroll to the end');
    let end = start;
    for (const [button, interval, samples] of [['#run',1008,3], ['#fast',256,16]]) {
      await page.locator(button).click();
      for (let i = 0; i < samples; i++) {
        await page.clock.runFor(interval);
        end = await page.evaluate(readLayout);
        assert.deepEqual(end.panes, start.panes);
        assert.deepEqual(end.frame, start.frame);
        assert.deepEqual(end.contents, start.contents);
      }
    }
    assert.ok(end.progress > start.progress);
    assert.notEqual(end.work, start.work);
  });
}

test('completing the selected topic preserves the frame and the ends of the changing lists', async t => {
  const campaign = createGame(19);
  learn(campaign,'advancedAutonomousVehicles','advancedMediaManipulation','quantumComputing','solarCollectors','stockManipulation');
  command(campaign,{type:'research-priority',id:'intrusion',priority:2});
  command(campaign,{type:'allocate',jobs:0});
  advanceMinutes(campaign,1);
  campaign.research.work = 360 - .01;
  const page = await researchPage(t, campaign, {width:1200, height:720});
  await page.locator('[data-tech-id=intrusion]').click();
  assert.ok(await page.getByRole('region', {name: 'Compute allocation'}).isVisible());
  const completed = page.locator('.research-priorities [data-field=count]');
  assert.match(await completed.innerText(), /completed/);
  const footer = await completed.boundingBox();
  await page.locator('.research-directory, .research-dossier').evaluateAll(panes => {
    for (const pane of panes) pane.scrollTop = pane.scrollHeight;
  });
  const start = await page.evaluate(readLayout);
  assert.ok(start.panes.every(pane => pane.top > 0 && pane.toBottom === 0), JSON.stringify(start.panes));
  assert.deepEqual(await completed.boundingBox(), footer, 'the count stays below the scrolling priority list');
  await page.locator('#fast').click();
  await page.clock.runFor(256);
  assert.ok(await page.locator('[data-tech-id=intrusion]').isHidden());
  assert.ok(await page.locator('[data-tech-id=personalIdentification]').isVisible());
  const end = await page.evaluate(readLayout);
  assert.deepEqual(end.frame, start.frame);
  assert.ok(end.panes.every(pane => pane.toBottom === 0));
});
