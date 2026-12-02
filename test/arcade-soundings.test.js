import assert from 'node:assert/strict';
import test from 'node:test';
import { newSoundings, swim, diveAction, reefAt } from '../src/arcade/prototypes/soundings.js';

function steer(s,x,y) {
  for(let i=0;i<60*15 && !s.outcome && Math.hypot(s.x-x,s.y-y)>6;i++) {
    swim(s,1/60,Math.max(-1,Math.min(1,(x-s.x)/18)),Math.max(-1,Math.min(1,(y-s.y)/18)));
  }
  assert.ok(Math.hypot(s.x-x,s.y-y)<=6,'Sub stalled at '+[s.x,s.y]+' on course for '+[x,y]+': '+s.outcome);
}
function visit(s,id,action) {
  const item=s.items.find(item=>item.id===id);
  steer(s,item.x,item.y);
  assert.equal(diveAction(s,action),true);
}

test('all three reef caverns can be swum continuously to a full or partial survey',()=>{
  for(let chart=0;chart<3;chart++) for(const outcome of ['trench','shelf']) {
    const s=newSoundings(chart);
    steer(s,220,165);visit(s,'port-wreck','work');
    if(outcome==='shelf') visit(s,'shelf','beacon');
    else {
      const bell=s.items.find(i=>i.type==='bell');
      // Swim above each reef island, just under the cave ceiling.
      for(let x=360;x<bell.x;x+=16) steer(s,x,reefAt(s,x).top+32);
      visit(s,'bell-1','work');
      for(let x=bell.x+12;x<830+(1-chart)*28;x+=18) steer(s,x,reefAt(s,x).top+32);
      visit(s,'cable-wreck','work');
      for(let x=s.x+16;x<1200;x+=16) steer(s,x,reefAt(s,x).top+35);
      visit(s,'trench','beacon');
    }
    assert.equal(s.outcome,outcome);
  }
});

test('idle time drains oxygen, steering accelerates, and sonar creates an active lure',()=>{
  const s=newSoundings();
  for(let i=0;i<60;i++)swim(s,1/60,0,0);
  assert.ok(s.oxygen<59.01 && s.oxygen>58.99);
  const x=s.x;swim(s,1/60,1,0);assert.ok(s.x>x && s.x<x+1);
  assert.ok(diveAction(s,'ping'));assert.equal(diveAction(s,'ping'),false);
  assert.ok(s.lure && s.sonar>0);
  s.eel={x:s.x,y:s.y};swim(s,1/60);
  assert.equal(s.hull,2);swim(s,1/60);assert.equal(s.hull,2);
  s.oxygen=.001;swim(s,.03);assert.equal(s.outcome,'empty');
});
