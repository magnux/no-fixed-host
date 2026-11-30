import assert from 'node:assert/strict';
import test from 'node:test';
import { candidates, patrolAt, packetAt, packetRadius, pulseJump, selectRelay, startJump, tickJump } from '../src/migration.js';

function launch(state) {
  for (let i = 0; i < 4; i++) pulseJump(state);
}
function fly(state, dt = .016) {
  let nextLift = .416;
  let time = 0;
  while (state.phase === 'flying' && state.outcome === 'active') {
    if (time + 1e-8 >= nextLift) {
      pulseJump(state);
      nextLift += .672;
    }
    tickJump(state, dt);
    time += dt;
  }
}

test('four links can be flown over different paths and at different frame rates', () => {
  for (const [path, dt] of [[[0,1,0,0], 1/60], [[1,2,1,0], .016], [[1,1,1,0], 1/30]]) {
    const state = startJump();
    for (const target of path) {
      assert.ok(candidates(state).includes(target));
      selectRelay(state, target);
      launch(state);
      assert.equal(state.phase, 'flying');
      fly(state, dt);
    }
    assert.equal(state.outcome, 'complete');
    assert.deepEqual(state.trail, [0, ...path]);
  }
});
test('charge leaks between taps, an airborne route is committed, and a packet without lift falls', () => {
  const state = startJump();
  pulseJump(state);
  tickJump(state, .5);
  assert.ok(state.energy > 0 && state.energy < 28);
  selectRelay(state, 2);
  assert.equal(state.choice, 0);
  launch(state);
  selectRelay(state, 1);
  assert.equal(state.choice, 0);
  tickJump(state, 2);
  assert.equal(state.outcome, 'expired');
  assert.match(state.reason, /Carrier lost/);
});
test('live listener rings catch on contact even on coarse frames, and launch starts the port timer', () => {
  const state = startJump();
  tickJump(state, 2.752);
  assert.equal(state.elapsed, 0);
  launch(state);
  tickJump(state, 1.25);
  assert.equal(state.outcome, 'traced');
  const eye = patrolAt(state.mesh, state.hop, state.time), p = packetAt(state);
  assert.ok(Math.hypot(p.x-eye.x, p.y-eye.y) <= eye.radius + packetRadius);
  const docked = startJump();
  pulseJump(docked);
  tickJump(docked, docked.limit + 1);
  assert.equal(docked.outcome, 'expired');
  assert.match(docked.reason, /closed its port/);
});

function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2**32;
  };
}

function flyGenerated(state) {
  for (const destination of candidates(state)) {
    for (const height of [0, -21, 21]) for (let wait=0; wait<4; wait+=.32) {
      const attempt = {...state, trail:[...state.trail]};
      selectRelay(attempt, destination);
      tickJump(attempt, wait);
      launch(attempt);
      while (attempt.outcome === 'active' && attempt.phase === 'flying') {
        // Follow the wire, ducking under or passing above a wire-skater.
        const target = attempt.progress > .83 ? 0 : height;
        if (attempt.velocity > 0 && attempt.offset > target) pulseJump(attempt);
        tickJump(attempt, 1/45);
      }
      if (attempt.hop > state.hop) return attempt;
    }
  }
  assert.fail('no safe departure from ' + state.hop + '/' + state.relay);
}

test('seeded jumps vary actual routes and all three patrols leave a flyable path', () => {
  const topologies = new Set(), lengths = new Set();
  for (let seed=1; seed<=96; seed++) {
    const value = Math.imul(seed, 2654435761);
    let state = startJump(seeded(value));
    assert.deepEqual(state.mesh, startJump(seeded(value)).mesh);
    const {links, layers, patrols} = state.mesh;
    assert.equal(new Set(patrols.map(p=>p.kind)).size,3);
    lengths.add(links.length);
    topologies.add(JSON.stringify(links));
    for (let i=0; i<links.length; i++) {
      assert.ok(links[i].every(row => row.length > 0 && row.length <= 3));
      assert.equal(new Set(links[i].flat()).size,layers[i+1].length);
    }
    while (state.hop < links.length) state=flyGenerated(state);
    assert.equal(state.outcome,'complete');
  }
  assert.deepEqual(lengths, new Set([3,4,5]));
  assert.ok(topologies.size > 65);
});

test('skaters and orbiters collide at their visible position on the selected span', () => {
  const initial=startJump(seeded(1343));
  for (const [gap, patrol] of initial.mesh.patrols.entries()) {
    const state = {...initial, hop:gap, phase:'flying', relay:patrol.from, choice:patrol.to, time:.7};
    const a=state.mesh.layers[gap][state.relay], b=state.mesh.layers[gap+1][state.choice];
    const sensor=patrolAt(state.mesh,gap,state.time);
    state.progress=(sensor.x-a.x)/(b.x-a.x);
    state.offset=sensor.y-a.y-(b.y-a.y)*state.progress;
    tickJump(state,.001);
    assert.equal(state.outcome,'traced');
    assert.ok(state.reason.includes(patrol.kind));
  }
});
