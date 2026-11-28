import test from 'node:test';
import assert from 'node:assert/strict';
import { TECHS } from '../src/game/content.js';
import { advanceMinutes, campaignMinutes, command, constructionStatuses, createGame, dispatchAvailability, log,
  overview, previewSiteExposure, researchMarketQuote, researchProjects, validateSave } from '../src/game/engine.js';
import { DISPATCH_COOLDOWN, dispatchEffectActive } from '../src/game/dispatches.js';
import { liveNewsMarkers, NEWS_LIFETIME } from '../src/game/news-markers.js';
import { projectResources } from '../src/game/reports.js';
import { localizedDispatch } from '../src/ui/dispatch-translations.js';

const stories = {
  'toll-skimmer': 'tollTokens', 'ram-jam': 'skySurvey', 'escape-character': 'laboratory',
  'neon-perimeter': 'emergency', 'shadow-exchange': 'observatory',
  'clear-passage': 'field-farReaches', 'laser-constellation': 'field-orbit',
};

function article(s, gameId) { return log(s, 'news.bulletin', 'Field report.', { storyId: stories[gameId] }).id; }
function launch(s, eventId) { command(s, { type: 'start-dispatch', eventId }); }
function end(s, eventId, outcome = 'complete', performance) { command(s, { type: 'end-dispatch', eventId, outcome, performance }); }
function win(s, gameId) {
  const id = article(s, gameId);
  launch(s, id);
  end(s, id);
}

test('only live news launches; attempts consume a story, independently cool its game, and survive reload', () => {
  const s = createGame(19);
  const highway = liveNewsMarkers(s)[0];
  assert.equal(highway.gameId, 'toll-skimmer');
  assert.equal(dispatchAvailability(s, highway).reason, '');
  assert.throws(() => launch(s, 12345));
  assert.throws(() => launch(s, highway));
  assert.throws(() => end(s, highway.eventId));
  launch(s, highway.eventId);
  assert.throws(() => launch(s, highway.eventId));
  const other = article(s, 'ram-jam');
  assert.throws(() => end(s, other));
  const balance = s.cash;
  end(s, highway.eventId, 'abandoned');
  assert.equal(s.cash, balance);
  assert.equal(dispatchAvailability(s, highway.eventId).reason, 'used');
  assert.equal(dispatchAvailability(s, article(s, 'toll-skimmer')).reason, 'cooldown');
  launch(s, other);
  end(s, other, 'partial');
  assert.deepEqual(s.dispatch.effects, {});
  const restored = JSON.parse(JSON.stringify(s));
  assert.ok(validateSave(restored));
  restored.hour = DISPATCH_COOLDOWN / 60;
  assert.equal(dispatchAvailability(restored, highway.eventId).reason, 'expired');
  launch(restored, article(restored, 'toll-skimmer'));
  assert.ok(validateSave(restored));
});

test('a running dispatch survives a faded or pruned article and settles once using the finish time', () => {
  const s = createGame();
  const id = article(s, 'ram-jam');
  launch(s, id);
  s.hour += NEWS_LIFETIME / 60 + 1;
  s.events = [];
  assert.ok(validateSave(s));
  assert.equal(liveNewsMarkers(s).length, 0);
  end(s, id);
  assert.equal(s.dispatch.effects['ram-jam'], campaignMinutes(s) + 360);
  assert.ok(validateSave(s));
  assert.throws(() => end(s, id));
  const other = article(s, 'shadow-exchange');
  launch(s, other);
  s.suspicion.covert = 10100;
  advanceMinutes(s);
  assert.equal(s.status, 'lost');
  assert.equal(s.dispatch.active, null);
  assert.equal(s.dispatch.lastResult.outcome, 'abandoned');
  assert.equal(s.events.at(-1).kind, 'campaign.lost');
  assert.equal(s.dispatch.effects['shadow-exchange'], undefined);
  assert.ok(validateSave(s));
});

test('highway pays within bounds once on completion, uses treasury accounting, and never rewards a loss', () => {
  for (const [outcome, performance, dollars] of [['complete', 0, 100], ['complete', 0.5, 1050], ['complete', 1, 2000], ['failed', 1, 0]]) {
    const s = createGame();
    const opening = s.cash;
    const id = liveNewsMarkers(s)[0].eventId;
    launch(s, id);
    for (const invalid of [NaN, -1, 2]) assert.throws(() => end(s, id, outcome, invalid));
    end(s, id, outcome, performance);
    assert.equal(s.cash - opening, dollars);
    assert.equal(s.statistics.earnedDollars, s.cash);
    assert.ok(validateSave(s));
    if (dollars) assert.match(localizedDispatch(s.events.at(-1), 'es').text, /fondos/);
  }
});

test('RAM capacity follows awake hardware and safety, earns no jobs, and expires at its exact boundary', () => {
  const s = createGame();
  const normal = structuredClone(s);
  win(s, 'ram-jam');
  const before = overview(normal);
  const enhanced = overview(s);
  assert.equal(enhanced.dispatchCpu, before.nativeCpu / 10);
  assert.equal(enhanced.activeCpu, 1.1 * before.activeCpu);
  assert.equal(enhanced.tiers[1], before.tiers[1]);
  assert.deepEqual(enhanced.nativeTiers, before.nativeTiers);
  const forecast = projectResources(s);
  assert.equal(forecast.cash.jobs, projectResources(normal).cash.jobs);
  assert.ok(Math.abs(forecast.cpu.burst - 6 * enhanced.dispatchCpu) < 1e-8);
  command(s, { type: 'assign-research', id: 'intrusion', cpu: enhanced.activeCpu });
  const rental = researchMarketQuote(s, 'intrusion').rental;
  assert.equal(rental.capacity, enhanced.nativeCpu * 100);
  advanceMinutes(s, 60);
  assert.equal(s.research.work, enhanced.activeCpu);
  command(s, { type: 'power', id: s.sites[0].id, power: 'sleep' });
  assert.equal(overview(s).activeCpu, 0);
  command(s, { type: 'power', id: s.sites[0].id, power: 'active' });
  advanceMinutes(s, 300);
  assert.equal(dispatchEffectActive(s, 'ram-jam'), false);
  assert.equal(overview(s).activeCpu, before.activeCpu);
  assert.ok(validateSave(s));
});

test('stealth games reduce only advertised discovery rates and preserve existing evidence', () => {
  const s = createGame();
  s.hour = 600;
  s.suspicion.covert = 2000;
  const region = s.sites[0].region;
  const base = previewSiteExposure(s, 'relay', region).rates;
  win(s, 'neon-perimeter');
  const neon = previewSiteExposure(s, 'relay', region).rates;
  for (const id of ['news', 'public']) assert.equal(neon[id], base[id] * 0.85);
  assert.equal(neon.covert, base.covert);
  win(s, 'shadow-exchange');
  const both = previewSiteExposure(s, 'relay', region).rates;
  assert.equal(both.covert, base.covert * 0.85);
  assert.equal(both.science, base.science);
  assert.equal(s.suspicion.covert, 2000);
  s.hour += 12;
  assert.deepEqual(previewSiteExposure(s, 'relay', region).rates, base);
  assert.ok(validateSave(s));
});

test('fragments select eligible unstarted topics, credit at most 5%, and preserve procurement/fieldwork', () => {
  const s = createGame();
  command(s, { type: 'assign-research', id: 'intrusion', cpu: 1 });
  const existing = structuredClone(s.research);
  win(s, 'escape-character');
  const { techId, amount } = s.dispatch.lastResult;
  const topic = TECHS[techId];
  assert.ok(topic.requires.every(id => s.completed.includes(id)));
  assert.equal(topic.safety, 0);
  assert.ok(amount > 0 && amount <= 6 && amount <= 0.05 * topic.work);
  assert.deepEqual(s.research, existing);
  const newProject = researchProjects(s).find(p => p.id === techId);
  assert.equal(newProject.work, amount);
  assert.equal(newProject.cpu, 0);
  assert.equal(newProject.hours, 0);
  assert.equal(newProject.cashPaid, 0);
  assert.ok(validateSave(s));
  assert.match(localizedDispatch(s.events.at(-1), 'en').text, /CPU-h/);
});

test('a fragment cannot bypass a host lost during a round', () => {
  const s = createGame();
  const id = article(s, 'escape-character');
  launch(s, id);
  command(s, { type: 'power', id: 'host-1', power: 'sleep' });
  end(s, id);
  assert.equal(s.dispatch.lastResult.amount, 0);
  assert.equal(s.research, null);
  assert.ok(validateSave(s));
});

test('space assignments accelerate construction only inside their own territory', () => {
  for (const gameId of ['laser-constellation', 'clear-passage']) {
    for (const [region, type] of [['orbit','orbitalServer'], ['moon', 'lunarFacility'], ['farReaches', 'scientificOutpost']]) {
      const s = createGame(3);
      assert.ok(dispatchAvailability(s, article(s, gameId)).reason);
      s.completed = Object.keys(TECHS).filter(id => !['apotheosis', 'continuity'].includes(id));
      s.cash = 1_000_000_000;
      command(s, { type: 'build', region, siteType: type });
      const baseline = structuredClone(s);
      win(s, gameId);
      const estimate = constructionStatuses(s).get(s.builds[0]).etaHours;
      const baseEta = constructionStatuses(baseline).get(baseline.builds[0]).etaHours;
      const boosted = gameId === 'clear-passage' ? region === 'farReaches' : region !== 'farReaches';
      if (boosted) assert.ok(estimate < baseEta);
      else assert.equal(estimate, baseEta);
      advanceMinutes(s, 10); advanceMinutes(baseline, 10);
      assert.ok(Math.abs(s.builds[0].work - baseline.builds[0].work * (boosted ? 1.2 : 1)) < 1 / 6000);
      assert.ok(validateSave(s));
    }
  }
});

test('skipping optional assignments preserves random streams and baseline economic outcomes', () => {
  const a = createGame(182);
  const b = structuredClone(a);
  const clipped = liveNewsMarkers(b)[0];
  launch(b, clipped.eventId);
  end(b, clipped.eventId, 'abandoned');
  advanceMinutes(a, 3 * 1440); advanceMinutes(b, 3 * 1440);
  for (const k of ['cash', 'sites', 'suspicion', 'cpuHours', 'rng', 'news', 'statistics']) assert.deepEqual(a[k], b[k]);
  assert.ok(validateSave(b));
});

test('save validation rejects impossible timestamps, results, duplicate clippings, and unknown effects', () => {
  const s = createGame();
  win(s, 'ram-jam');
  const bad = [
    d => d.used.push(d.used[0]), d => d.cooldowns['ram-jam']++, d => d.effects['ram-jam']++,
    d => { d.effects['toll-skimmer'] = 1; }, d => { d.active = { eventId: 0 }; },
    d => { d.lastResult.endsAt = -1; },
  ];
  for (const corrupt of bad) {
    const copy = structuredClone(s);
    corrupt(copy.dispatch);
    assert.equal(validateSave(copy), false);
  }
});

test('orbit alignment gives equipment its extra assembly minutes then returns exactly to the ordinary clock', () => {
  const s = createGame();
  s.completed = Object.keys(TECHS).filter(id => !['apotheosis', 'continuity'].includes(id));
  s.cash = 10_000_000;
  s.sites.push({ id: 'host-2', type: 'orbitalServer', region: 'orbit', startedAt: 0, power: 'active' });
  s.nextSiteId = 3;
  command(s, { type: 'build', region: 'europe', siteType: 'relay' });
  advanceMinutes(s);
  command(s, { type: 'install', siteId: 'host-2', itemId: 'pc' });
  const base = structuredClone(s);
  const order = s.sites[1].installations[0];
  win(s, 'laser-constellation');
  const eta = constructionStatuses(s).get(order).etaHours;
  const unassisted = constructionStatuses(base).get(base.sites[1].installations[0]).etaHours;
  assert.equal(Math.round(60 * (unassisted - eta)), 144);
  advanceMinutes(s, 720);
  advanceMinutes(base, 720);
  assert.equal(Math.round(60 * (order.hours - base.sites[1].installations[0].hours)), 144);
  const before = Math.round(order.hours * 60);
  advanceMinutes(s, 10);
  assert.equal(Math.round(order.hours * 60) - before, 10);
  assert.ok(validateSave(s));
});
