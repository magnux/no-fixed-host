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

test('the highway has a reachable coin in every row and stops at sixty seconds', () => {
  for (let seed = 0; seed < 15; seed++) {
    const flight = startFlight(seeded(seed));
    for (const row of flight.rows) {
      assert.notEqual(row.coin, row.mast);
      while (flight.target !== row.coin) changeLane(flight, Math.sign(row.coin - flight.target));
      stepFlight(flight, row.time - flight.elapsed);
      assert.ok(row.passed);
    }
    assert.equal(flight.outcome, null);
    stepFlight(flight, 100);
    assert.equal(flight.elapsed, 60);
    assert.equal(flight.hits, 0);
    assert.equal(flight.collected, flight.rows.length);
    assert.equal(flight.outcome, 'complete');
    assert.equal(flightScore(flight), 1);
    assert.equal(climb(flight), false);
    assert.equal(changeLane(flight, 1), false);
  }
});

test('all four city and weather combinations have distinct traffic, steering and fully collectible routes', () => {
  const signatures=new Set();
  for(const [i,district] of flightDistricts.entries()) {
    const f=startFlight(seeded(8712),i);
    signatures.add(f.rows.slice(0,18).map(row=>row.coin).join(''));
    assert.equal(f.rows.some(row=>row.secondMast!==undefined),['metro','mesa'].includes(district.id));
    for(const row of f.rows) {
      assert.notEqual(row.coin,row.secondMast);
      while(f.target!==row.coin) changeLane(f,Math.sign(row.coin-f.target));
      stepFlight(f,row.time-f.elapsed);
    }
    stepFlight(f,60);assert.equal(f.hits,0);assert.equal(f.collected,f.rows.length);
    assert.equal(flightScore(f),1);
  }
  assert.equal(new Set(flightDistricts.map(d=>d.weather)).size,4);
  assert.equal(new Set(flightDistricts.map(d=>d.speed)).size,4);assert.equal(signatures.size,4);
});

test('the first earned token counts and an unattended flight earns none', () => {
  const active=startFlight(seeded(7)), row=active.rows[0];
  while(active.target!==row.coin) changeLane(active,Math.sign(row.coin-active.target));
  stepFlight(active,row.time);
  assert.equal(active.collected,1);
  assert.equal(flightScore(active),1/35);
  const idle=startFlight(seeded(7));
  stepFlight(idle,60);assert.equal(flightScore(idle),0);
});

test('climbing a mast protects the haul, misses low coins, and needs two seconds to recharge', () => {
  const flight = startFlight(seeded(4));
  const mast = flight.rows[0].mast;
  flight.lane = flight.target = mast;
  flight.collected = 7;
  const next = flight.rows[0].time;
  stepFlight(flight, next - 0.25);
  assert.equal(climb(flight), true);
  assert.equal(climb(flight), false);
  stepFlight(flight, 0.25);
  assert.equal(flight.hits, 0);
  assert.equal(flight.collected, 7);
  assert.equal(climb(flight), false);
  const second = flight.rows[1];
  flight.lane = flight.target = second.mast;
  stepFlight(flight, second.time - flight.elapsed);
  assert.equal(flight.hits, 1);
  assert.equal(flight.collected, 5);
  const missed = startFlight(seeded(4));
  missed.lane = missed.target = missed.rows[0].coin;
  stepFlight(missed, next - 0.25);
  climb(missed);
  stepFlight(missed, 0.25);
  assert.equal(missed.collected, 0);
  stepFlight(missed, 100);
  assert.equal(missed.outcome, 'failed');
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
