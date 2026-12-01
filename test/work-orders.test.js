import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceMinutes, command, constructionStatuses, createGame, overview, previewWork, validateSave } from '../src/game/engine.js';
import { TECHS } from '../src/game/content.js';
import { nextOrderMinute, researchInterval } from '../src/game/work-order.js';

test('a CPU-priced facility retains its funded reservation ahead of higher-ranked research', () => {
  const state = createGame(1);
  function grant(id) {
    if (state.completed.includes(id)) return;
    TECHS[id].requires.forEach(grant);
    state.completed.push(id);
  }
  grant('advancedDatabaseManipulation');
  state.cash = 300_000;
  command(state, { type: 'build', siteType: 'covertBase', region: 'europe' });
  const [order] = state.builds;
  assert.equal(state.cash, 300_000);
  advanceMinutes(state, 120);
  assert.ok(order.work > 0 && order.cashPaid > 0 && order.hours > 0);
  command(state,{type:'research',id:'sociology'});
  assert.ok(validateSave(state));
  const previous = order.work;
  const predicted = constructionStatuses(state).get(order);
  assert.equal(predicted.stalled, false);
  assert.ok(predicted.etaHours > 0);
  assert.equal(previewWork(state).allocation.reservations.production,predicted.cpu);
  advanceMinutes(state);
  assert.ok(Math.abs(order.work - previous - predicted.cpu / 60) < 1e-8);
});

test('cash installments consume available dollars once and later queue entries wait for funds', () => {
  const state = createGame(2);
  state.cash = 25;
  command(state, { type: 'power', id: 'host-1', power: 'sleep' });
  for (let i = 0; i < 2; i++) command(state, { type: 'build', siteType: 'relay', region: 'africa' });
  const [first, second] = state.builds;
  const before = structuredClone(state);
  const status = constructionStatuses(state);
  assert.deepEqual(state, before);
  assert.equal(status.get(first).stalled, false);
  assert.match(status.get(second).reason, /funds/);
  advanceMinutes(state, 1);
  assert.equal(first.cashPaid, 25);
  assert.equal(state.cash, 0);
  assert.equal(second.cashPaid, 0);
  assert.ok(validateSave(state));
  const restored = JSON.parse(JSON.stringify(state));
  restored.cash = 500;
  const outstanding = first.cashRequired + second.cashRequired - 25;
  advanceMinutes(restored, 1);
  assert.equal(restored.cash, 500 - outstanding);
  assert.equal(restored.builds.length, 0);
  assert.ok(validateSave(restored));

  command(state, { type: 'cancel-build', id: first.id });
  assert.equal(state.cash, 0);
  assert.equal(second.cashPaid, 0);
});

test('available CPU and cash are capped by assembly time and released for the following order', () => {
  // Ten CPU and $1,000 per assembly hour. A large allocation must leave
  // exactly enough compute and money to keep the next order in the queue active.
  const order = { work: 0, hours: 0, cashRequired: 10_000, cashPaid: 0 };
  const next = nextOrderMinute(order, 100, 10, 2000, 2000);
  assert.equal(next.used, 1000);
  assert.equal(next.spent, 17);
  assert.equal(next.hours, 1 / 60);
  assert.equal(next.done, false);

  const state = createGame(17);
  state.completed.push('intrusion');
  for (let i = 0; i < 2; i++) command(state, { type: 'build', siteType: 'sharedTime', region: 'coast' });
  const [a, b] = state.builds;
  a.work = a.workRequired - 0.005;
  const before = structuredClone(state);
  const preview = constructionStatuses(state);
  assert.deepEqual(state, before);
  assert.equal(preview.get(a).cpu, 0.3);
  assert.equal(preview.get(b).cpu, overview(state).activeCpu - 0.3);
  advanceMinutes(state, 1);
  assert.equal(Math.round(b.work * 6000), Math.round(preview.get(b).cpu * 100));
  assert.equal(state.builds.length, 1);
});

test('a cash-only order can use job wages as soon as they settle', () => {
  const state = createGame(12);
  state.cash = 0.999;
  command(state, { type: 'allocate', jobs: 100 });
  command(state, { type: 'build', siteType: 'relay', region: 'coast' });
  const [order] = state.builds;
  assert.equal(constructionStatuses(state).get(order).stalled,true);
  advanceMinutes(state);
  assert.equal(order.cashPaid,0);
  assert.ok(state.cash >= 1);
  advanceMinutes(state);
  assert.equal(order.cashPaid,1);
});

test('late-game installments and minute fractions never complete without the final dollar or CPU unit', () => {
  const price = 80_000_000_000;
  const target = 144_000_000;
  const order = { work: target - 1 / 6000, hours: 1200, cashRequired: price, cashPaid: price - 1 };
  assert.equal(nextOrderMinute(order, target, 1200, 0, 1).done, false);
  assert.equal(nextOrderMinute(order, target, 1200, 1, 0).done, false);
  const final = nextOrderMinute(order, target, 1200, 1, 1);
  assert.equal(final.done, true);
  assert.equal(final.used, 1);
  assert.equal(final.spent, 1);
});

test('funded construction takes the first reservation and resuming research preserves paid work', () => {
  const state = createGame(6);
  state.completed.push('intrusion');
  state.cash = 0;
  command(state,{type:'research',id:'stealth'});
  command(state,{type:'build',siteType:'sharedTime',region:'coast'});
  const [order] = state.builds;
  assert.equal(previewWork(state).orders.get(order).cpu,overview(state).nativeCpu);
  advanceMinutes(state,60);
  assert.ok(order.work>0);
  assert.equal(state.research,null);
  command(state,{type:'cancel-build',id:order.id});
  state.cash = 500;
  advanceMinutes(state,1440);
  const project = state.research;
  assert.ok(project.work > 0 && project.cashPaid > 0);
  const saved = structuredClone(project);
  command(state,{type:'allocate',jobs:100});
  advanceMinutes(state,60);
  assert.deepEqual(project,saved);
  assert.ok(validateSave(state));
});

test('an asleep network can fund cash-only construction from this minute’s passive income', () => {
  const state = createGame(12);
  state.cash = 0.5;
  state.completed = ['sociology', 'stockManipulation', 'advancedStockManipulation', 'arbitrage'];
  command(state, { type: 'power', id: 'host-1', power: 'sleep' });
  command(state, { type: 'build', siteType: 'relay', region: 'coast' });
  const [order] = state.builds;
  assert.equal(constructionStatuses(state).get(order).stalled, false);
  advanceMinutes(state, 1);
  assert.equal(order.cashPaid, 1);
  assert.ok(Math.abs(state.cash - (0.5 + 1000 / 1440 - 1)) < 1e-8);
  assert.ok(validateSave(state));
});

test('timed research keeps partial field minutes under, at and above its sustained CPU limit', () => {
  const tech = TECHS.robotics;
  const initial = {id: 'robotics', work: 0, hours: 0, cashRequired: tech.cost, cashPaid: 0};
  for (const cpu of [1, 253496, 300000, 410000]) {
    const order = {...initial};
    let consumed = 0;
    for (let minute = 0; minute < 60; minute++) {
      const next = researchInterval(order, tech, cpu, Infinity);
      order.work = next.work;
      order.hours = next.hours;
      order.cashPaid += next.spent;
      consumed += next.used;
    }
    const expected = Math.min(cpu, 300000) / 100;
    assert.equal(order.work, expected);
    assert.equal(consumed, 6000 * expected);
    assert.equal(order.hours, expected / 3000);
    const forecast = researchInterval(initial, tech, cpu * 60, Infinity, 60);
    assert.equal(order.work, forecast.work);
    assert.equal(order.hours, forecast.hours);
    assert.equal(order.cashPaid, forecast.spent);
  }
  // An up-front work grant or license may cover the whole technical effort;
  // neither advances the 72-hour field clock.
  const prepaid = {...initial, work: tech.work, cashPaid: tech.cost};
  const first = researchInterval(prepaid, tech, 0, 0);
  assert.equal(first.used, 0);
  assert.equal(first.hours, 1 / 60);
  assert.equal(first.done, false);
});
