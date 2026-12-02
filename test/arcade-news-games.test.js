import test from 'node:test';
import assert from 'node:assert/strict';
import {
  changeLane,
  climb,
  flightScore,
  flightDistricts,
  startFlight,
  stepFlight,
} from '../src/arcade/prototypes/toll-skimmer.js';
import {
  constellationScore,
  selectBird,
  startConstellation,
  stepConstellation,
  thrust,
} from '../src/arcade/prototypes/laser-constellation.js';

function seeded(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
}

function steerToLane(flight, lane) {
  while (flight.target !== lane) changeLane(flight, Math.sign(lane - flight.target));
}
function collectRow(flight, row) {
  if (row.wall) {
    steerToLane(flight, row.coin);
    stepFlight(flight, row.trafficTime - .43 - flight.elapsed);
    assert.equal(climb(flight), true);
  } else {
    steerToLane(flight, row.gap);
    stepFlight(flight, row.trafficTime - flight.elapsed);
    steerToLane(flight, row.coin);
  }
  stepFlight(flight, row.time - flight.elapsed);
}
test('all four highways have reachable trailing coins and jumpable bus walls for a full minute', () => {
  const signatures = new Set();
  for (const [district] of flightDistricts.entries()) {
    for (let seed = 0; seed < 30; seed++) {
      const flight = startFlight(seeded(seed), district);
      if (!seed) signatures.add(flight.rows.map(row => row.coin).join(''));
      for (const row of flight.rows) {
        assert.equal(row.vehicles[row.coin], 'car');
        assert.ok(row.time - row.trafficTime >= .35 && row.time - row.trafficTime <= .43);
        if (row.wall) assert.equal(row.vehicles.filter(v => v === 'bus').length, 3);
        else {
          assert.equal(row.vehicles[row.gap], null);
          assert.equal(Math.abs(row.gap - row.coin), 1);
        }
        collectRow(flight, row);
        assert.equal(row.passed, true);
        assert.equal(row.struck, false);
      }
      assert.ok(flight.rows.filter(row => row.wall).length >= 5);
      stepFlight(flight, 100);
      assert.equal(flight.elapsed, 60);
      assert.equal(flight.lives, 3);
      assert.equal(flight.collected, flight.rows.length);
      assert.equal(flight.outcome, 'complete');
      assert.equal(flightScore(flight), 1);
      assert.equal(climb(flight), false);
      assert.equal(changeLane(flight, 1), false);
    }
  }
  assert.equal(signatures.size, 4);
});
test('three traffic collisions ground the drone and preserve the value of earlier tokens', () => {
  const active = startFlight(seeded(7));
  collectRow(active, active.rows[0]);
  for (let index = 1; index <= 3; index++) {
    const row = active.rows[index];
    steerToLane(active,row.coin);
    stepFlight(active, row.time - active.elapsed);
    assert.equal(active.lives, 3 - index);
  }
  assert.equal(active.outcome, 'partial');
  assert.equal(active.collected, 1);
  assert.equal(flightScore(active), 1/35);
  const idle = startFlight(seeded(7));
  stepFlight(idle, 60);
  assert.equal(idle.outcome, 'failed');
  assert.equal(flightScore(idle), 0);
});
test('jumping a low car can earn the original lane’s token without any steering', () => {
  const flight = startFlight(seeded(3), 0);
  const row = flight.rows.find(item => item.coin === flight.target);
  stepFlight(flight, row.trafficTime - .43);
  assert.equal(climb(flight), true);
  stepFlight(flight, row.time - flight.elapsed);
  assert.equal(flight.lane, 1);
  assert.equal(flight.collected, 1);
});
test('a late climb clears the car but misses its low token, and a bus cannot be jumped', () => {
  const f = startFlight(seeded(55));
  const row = f.rows[0];
  steerToLane(f,row.coin);
  stepFlight(f,row.trafficTime - .16);
  assert.equal(climb(f),true);
  stepFlight(f,row.time-f.elapsed);
  assert.equal(f.lives,3);
  assert.equal(f.collected,0);
  assert.equal(climb(f),false);
  for (const next of f.rows.slice(1)) {
    if (!next.wall) {collectRow(f,next); continue;}
    steerToLane(f,next.vehicles.indexOf('bus'));
    stepFlight(f,next.trafficTime-.39-f.elapsed);
    assert.equal(climb(f),true);
    stepFlight(f,next.trafficTime-f.elapsed);
    assert.equal(f.lives,2);
    break;
  }
});

test('laser controls move a single satellite, and a fast pass through a ring never locks it', () => {
  const orbit = startConstellation(seeded(3));
  for (let i = 0; i < orbit.birds.length; i++)
    assert.ok(
      Math.hypot(orbit.birds[i].x - orbit.birds[i].target.x, orbit.birds[i].y - orbit.birds[i].target.y) > 8,
    );
  const unchanged = orbit.birds[0].vx;
  selectBird(orbit, 1);
  const bird = orbit.birds[1],
    before = bird.vx;
  assert.equal(thrust(orbit, 1, 0), true);
  assert.equal(bird.vx, before + 4.25);
  assert.equal(orbit.birds[0].vx, unchanged);
  Object.assign(bird, { ...bird.target, vx: 16, vy: 0 });
  stepConstellation(orbit, 1.4);
  assert.equal(bird.locked, false);
  stepConstellation(orbit, orbit.deadline);
  assert.equal(orbit.outcome, 'failed');
  assert.equal(thrust(orbit, -1, 0), false);
});

test('all movable relays in every star and Platonic solid can be locked by observing offset and issuing normal impulse commands', () => {
  for (let seed = 0; seed < 42; seed++) {
    const orbit = startConstellation(seeded(seed), seed % 7);
    for (let i = 0; i < orbit.birds.length; i++) {
      selectBird(orbit, i);
      const bird = orbit.birds[i];
      while (!bird.locked && !orbit.outcome) {
        const ex = bird.target.x - bird.x,
          ey = bird.target.y - bird.y;
        const desiredX = Math.max(-10, Math.min(10, ex * 0.5));
        const desiredY = Math.max(-10, Math.min(10, ey * 0.5));
        const vx = desiredX - bird.vx,
          vy = desiredY - bird.vy;
        if (Math.abs(vx) > 2.2) thrust(orbit, Math.sign(vx), 0);
        if (Math.abs(vy) > 2.2) thrust(orbit, 0, Math.sign(vy));
        stepConstellation(orbit, 0.2);
      }
      assert.ok(bird.locked);
      assert.equal(thrust(orbit, -1, 0), false);
    }
    assert.equal(orbit.outcome, null);
    assert.ok(orbit.confirmation >= 0 && orbit.confirmation < .21);
    stepConstellation(orbit, .95 - orbit.confirmation);
    assert.equal(orbit.outcome, null, 'the completed shape stays lit for a full second');
    stepConstellation(orbit, .051);
    assert.equal(orbit.outcome, 'complete');
    assert.ok(orbit.elapsed < orbit.deadline);
    assert.equal(orbit.liveLinks, orbit.formation.edges.length);
    assert.equal(constellationScore(orbit),1);
  }
});

test('every formation uses the true solid or star edges and distinct pilot targets', () => {
  const geometry = [[4,6],[5,5],[8,12],[6,12],[7,7],[12,30],[20,30]];
  for(const [layout,[vertices,edges]] of geometry.entries()) {
    const orbit=startConstellation(seeded(42),layout);
    assert.equal(orbit.vertices.length,vertices);
    assert.equal(orbit.formation.edges.length,edges);
    assert.equal(orbit.fixed.size+orbit.birds.length,vertices);
    assert.equal(constellationScore(orbit),0);
    for(const [i,p] of orbit.vertices.entries()) for(const q of orbit.vertices.slice(i+1)) {
      assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>18,orbit.formation.name+' clearance');
    }
    if(orbit.formation.planar) {
      // Crossing star beams meet only at their numbered tips.
      assert.ok(orbit.formation.edges.every(([a,b])=>Math.abs(a-b)>1));
      for(const bird of orbit.birds) if(bird.vertex!==orbit.start) Object.assign(bird,bird.target,{vx:0,vy:0});
      stepConstellation(orbit,1.2);
      assert.equal(orbit.liveLinks,0,'the dark star waits for its entry');
      assert.ok(constellationScore(orbit)>0 && constellationScore(orbit)<.7);
      const entry=orbit.birds.find(b=>b.vertex===orbit.start);
      Object.assign(entry,entry.target,{vx:0,vy:0});stepConstellation(orbit,1.2);
      assert.equal(orbit.liveLinks,edges);
    }
  }
});
