import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceMinutes, campaignMinutes, command, createGame, log, previewSiteExposure, validateSave } from '../src/game/engine.js';
import { publicCampaignQuote, recordScientificCase, scientificStudyQuote, studyCases } from '../src/game/interventions.js';
import { TECHS } from '../src/game/content.js';
import { projectResources } from '../src/game/reports.js';
import { openRescues, rescueTerms } from '../src/game/rescues.js';
import { minutesToMidnight } from '../src/game/calendar.js';
import { geographyRoll } from '../src/game/geography.js';

const DAY = 1440;
const firstRollZero = 634785765;
const afterGrace = 25 * DAY;
const elapsed = (s, value) => { s.hour = Math.floor(value / 60); s.minute = value % 60; };

function subject(state, region = 'moon') {
  const event = log(state, 'site.discovered', 'Scientists reported a signal at the test site.', {
    group: 'science', region, siteId: 'host-2', siteType: 'lunarFacility', siteName: 'Signal observatory',
  });
  recordScientificCase(state, event);
  return event.id;
}

function quiet(seed = 1) {
  const s = createGame(seed);
  elapsed(s, afterGrace);
  s.cash = 500_000;
  s.sandbox = { detection: false, analysis: 'none' };
  s.completed.push('sociology', 'mediaManipulation');
  return s;
}

test('public campaign accelerates seven midnight decays and each commission has an independent 30-day clock', () => {
  const s = quiet();
  const caseId = subject(s);
  const otherCase = subject(s);
  assert.equal(publicCampaignQuote(s).reason, '');
  command(s, {type:'launch-campaign'});
  const stop = publicCampaignQuote(s).availableAt;
  assert.equal(stop, afterGrace + 30 * DAY);
  assert.match(publicCampaignQuote(s).reason, /Cooldown/);
  assert.equal(scientificStudyQuote(s, caseId).reason, '');
  s.suspicion.public = 6000;
  advanceMinutes(s, 100);
  command(s, {type:'commission-study', caseId});
  assert.equal(scientificStudyQuote(s, otherCase).availableAt, stop + 100);
  assert.match(scientificStudyQuote(s, caseId).reason, /already/);
  const seventhMidnight = afterGrace + minutesToMidnight(afterGrace) + 6 * DAY;
  advanceMinutes(s, seventhMidnight - campaignMinutes(s));
  assert.equal(s.suspicion.public, 4512);
  assert.equal(s.interventions.campaign, null);
  assert.equal(validateSave(s), true);
  advanceMinutes(s, stop - campaignMinutes(s));
  assert.equal(publicCampaignQuote(s).reason, '');
  assert.match(scientificStudyQuote(s, otherCase).reason, /Cooldown/);
  advanceMinutes(s, 100);
  assert.equal(scientificStudyQuote(s, otherCase).reason, '');
  assert.match(scientificStudyQuote(s, caseId).reason, /already/);
  assert.equal(studyCases(s).at(-1).reviewed, true);
});

test('public sponsorship exposure records its evidence exactly once without losing a host', () => {
  let s;
  for (let seed = 1; seed < 1000; seed++) {
    s = quiet(seed);
    command(s, {type:'launch-campaign'});
    if (geographyRoll(seed, 'campaign/' + afterGrace + '/story') / 0x100000000 < 0.2) break;
  }
  const key = 'campaign/' + afterGrace;
  const group = geographyRoll(s.regionSeed, key + '/group') / 0x100000000 < 0.5 ? 'news' : 'covert';
  const untilExposure = Math.floor(geographyRoll(s.regionSeed, key + '/time') / 0x100000000 * (s.interventions.campaign.endsAt - afterGrace));
  assert.ok(!Object.hasOwn(s.interventions.campaign, 'exposeAt'));
  advanceMinutes(s, untilExposure);
  const copy = structuredClone(s);
  advanceMinutes(s, 1);
  advanceMinutes(copy, 1);
  assert.deepEqual(s, copy);
  assert.equal(s.interventions.cases.length, 0);
  assert.equal(s.sites.length, 1);
  assert.equal(s.events.filter(event => event.kind === 'news.expose').length, 1);
  assert.ok(s.suspicion[group] >= 295);
  advanceMinutes(s, 7 * DAY);
  assert.equal(s.events.filter(event => event.kind === 'news.expose').length, 1);
});

test('a case-bound study changes only regional future scientific exposure for 14 days and preserves evidence', () => {
  const seen = new Set();
  for (let seed = 1; seen.size < 3 && seed < 100; seed++) {
    const s = quiet(seed);
    delete s.sandbox;
    const caseId = subject(s);
    command(s, {type:'commission-study', caseId});
    const study = s.interventions.study;
    assert.equal(study.outcome, null);
    const baseline = previewSiteExposure(s, 'lunarFacility', 'moon').rates;
    const elsewhere = previewSiteExposure(s, 'scientificOutpost', 'farReaches').rates.science;
    // End the actual seven-day interval one minute from now, without changing its terms.
    elapsed(s, study.publishesAt - 1);
    assert.ok(validateSave(s));
    advanceMinutes(s, 1);
    assert.equal(s.suspicion.science, 0);
    assert.equal(s.events.at(-1).outcome, study.outcome);
    seen.add(study.outcome);
    const effective = previewSiteExposure(s, 'lunarFacility', 'moon').rates;
    const factor = { explained: 0.75, inconclusive: 1, corroborated: 1.25 }[study.outcome];
    assert.equal(effective.science, baseline.science * factor);
    for (const group of ['news', 'covert', 'public']) assert.equal(effective[group], baseline[group]);
    assert.equal(previewSiteExposure(s, 'scientificOutpost', 'farReaches').rates.science, elsewhere);
    elapsed(s, study.expiresAt - 1);
    advanceMinutes(s, 1);
    assert.equal(s.interventions.study, null);
    assert.deepEqual(previewSiteExposure(s, 'lunarFacility', 'moon').rates, baseline);
    assert.deepEqual(studyCases(s).map(c => c.id), [caseId]);
  }
  assert.equal(seen.size, 3);
});

function beforeRoute(route, offset = 0, stage) {
  for (let seed = 1; seed < 200; seed++) {
    const state = createGame(seed);
    elapsed(state, afterGrace + offset + 1);
    const terms = rescueTerms(state, state.sites[0], 'news');
    if (terms.route !== route || (stage && stage !== terms.stage)) continue;
    elapsed(state, afterGrace + offset);
    state.rng = firstRollZero;
    state.cash = 10_000;
    return state;
  }
  assert.fail('Missing seeded fixture for ' + route);
}

function decide(s, type, options = {}) {
  const { at, siteId } = s.interventions.tip;
  return command(s, { type, siteId, at, ...options });
}

test('quiet and unaffordable findings settle immediately and produce one confirmed discovery', () => {
  for (const route of ['loss', 'bribe']) {
    const s = beforeRoute(route);
    if (route === 'bribe') s.cash = 0;
    advanceMinutes(s);
    assert.equal(s.interventions.tip, null);
    assert.equal(s.interventions.rescueBatch, null);
    assert.equal(s.status, 'lost');
    assert.equal(s.lastDiscovery.siteId, 'host-1');
    assert.equal(s.suspicion.news, 1000);
    assert.equal(s.events.filter(e => e.kind === 'site.discovered').length, 1);
    assert.equal(s.events.filter(e => e.kind === 'site.rescueOffer').length, route === 'bribe' ? 1 : 0);
    assert.ok(validateSave(s));
  }
});

test('a guaranteed press payment holds the real midnight, restores its exact quote and commits once', () => {
  const s = beforeRoute('bribe', minutesToMidnight(afterGrace) - 1);
  s.suspicion.covert = 500;
  const skipped = structuredClone(s);
  advanceMinutes(skipped, 1, { tipPolicy:'decline' });
  const start = campaignMinutes(s);
  advanceMinutes(s, 10080);
  const { siteId, at, price } = s.interventions.tip;
  assert.equal(campaignMinutes(s), start + 1);
  assert.equal(price, 1000);
  assert.equal(s.status, 'running');
  assert.ok(validateSave(s));
  assert.throws(() => command(s, {type:'power', id:siteId, power:'sleep'}), /open (tip|rescue)/);
  assert.throws(() => decide(s, 'begin-extraction'));
  const forecast = projectResources(s);
  assert.equal(forecast.start, forecast.end);
  const declined = structuredClone(s);
  advanceMinutes(s, DAY);
  assert.deepEqual(s, declined);
  decide(declined, 'resolve-rescue', { choice:'decline' });
  for (const field of ['suspicion', 'news', 'rng', 'recentRegions', 'cash', 'status']) assert.deepEqual(declined[field], skipped[field]);
  const paid = JSON.parse(JSON.stringify(s));
  decide(paid, 'resolve-rescue', { choice:'pay' });
  assert.equal(paid.sites.length, 1);
  assert.equal(paid.lastDiscovery, null);
  assert.equal(paid.cash, s.cash - price);
  assert.equal(paid.suspicion.news, 0);
  assert.ok(paid.suspicion.covert < s.suspicion.covert);
  assert.throws(() => command(paid, { type:'resolve-rescue', siteId, at, choice:'pay' }), /no longer/);
  assert.ok(validateSave(paid));
});

test('a single Hot Swap run stores its plant and grade, settles partial scores deterministically, and saves at 100%', () => {
  const s = beforeRoute('hot-swap',0,'foundry');
  advanceMinutes(s, DAY);
  assert.throws(() => decide(s, 'resolve-rescue', {choice:'pay'}));
  assert.throws(() => decide(s, 'resolve-rescue', {choice:'extract'}));
  decide(s, 'begin-extraction');
  assert.ok(['foundry', 'turbine', 'condenser', 'uplink'].includes(s.interventions.tip.stage));
  assert.throws(() => decide(s, 'begin-extraction'));
  const tampered = structuredClone(s);
  tampered.interventions.tip.draw = .99;
  tampered.interventions.rescueBatch.findings[0].draw = .99;
  assert.equal(validateSave(tampered), false);
  const empty = structuredClone(s);
  decide(empty, 'resolve-rescue', {choice:'extract'});
  assert.equal(empty.status, 'lost');
  decide(s, 'extraction-progress', {score: .39});
  assert.equal(s.interventions.chassisShield,false);
  decide(s, 'extraction-progress', {score: .43});
  assert.equal(s.interventions.chassisShield,true);
  assert.ok(validateSave(s));
  assert.throws(() => decide(s, 'extraction-progress', {score: .4}));
  assert.throws(() => decide(s, 'extraction-progress', {score: 1.1}));
  const a = structuredClone(s), b = JSON.parse(JSON.stringify(s));
  for (const copy of [a, b]) decide(copy, 'resolve-rescue', {choice:'extract'});
  assert.deepEqual(a,b);
  assert.equal(b.interventions.chassisShield,true);
  decide(s, 'extraction-progress', {score: 1});
  decide(s, 'resolve-rescue', {choice:'extract'});
  assert.equal(s.sites.length, 1);
  assert.equal(s.suspicion.news, 300);
  assert.equal(s.lastDiscovery, null);
  assert.ok(validateSave(s));
});

test('sleeping, remote, unfinished, and simultaneously failing hosts settle as one batch', () => {
  for (let seed = 1; seed < 300; seed++) {
    const s = createGame(seed);
    elapsed(s, afterGrace);
    s.cash = 100_000;
    const first = s.sites[0];
    first.power = 'sleep';
    s.completed = Object.keys(TECHS).filter(id => id !== 'apotheosis');
    command(s, {type:'build', siteType:'capsule', region:'moon'});
    const second = s.builds[0];
    const third = {id:'host-3', type:'relay', region:'asia', power:'active', startedAt:0};
    s.sites.push(third);
    s.nextSiteId = 4;
    if (rescueTerms(s, first, 'public').route !== 'bribe' || rescueTerms(s, second, 'science').route !== 'hot-swap') continue;
    const failure = log(s, 'site.failed', 'Missed a maintenance bill.', {siteId:third.id, region:third.region, siteType:third.type});
    const result = openRescues(s, [{site:first, group:'public'}, {site:second, group:'science'}], new Map([[third, failure]]), false, log);
    assert.equal(result, null);
    assert.equal(s.interventions.tip.siteId, first.id);
    decide(s, 'resolve-rescue', {choice:'pay'});
    assert.equal(s.interventions.tip.siteId, second.id);
    assert.equal(s.sites.length, 2);
    assert.equal(s.builds.length, 1);
    assert.equal(s.suspicion.science, 0);
    assert.ok(validateSave(JSON.parse(JSON.stringify(s))));
    decide(s, 'begin-extraction');
    decide(s, 'extraction-progress', {score:1});
    decide(s, 'resolve-rescue', {choice:'extract'});
    assert.deepEqual(s.sites.map(site=>site.id), [first.id]);
    assert.deepEqual(s.builds.map(site=>site.id), [second.id]);
    assert.equal(s.suspicion.science, 300);
    assert.equal(s.suspicion.public, 0);
    assert.equal(s.interventions.rescueBatch, null);
    assert.equal(s.status, 'running');
    assert.ok(validateSave(s));
    return;
  }
  assert.fail('No simultaneous intervention in the seeded range');
});

test('all communities have the same exclusive one-sixth extraction and contact draws', () => {
  const counts = {bribe:0,'hot-swap':0,loss:0};
  const s = createGame(1);
  for (let i = 0; i < 6000; i++) {
    elapsed(s, afterGrace + i);
    counts[rescueTerms(s, s.sites[0], 'news').route]++;
  }
  for (const type of ['bribe','hot-swap']) assert.ok(counts[type] > 850 && counts[type] < 1150, JSON.stringify(counts));
});

test('a real Scientists discovery adds a selectable case that survives journal rotation', () => {
  const s = quiet(4);
  delete s.sandbox;
  const survivor = s.sites[0];
  s.sites = [{id:'host-2',type:'capsule',region:'moon',power:'active',startedAt:0}, survivor];
  s.nextSiteId = 3;
  // Let the region-adjusted construction grace expire. The capsule's first hazard is Scientists.
  elapsed(s, 100 * DAY);
  s.rng = firstRollZero;
  advanceMinutes(s, 1, {tipPolicy:'decline'});
  assert.equal(s.lastDiscovery.group, 'science');
  const [entry] = studyCases(s);
  assert.equal(entry.id, s.lastDiscovery.id);
  for (let index = 0; index < 1000; index++) log(s, 'journal.note', 'Later entry');
  assert.ok(!s.events.some(event => event.id === entry.id));
  command(s, {type:'commission-study', caseId:entry.id});
  assert.equal(s.interventions.study.region, 'moon');
  assert.equal(s.events.at(-1).cashFlow, -50_000);
});
