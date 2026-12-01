import assert from 'node:assert/strict';
import test from 'node:test';
import { hidePatrols, newHide, stepHide } from '../src/arcade/prototypes/hide.js';
import { ferryPosition, shutterOpen } from '../src/arcade/prototypes/hide-layout.js';
import { newSoundings, dive } from '../src/arcade/prototypes/soundings.js';

function reachableHide(state) {
  const moves = [[0,1],[1,0],[0,0],[0,-1],[-1,0]];
  const queue = [state], visited = new Set();
  for (let i=0; i<queue.length; i++) for (const move of moves) {
    const next=stepHide(queue[i],...move);
    if (next.outcome==='complete') return next;
    const key=[next.pos,next.beat%8,next.key].join('/');
    if (!next.outcome && !visited.has(key)) { visited.add(key); queue.push(next); }
  }
}

test('both hosts are reachable with a stolen key before the deadline across seeded search grids', () => {
  const blueprints=new Set();
  for (let seed=0;seed<40;seed++) {
    const start=newHide(()=>seed/40);
    blueprints.add(start.layout.streets.join(''));
    assert.equal(start.layout.streets.length,8);
    assert.ok(start.layout.streets.every(row=>row.length===15));
    for(const target of [0,1]) {
      const finish=reachableHide({...start,target});
      assert.ok(finish?.key);
      assert.ok(finish.turn<start.budgets[target]);
    }
    assert.deepEqual(newHide(()=>seed/40).layout.streets,start.layout.streets);
  }
  assert.ok(blueprints.size>30);
});

test('seven guards in six patterns cover open tiles and freeze the detecting beat', () => {
  const start={...newHide(()=>0),target:0};
  let foundSweep=false, foundVacated=false;
  for (let beat=0;beat<8;beat++) {
    const frame=hidePatrols(start,beat), nextFrame=hidePatrols(start,beat+1);
    assert.equal(frame.length,7);
    assert.equal(new Set(frame.map(g=>g.id)).size,6);
    for (const g of frame) for (const [x,y] of g.lit) assert.equal(start.layout.streets[y][x],'.');
    const sees=(guards,x,y)=>guards.some(g=>g.lit.some(p=>p[0]===x && p[1]===y));
    start.layout.streets.forEach((row,y)=>[...row].forEach((tile,x)=>{
      if (tile === '#' || (y === start.layout.ferry.y && x >= 8 && x <= 10) ||
          start.layout.shutters.some(d => d.point[0] === x && d.point[1] === y)) return;
      const before={...start,pos:[x,y],beat};
      const after=stepHide(before,0,0);
      if (sees(frame,x,y)||sees(nextFrame,x,y)) {
        assert.equal(after.outcome,'caught');
        assert.ok(sees(hidePatrols(after),x,y));
        if (!sees(frame,x,y)) {foundSweep=true;assert.equal(after.beat,beat+1);}
      } else {
        assert.notEqual(after.outcome,'caught');
        if(sees(hidePatrols(start,beat+7),x,y)) foundVacated=true;
      }
    }));
  }
  assert.ok(foundSweep && foundVacated);
  assert.equal(stepHide(start,-1,0),start);
  assert.equal(stepHide({...start,turn:start.budgets[0]-1},0,0).outcome,'expired');
});

test('shutters, the guarded key and the cargo shuttle use the same phase as the player', () => {
  const state = {...newHide(()=>.25),target:0}, layout = state.layout;
  const touches = (a,b) => a[0] === b[0] && a[1] === b[1];
  for (const point of [layout.key, ...layout.shutters.map(door=>door.point)]) {
    assert.ok(layout.frames.some(guards=>guards.some(g=>g.lit.some(p=>touches(p,point)))));
    assert.ok(layout.frames.some(guards=>guards.every(g=>!g.lit.some(p=>touches(p,point)))));
  }
  for (const door of layout.shutters) {
    const beat = layout.frames.findIndex((_,t)=>!shutterOpen(door,t));
    const at = {...state,pos:[door.point[0]-1,door.point[1]],beat};
    assert.equal(stepHide(at,1,0),at);
  }
  const beat = layout.frames.findIndex((_,t)=>ferryPosition(layout,t)[0]===8 && ferryPosition(layout,t+1)[0]===9);
  // Isolate machinery from patrol optics; the accompanying tests exercise the combined course.
  const unguarded = {...layout, lights:layout.lights.map(()=>new Set())};
  const boarding = {...state,layout:unguarded,beat,pos:[8,layout.ferry.y]};
  const transfer = stepHide(boarding,0,0);
  assert.deepEqual(transfer.pos,[9,layout.ferry.y]);
  assert.deepEqual(stepHide(transfer,0,0).pos,[10,layout.ferry.y]);
  assert.equal(stepHide(boarding,1,0),boarding,'an empty channel cannot be entered');
});

test('reaching a safe host without collecting its key leaves the search open', () => {
  const start={...newHide(()=>0),target:0};
  let checked=false;
  for(let beat=0;beat<8;beat++){
    const state={...start,pos:start.layout.hosts[0].point,beat};
    if(stepHide(state,0,0).outcome==='') {
      assert.equal(stepHide({...state,key:true},0,0).outcome,'complete'); checked=true;break;
    }
  }
  assert.ok(checked);
});

const diveControls = { N: 'North', E: 'East', S: 'South', W: 'West', x: 'work', b: 'beacon', p: 'ping' };
function followDive(chart, commands) {
  return [...commands].reduce((sub, key) => dive(sub, diveControls[key]), newSoundings(chart));
}

test('all three Soundings charts have full trench expeditions through two wrecks and an air bell', () => {
  const routes = ['NNExSEEEExNEExESESEb', 'NNEExSEEExEEExSSEEEb', 'NEExNEEExEEEExSSEEb'];
  for (const [chart, route] of routes.entries()) {
    const sub = followDive(chart, route);
    assert.equal(sub.outcome, 'trench');
    assert.equal(sub.salvage, 2);
    assert.equal(sub.bells.size, 1);
    assert.ok(sub.hull > 0 && sub.oxygen > 0);
  }
});

test('Soundings requires physical salvage and pressure protection, and bells service a single visit', () => {
  const start = newSoundings(0);
  assert.equal(dive(start, 'beacon'), start);
  assert.equal(dive(start, 'West'), start);
  const collar = followDive(0, 'NNEx');
  assert.equal(collar.salvage, 1);
  assert.equal(dive(collar, 'work'), collar);
  const shelf = followDive(0, 'NNExSSSEb');
  assert.equal(shelf.outcome, 'shelf');
  const deepEdge = { ...start, x: 6, y: 0 };
  assert.equal(dive(deepEdge, 'East'), deepEdge);
  assert.equal(dive({ ...collar, x: 6, y: 0 }, 'East').x, 7);
  const bell = followDive(0, 'NNExSEEEEx');
  assert.equal(bell.oxygen, 16);
  assert.equal(dive(bell, 'work'), bell);
  assert.equal(dive({ ...start, oxygen: 1 }, 'wait').outcome, 'empty');
});

test('active sonar reveals terrain but makes an eel pursue the ping point; contact damages the hull', () => {
  const sub = newSoundings(0);
  const nearby = { ...sub, x: 5, y: 1, eel: { x: 7, y: 1 }, hull: 2 };
  const ping = dive(nearby, 'ping');
  assert.equal(ping.charge, 3);
  assert.ok(ping.seen.size > nearby.seen.size);
  assert.equal(ping.eel.x, 6);
  const hit = dive(ping, 'wait');
  assert.equal(hit.hull, 1);
  assert.equal(hit.grace, 3);
  assert.equal(dive(hit, 'wait').hull, 1);
  assert.equal(dive({ ...nearby, hull: 1, eel: { x: 6, y: 1 } }, 'ping').outcome, 'breach');
});
