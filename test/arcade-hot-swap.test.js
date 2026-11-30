import assert from 'node:assert/strict';
import test from 'node:test';
import {
  plants, chassisScore, newChassis, enterPlant, extractCore, jumpChassis, dashChassis, fireChassis, tickChassis,
} from '../src/arcade/prototypes/hot-swap.js';

function finishPlant(game, id) {
  enterPlant(game, id);
  const decks = plants[id].decks;
  // The Ice Mantis rises higher; take a closer firing position and a longer jump cadence.
  const firingPosition = id === 'condenser' ? 485 : 468;
  const jumpInterval = id === 'condenser' ? 100 : 75;
  let bridge = false;
  for (let frame = 0; frame < 4800 && game.phase === 'run'; frame++) {
    if (game.deck !== null && game.deck < decks.length - 1) {
      const right = decks[game.deck][1], distance = decks[game.deck + 1][0] - right;
      // Launch early across a short gap; use the marked lip and dash at the apex across a long one.
      if (game.x >= right - (distance > 100 ? 6 : 22)) {
        bridge = distance > 100;
        jumpChassis(game);
      }
    }
    if (bridge && !game.usedDash && game.deck === null && game.vy > -30) {
      dashChassis(game); bridge = false;
    }
    const approaching = game.x < firingPosition;
    const threat = game.embers.some(bolt => Math.hypot(bolt.x-game.x, bolt.y-game.y+10) < 41);
    if (!approaching && game.deck !== null && (frame % jumpInterval === 0 || threat)) jumpChassis(game);
    tickChassis(game, 1/120, Number(approaching), true);
  }
  assert.ok(['swap', 'complete'].includes(game.phase), id + ' ended ' + game.phase + ' at ' + game.x + ', ' + game.y + '; ' + game.message);
}

test('every contract is independently beatable using its regular movement and attack inputs', () => {
  for (const id of Object.keys(plants)) {
    const game = newChassis();
    finishPlant(game, id);
    assert.deepEqual(game.cleared, [id]);
    extractCore(game);
    assert.equal(game.phase, 'complete');
  }
});

test('the four cores can optionally be linked in one run, with repairs and new modules at each swap', () => {
  const game = newChassis();
  for (const id of ['condenser','foundry','uplink','turbine']) {
    finishPlant(game, id);
    assert.equal(game.maxHp, id === 'condenser' ? 5 : 6);
  }
  assert.equal(game.phase, 'complete');
  assert.equal(game.cleared.length, 4);
});

test('the Foundry gate equips the shield in a standalone rescue and in connected practice stages', () => {
  const game = newChassis();
  enterPlant(game, 'foundry');
  assert.equal(game.shieldUnlocked, false);
  Object.assign(game, {x:428, deck:3});
  tickChassis(game, 0, 0, false);
  assert.equal(game.shieldUnlocked, true);
  assert.equal(chassisScore(game), .4);
  game.phase = 'swap';
  enterPlant(game, 'turbine');
  assert.equal(game.shieldUnlocked, true);
});

test('the reactive shield absorbs heavy bolts, recharges after eight play seconds and allows firing throughout', () => {
  const game = newChassis({shieldUnlocked:true});
  enterPlant(game, 'turbine');
  function heavyBolt() {
    game.embers.push({x:game.x, y:game.y-10, vx:0, vy:0, heavy:true});
    tickChassis(game, 0, 0, false);
  }
  function wait(seconds) {
    for (let i = 0; i < Math.round(seconds*100); i++) tickChassis(game, .01, 0, false);
  }
  heavyBolt();
  assert.equal(game.hp,5);
  assert.equal(game.embers.length,0);
  assert.equal(game.shieldCooldown,8);
  fireChassis(game);
  assert.equal(game.bullets.length,1);
  wait(7.99);
  heavyBolt();
  assert.equal(game.hp,3);
  wait(1.21);
  heavyBolt();
  assert.equal(game.hp,3);
  assert.equal(game.shieldHits,2);
});

test('the same shield protects against environmental hazards and enemy contact', () => {
  for (const collision of ['fall','vent','crawler','boss']) {
    for (const shieldUnlocked of [false,true]) {
      const game = newChassis({shieldUnlocked});
      enterPlant(game,'turbine');
      if (collision === 'fall') Object.assign(game,{y:195, deck:null});
      if (collision === 'vent') Object.assign(game,{x:158, y:128, deck:1, elapsed:2.4});
      if (collision === 'crawler') game.x = plants.turbine.crawler;
      if (collision === 'boss') Object.assign(game,{x:574, y:119, deck:null});
      tickChassis(game,0,0,false);
      assert.equal(game.hp,shieldUnlocked ? 5 : 4, collision);
      assert.equal(game.shieldCooldown,shieldUnlocked ? 8 : 0);
    }
  }
});

test('ordinary movement uses 70% of the original speed and holding dash runs at 120% after the burst', () => {
  const game = newChassis();
  enterPlant(game, 'foundry');
  // Stay on one level deck, clear of enemies and its vent.
  Object.assign(game, {x:465, deck:3, checkpoint:true});
  const start = game.x;
  tickChassis(game, .1, 1, false);
  assert.ok(Math.abs(game.x - start - 7.28) < 1e-8);
  dashChassis(game);
  for (let i = 0; i < 36; i++) tickChassis(game, 1/120, 1, false, true);
  assert.equal(game.dash, 0);
  const afterBurst = game.x;
  tickChassis(game, .1, -1, false, true);
  assert.ok(Math.abs(afterBurst - game.x - 12.48) < 1e-8);
  const released = game.x;
  tickChassis(game, .1, -1, false, false);
  assert.ok(Math.abs(released - game.x - 7.28) < 1e-8);
});

test('a dash launches from the ground, and holding it does not repeat the burst', () => {
  const game = newChassis();
  enterPlant(game, 'turbine');
  const start = game.x;
  dashChassis(game);
  tickChassis(game, 1/120, 0, false, true);
  assert.ok(game.dash > 0);
  assert.ok(game.x > start);
  assert.equal(game.deck, 0);
  for (let i = 0; i < 30; i++) tickChassis(game, 1/120, 0, false, true);
  assert.equal(game.dash, 0);
  // Tapping again as the jet ends must leave an interval of ordinary vulnerability.
  dashChassis(game);
  assert.equal(game.dash, 0);
  for (let i = 0; i < 30; i++) tickChassis(game, 1/120, 0, false, true);
  const stopped = game.x;
  tickChassis(game, .1, 0, false, true);
  assert.equal(game.x, stopped);
  dashChassis(game, -1);
  tickChassis(game, 1/120, 0, false);
  assert.ok(game.x < stopped);
});

test('the marked turbine shaft can be crossed with one midair burst, with no second burst in the same jump', () => {
  for (const boosted of [false,true]) {
    const game = newChassis();
    enterPlant(game, 'turbine');
    Object.assign(game, { x: 193, y: 128, deck: 1 });
    jumpChassis(game);
    for (let i = 0; i < 145; i++) {
      if (i === 48 && boosted) { dashChassis(game); assert.ok(game.dash > 0); }
      if (i === 86 && boosted) { dashChassis(game); assert.equal(game.dash, 0); }
      tickChassis(game, 1 / 120, Number(game.x < 320), false);
    }
    assert.equal(game.x > 300, boosted);
    if (boosted) assert.equal(game.deck, 2);
  }
});

test('failure retains a partial outcome when a prior contract was recovered', () => {
  for (const recovered of [false,true]) {
    const game = newChassis();
    if (recovered) finishPlant(game, 'turbine');
    enterPlant(game, 'foundry');
    for (let i = 0; i < 2200 && game.phase === 'run'; i++) tickChassis(game, 1 / 120, 1, false);
    assert.equal(game.phase, recovered ? 'partial' : 'failed');
  }
});

test('single-stage rescue earns fractional travel and boss progress, ending immediately on extraction',()=>{
  for (const id of Object.keys(plants)) {
    for (const cadence of [0, .4, .8, 1.19]) {
      const game = newChassis();
      game.cadence = cadence;
      game.singleStage = true;
      assert.equal(chassisScore(game), 0);
      finishPlant(game, id);
      assert.equal(game.phase, 'complete');
      assert.equal(chassisScore(game), 1);
    }
  }
  const failed = newChassis(); enterPlant(failed,'foundry');
  failed.peakX=226; failed.x=24; failed.phase='failed';
  assert.equal(chassisScore(failed), .2);
  failed.peakX=428; failed.bossHp=4;
  assert.equal(chassisScore(failed), .7);
});
