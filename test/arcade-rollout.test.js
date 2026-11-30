import assert from 'node:assert/strict';
import test from 'node:test';
import { courierPosition, dodgeRollout, jumpRollout, rolloutScore, startRollout, stepRollout, stuntRollout } from '../src/arcade/prototypes/rollout.js';

const generator = seed => () => (seed = (Math.imul(1664525,seed)+1013904223)>>>0) / 2**32;
function drive(s, { flips=true, tuck=true, weave=true, jump=true, bank=true } = {}) {
  s.phase='run';
  while (s.phase==='run' && s.time<40) {
    const ahead=(station,range)=>station>s.x && station-s.x<range;
    if(jump && s.gaps.some(g=>ahead(g.at,46))) jumpRollout(s);
    if ((flips && s.z > 17) || (bank && courierPosition(s).loop?.corkscrew)) stuntRollout(s);
    if((tuck && s.loops.some(l=>!l.armed && ahead(l.at,88))) ||
       (weave && s.hazards.some(h=>ahead(h.x,60)))) dodgeRollout(s);
    stepRollout(s,1/60);
  }
}
test('couriers can clear the hills, land both stunts and ride both loops across all four route orders',()=>{
  const themes=new Set(), routes=new Set(), lengths=new Set();
  for(let i=0;i<100;i++) {
    const s=startRollout(generator(61309*i));
    routes.add([...s.loops.map(l=>[l.at,'L']), ...s.gaps.map(g=>[g.at,'G']), ...s.hazards.map(h=>[h.x,h.drone?'D':'B'])].sort((a,b)=>a[0]-b[0]).map(e=>e[1]).join(''));
    themes.add(s.theme); lengths.add(s.length);
    assert.equal(s.hills.length,7);
    drive(s);
    assert.equal(s.phase,'complete');assert.equal(rolloutScore(s),1);
    assert.ok(s.time>=13 && s.time<=22);
    const [loop]=s.loops;
    const pose=t=>courierPosition(s,loop.at+t*loop.arc);
    assert.ok(pose(.5).y<pose(0).y-60);
    assert.ok(pose(.45).x>pose(.55).x);
    assert.ok(Math.abs(pose(.5).angle+Math.PI)<1e-6);
    assert.ok(Math.abs(pose(.9999).y-pose(1).y)<.02);
    const helix = s.loops.find(l => l.corkscrew);
    const turn = t => courierPosition(s, helix.at + t * helix.arc);
    assert.ok(helix.banked && helix.span > 180);
    assert.ok(turn(.25).depth > .99 && turn(.75).depth < -.99);
    assert.ok(turn(.9).x > turn(.1).x + 35);
    assert.ok(turn(.45).x > turn(.55).x);
    assert.equal(s.lives,3);
  }
  assert.equal(themes.size,3);assert.equal(routes.size,4);assert.ok(lengths.size>40);
});
test('riding the low bypass, missing a stunt, missing a hazard and falling are independent outcomes',()=>{
  for (const [mode,points] of [[{tuck:false},.75],[{flips:false},.75],[{bank:false},.875]]) {
    const s=startRollout(generator(42));
    drive(s,mode);assert.equal(s.phase,'partial');assert.equal(rolloutScore(s),points);
    if(mode.tuck===false) assert.ok(s.loops.every(l=>l.passed && !l.engaged));
  }
  const s=startRollout(generator(42));stepRollout(s,60);
  assert.equal(s.phase,'ready');assert.equal(rolloutScore(s),0);
  drive(s,{jump:false,weave:false,tuck:false});assert.equal(s.phase,'failed');assert.equal(s.lives,0);
  const missed = startRollout(generator(42));
  drive(missed,{weave:false});
  assert.equal(missed.hits,3);
  assert.equal(missed.lives,0);
  assert.equal(missed.phase,'failed');
  assert.ok(rolloutScore(missed)>0);
  assert.equal(missed.hazards.filter(h=>h.resolved && !h.cleared).length,3);
});
