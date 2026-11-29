import assert from 'node:assert/strict';
import test from 'node:test';
import { dodgeRollout, jumpRollout, rolloutScore, startRollout, stepRollout, stuntRollout } from '../src/arcade/prototypes/rollout.js';

function generator(seed) {
  return () => ((seed = (Math.imul(1664525,seed)+1013904223)>>>0) / 2**32);
}
function drive(s, perform) {
  s.phase='run';
  for(let i=0;s.phase==='run' && i<1600;i++) {
    perform(s);stepRollout(s,1/60);
  }
}
function cross(s) {
  if(s.x > s.gap-30 && s.x < s.gap-26) jumpRollout(s);
}
test('every courier variant offers a readable single jump, stunt landing and a fair weave window',()=>{
  const themes=new Set(), lengths=new Set(), counts=new Set();
  for(let i=0;i<80;i++){
    const s=startRollout(generator(61309*i));
    themes.add(s.theme);counts.add(s.hazards.length);lengths.add(s.length);
    drive(s,()=>{
      cross(s);
      if(s.z>16) stuntRollout(s);
      if(s.hazards.some(h=>h.x-s.x>0 && h.x-s.x<35)) dodgeRollout(s);
    });
    assert.equal(s.phase,'complete');assert.equal(rolloutScore(s),1);
    assert.ok(s.time>=15 && s.time<=25);
  }
  assert.equal(themes.size,3);assert.equal(counts.size,2);assert.ok(lengths.size>30);
});
test('an idle courier earns nothing; one jump without a stunt or safe hazard crossing earns one third',()=>{
  const s=startRollout(generator(42));
  stepRollout(s,60);assert.equal(s.phase,'ready');assert.equal(rolloutScore(s),0);
  drive(s,cross);assert.equal(s.phase,'partial');assert.equal(rolloutScore(s),1/3);
  const fall=startRollout(generator(42));drive(fall,()=>{});
  assert.equal(fall.phase,'failed');assert.equal(rolloutScore(fall),0);
});
