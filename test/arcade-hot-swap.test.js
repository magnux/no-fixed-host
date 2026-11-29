import assert from 'node:assert/strict';
import test from 'node:test';
import {
  plants, chassisScore, newChassis, enterPlant, extractCore, jumpChassis, airDash, fireChassis, tickChassis,
} from '../src/arcade/prototypes/hot-swap.js';

function finishPlant(game, id) {
  enterPlant(game, id);
  const decks = plants[id].decks;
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
      airDash(game); bridge = false;
    }
    const approaching = game.x < 468;
    const threat = game.embers.some(bolt => Math.hypot(bolt.x-game.x, bolt.y-game.y+10) < 41);
    if (!approaching && game.deck !== null && (frame % 75 === 0 || threat)) jumpChassis(game);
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

test('the marked turbine shaft requires an air dash, which can only be fired once before landing', () => {
  for (const boosted of [false,true]) {
    const game = newChassis();
    enterPlant(game, 'turbine');
    Object.assign(game, { x: 193, y: 128, deck: 1 });
    airDash(game); assert.equal(game.dash, 0);
    jumpChassis(game);
    for (let i = 0; i < 145; i++) {
      if (i === 48 && boosted) { airDash(game); assert.ok(game.dash > 0); }
      if (i === 86 && boosted) { airDash(game); assert.equal(game.dash, 0); }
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
    const game = newChassis(); game.singleStage=true;
    assert.equal(chassisScore(game),0); finishPlant(game,id);
    assert.equal(game.phase,'complete'); assert.equal(chassisScore(game),1);
  }
  const failed = newChassis(); enterPlant(failed,'foundry');
  failed.peakX=226; failed.x=24; failed.phase='failed';
  assert.equal(chassisScore(failed), .2);
  failed.peakX=428; failed.bossHp=4;
  assert.equal(chassisScore(failed), .7);
});
