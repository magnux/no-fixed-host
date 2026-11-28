import assert from 'node:assert/strict';
import test from 'node:test';
import { startPursuit, stepPursuit, leap, slide, firePulse } from '../src/arcade/prototypes/shadow-exchange.js';

const dt = 1 / 120;

test('all three dossiers can be extracted by firing, ducking and jumping the three marked rooftop gaps', () => {
  const chase = startPursuit();
  const edges = [450, 880, 1360];
  for (let tick = 0; tick < 4000 && chase.phase === 'chase'; tick++) {
    const edge = edges[chase.nextGap];
    if (edge && edge - chase.x <= 10 && edge > chase.x) leap(chase);
    const bolt = chase.shots.find(s => s.rival && s.x >= chase.x && s.x < chase.x + 38);
    if (bolt && bolt.y > 112 && !edgeNearby(edge, chase.x)) leap(chase);
    stepPursuit(chase, dt, { firing: true, sliding: Boolean(bolt && bolt.y <= 112) });
  }
  assert.equal(chase.phase, 'complete');
  assert.equal(chase.files, 3);
  assert.ok(chase.cover > 0);
  assert.ok(chase.time >= 25 && chase.time < 27);
});

function edgeNearby(edge, x) { return edge && edge - x > 0 && edge - x < 48; }

test('the opening shot is deflected while a gold case is closed and releases the case during its flash', () => {
  for (const exposed of [false, true]) {
    const chase = startPursuit();
    const runner = chase.couriers[0];
    Object.assign(runner, { x: 22, phase: 'running', glint: exposed ? 1 : 0 });
    firePulse(chase);
    for (let i = 0; i < 18; i++) stepPursuit(chase, dt);
    assert.equal(runner.phase, exposed ? 'dropped' : 'running');
    if (exposed) {
      for (let i = 0; i < 28; i++) stepPursuit(chase, dt);
      assert.equal(chase.files, 1);
      assert.equal(runner.phase, 'collected');
    }
  }
});

test('slide dodges high volleys, a low shot can reach a crouched agent, and cover never drops twice on impact', () => {
  const chase = startPursuit();
  slide(chase);
  function volley(y) { chase.shots.push({ x: chase.x + 2, y, rival: true, vx: -104 }); }
  volley(103);
  for (let i = 0; i < 10; i++) stepPursuit(chase, dt);
  assert.equal(chase.cover, 4);
  volley(115); volley(115);
  for (let i = 0; i < 10; i++) stepPursuit(chase, dt);
  assert.equal(chase.cover, 3);
});

test('a gap costs one cover and advances to its far edge; losing with recovered files yields a partial', () => {
  for (const files of [0, 1]) {
    const chase = startPursuit();
    Object.assign(chase, { x: 449.8, cover: 1, files });
    stepPursuit(chase, dt);
    assert.equal(chase.phase, files ? 'partial' : 'failed');
    assert.equal(chase.nextGap, 1);
    const { x, time } = chase;
    leap(chase); firePulse(chase); stepPursuit(chase, dt);
    assert.equal(chase.x, x);
    assert.equal(chase.time, time);
  }
});
