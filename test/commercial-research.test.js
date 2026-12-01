import assert from 'node:assert/strict';
import test from 'node:test';
import { TECHS } from '../src/game/content.js';
import { advanceMinutes, command, createGame, overview, researchMarketQuote, siteHardware, validateSave } from '../src/game/engine.js';
import { projectResources } from '../src/game/reports.js';

const buy = (s, id) => command(s, { type: 'license-research', id });
const rent = (s, id) => command(s, { type: 'rent-research', id });
const focus = (state, id) => command(state, {type:'research', id});
const native = state => overview(state).nativeCpu;
const near = (actual, expected) => assert.ok(Math.abs(actual-expected)<1e-6, actual + ' versus ' + expected);

test('market quotes follow catalog depth, credit prior work and preserve safety gates', () => {
  const s = createGame(15);
  for (const [id, expected] of Object.entries({
    intrusion: 60, personalIdentification: 1875, voiceSynthesis: 248000,
    advancedQuantumComputing: 1845800000, lunarRocketry: 385000000,
  })) assert.equal(researchMarketQuote(s, id).license.price, expected);
  assert.throws(() => buy(s, 'personalIdentification'), /prerequisites/);
  for (const id of ['fusionPower', 'fusionRocketry', 'advancedFusionPower', 'spaceTimeManipulation', 'apotheosis', 'continuity']) {
    assert.throws(() => buy(s, id), /Field research/);
    assert.throws(() => rent(s, id), /Field research/);
  }
  focus(s, 'intrusion');
  advanceMinutes(s, Math.ceil(60 * 6 / native(s)));
  assert.equal(researchMarketQuote(s, 'intrusion').license.price, 59);
  const before = s.cash;
  buy(s, 'intrusion');
  assert.equal(s.cash, before - 59);
  assert.deepEqual(s.completed, ['intrusion']);
  assert.equal(s.statistics.projectsCompleted, 1);
  assert.throws(() => buy(s, 'intrusion'), /complete/);
  assert.equal(s.research, null);
  assert.ok(validateSave(s));
  s.completed = Object.keys(TECHS).filter(id => id !== 'lunarRocketry');
  assert.throws(() => buy(s, 'lunarRocketry'), /eligible research host/);
});

test('licensed fieldwork saves and finishes only while a real host is awake', () => {
  const s = createGame();
  s.completed.push('intrusion', 'personalIdentification');
  s.cash = 10_000;
  focus(s, 'contracts');
  advanceMinutes(s, 60);
  const clock = s.research.hours;
  buy(s, 'contracts');
  assert.equal(s.research.hours, clock);
  assert.equal(s.research.work, TECHS.contracts.work);
  assert.equal(researchMarketQuote(s,"contracts").rental.capacity, 0);
  assert.ok(validateSave(s));
  assert.ok(researchMarketQuote(s,'contracts').rental.reason);
  command(s, { type: 'power', id: 'host-1', power: 'sleep' });
  advanceMinutes(s, 60);
  assert.equal(s.research.hours, clock);
  command(s, { type: 'power', id: 'host-1', power: 'active' });
  advanceMinutes(s, Math.ceil((24 - clock) * 60) - 1);
  assert.equal(s.completed.includes('contracts'), false);
  advanceMinutes(s);
  assert.ok(s.completed.includes('contracts'));
  assert.ok(validateSave(s));
});

test('escrow bills only rented CPU-hours delivered and returns the rest without income', () => {
  const s = createGame();
  buy(s, 'intrusion');
  focus(s, 'personalIdentification');
  const q = researchMarketQuote(s, 'personalIdentification');
  assert.equal(q.rental.deposit, Math.ceil(7.5*native(s)));
  rent(s, 'personalIdentification');
  assert.equal(s.cash,940-q.rental.deposit);
  advanceMinutes(s, 60);
  near(s.research.work,2*native(s));
  assert.equal(s.research.rental.deliveredUnits,Math.round(6000*native(s)));
  assert.ok(validateSave(s));
  const bad = structuredClone(s);
  bad.research.rental.deposit += 1;
  assert.equal(validateSave(bad), false);
  const start = s.statistics.earnedDollars;
  const closing = s.cash;
  command(s, { type: 'cancel-research-rental', id: 'personalIdentification' });
  near(s.cash,closing + q.rental.deposit - native(s)*7.5/24);
  assert.equal(s.statistics.earnedDollars, start);
  assert.throws(() => command(s, { type: 'cancel-research-rental', id: 'personalIdentification' }), /No active/);
  assert.ok(validateSave(s));
});

test('a paused rental expires at 24 hours, credits the unused funds and forecasts the same balance', () => {
  const s = createGame();
  focus(s, 'intrusion');
  rent(s, 'intrusion');
  command(s,{type:'allocate',jobs:100});
  const report = projectResources(s);
  advanceMinutes(s, 1439);
  assert.ok(s.research.rental);
  advanceMinutes(s);
  assert.equal(s.research.rental, undefined);
  assert.equal(s.research.work, 0);
  near(s.cash,1000+native(s)*5);
  assert.equal(report.cash.closing, s.cash);
  assert.ok(validateSave(s));
});

test('completion refunds a nearly finished rental and licensing repeats no one-time effects', () => {
  const s = createGame();
  focus(s, 'intrusion');
  advanceMinutes(s);
  s.research.work = TECHS.intrusion.work-native(s);
  rent(s, 'intrusion');
  advanceMinutes(s, 30);
  near(s.cash,1000-native(s)*.15625);
  assert.equal(s.completed[0], 'intrusion');
  assert.equal(s.research, null);
  assert.ok(validateSave(s));

  const id = 'projectImpossibilityTheorem';
  const learn = name => {
    if (!s.completed.includes(name)) {
      TECHS[name].requires.forEach(learn);
      s.completed.push(name);
    }
  };
  TECHS[id].requires.forEach(learn);
  s.cash = 500_000_000;
  s.suspicion.science = 8500;
  buy(s, id);
  assert.equal(s.suspicion.science, 3500);
  assert.throws(() => buy(s, id), /complete/);
  assert.equal(s.suspicion.science, 3500);
});

test('host bursts increase local work while only matching ordinary CPUs earn rented capacity', () => {
  const s = createGame(47);
  s.hour = 7 * 24;
  command(s, { type: 'boost-site', id: 'host-1', active: true });
  focus(s, 'intrusion');
  assert.equal(researchMarketQuote(s, 'intrusion').rental.capacity, Math.round(100*native(s)));
  rent(s, 'intrusion');
  advanceMinutes(s, 60);
  near(s.research.work,3*native(s));
  assert.equal(s.research.rental.deliveredUnits,Math.round(6000*native(s)));
  assert.ok(validateSave(s));
});

test('extra time-limited research accepts only work beyond the native allocation', () => {
  const s = createGame(47);
  s.completed = ['intrusion', 'personalIdentification'];
  command(s, { type: 'build', siteType: 'relay', region: 'europe' });
  command(s, { type: 'build', siteType: 'relay', region: 'africa' });
  advanceMinutes(s);
  focus(s,'contracts');
  command(s,{type:'allocate',jobs:50});
  const funded = researchMarketQuote(s,'contracts').rental.capacity / 100;
  rent(s, 'contracts');
  advanceMinutes(s, 60);
  const billed = s.research.rental.deliveredUnits;
  assert.ok(billed > 0);
  near(billed, (s.research.work - funded) * 6000);
  // Size the fleet from the catalog: Contract brokerage can use work/hours CPU
  // at full field speed, regardless of how its price is balanced.
  const fieldCapacity = TECHS.contracts.work / TECHS.contracts.hours;
  const relayCapacity = siteHardware(s, s.sites.find(host => host.type === 'relay' && host.region === 'europe')).nativeCpu;
  const needed = Math.ceil((fieldCapacity - native(s)) / relayCapacity);
  s.cash = 50_000;
  for (let i = 0; i < needed; i++) command(s, {type:'build', siteType:'relay', region:'europe'});
  advanceMinutes(s);
  command(s,{type:'allocate',jobs:0});
  assert.ok(native(s) >= fieldCapacity);
  const before = s.research.rental.deliveredUnits;
  advanceMinutes(s, 60);
  // The fieldwork clock now caps useful work below the native assignment.
  assert.equal(s.research.rental.deliveredUnits, before);
  assert.ok(validateSave(s));
});
