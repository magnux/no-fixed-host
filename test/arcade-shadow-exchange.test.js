import assert from 'node:assert/strict';
import test from 'node:test';
import { startPursuit, stepPursuit, leap, slide, firePulse, obstacleBox, platformX } from '../src/arcade/prototypes/shadow-exchange.js';

const dt = 1 / 120;

test('ordinary jump, slide and fire inputs can deliver all files across varied rooftop courses', () => {
  const layouts=new Set();
  for(let seed=1;seed<=50;seed++) {
    let rng=seed;
    const game=startPursuit(()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/2**32));
    layouts.add(JSON.stringify(game.gaps));
    for(let tick=0;tick<4000 && game.phase==='chase';tick++) {
      const edge=game.gaps[game.nextGap]?.[0]??Infinity;
      const obstacle=game.obstacles.find(o=>{
        const b=obstacleBox(o,game.time);return game.x<b.x+b.w+4 && b.x-game.x<27;
      });
      const bolt=game.shots.find(b=>b.rival && b.x>game.x && b.x-game.x<34);
      const charge=game.lobbed.find(c=>c.target>game.x && c.target-game.x<26);
      if(edge-game.x<12 || obstacle?.kind==='dolly' || charge ||
          (bolt && bolt.y>111 && edge-game.x>48)) leap(game);
      stepPursuit(game,dt,{firing:true,sliding:obstacle?.kind==='gantry'||(bolt&&bolt.y<=111)});
    }
    assert.equal(game.phase,'complete','seed '+seed);assert.ok(game.cover>0);
  }
  assert.equal(layouts.size,50);
});

test('balconies catch a descending runner and support a second jump', () => {
  const game=startPursuit();
  const p=game.platforms[0];
  Object.assign(game,{x:platformX(p,0)+2,y:p.y-.3,vy:60,grounded:false});
  stepPursuit(game,dt);
  assert.equal(game.y,p.y);assert.equal(game.grounded,true);
  leap(game);stepPursuit(game,dt);
  assert.ok(game.y<p.y && !game.grounded);
});

test('a lobber warns about its marked tile before the arc and an airborne runner clears the burst', () => {
  for(const jump of [false,true]){
    const game=startPursuit();
    const foe=game.enemies.find(e=>e.kind==='lobber');game.enemies=[foe];game.obstacles=[];game.couriers=[];
    game.x=foe.base-118;
    stepPursuit(game,dt);
    assert.ok(foe.warn>0);assert.equal(game.lobbed.length,0);
    const target=foe.target;
    while(!game.lobbed.length) stepPursuit(game,dt);
    assert.equal(game.lobbed[0].target,target);
    while(game.x<target+8) {
      if(jump && target-game.x<23 && target>game.x) leap(game);
      stepPursuit(game,dt);
    }
    assert.equal(game.cover,jump?4:3);
  }
});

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
    Object.assign(chase, { x: chase.gaps[0][0]-.2, cover: 1, files });
    stepPursuit(chase, dt);
    assert.equal(chase.phase, files ? 'partial' : 'failed');
    assert.equal(chase.nextGap, 1);
    const { x, time } = chase;
    leap(chase); firePulse(chase); stepPursuit(chase, dt);
    assert.equal(chase.x, x);
    assert.equal(chase.time, time);
  }
});
