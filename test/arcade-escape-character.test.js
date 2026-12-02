import assert from 'node:assert/strict';
import test from 'node:test';
import { escapeHazard, leap, shiftForm, startEscape, stepEscape, useFixture } from '../src/arcade/prototypes/escape-character.js';

function generator(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function travel(s, dir, until, limit = 1200) {
  const rescues = s.rescues;
  for (let i = 0; i < limit && !until(); i++) stepEscape(s, 1 / 120, dir);
  assert.equal(s.rescues, rescues, 'Unexpected rescue in ' + s.room + ' ' + s.message);
  assert.ok(until(), 'Stalled in ' + s.room + ' at ' + s.x + ',' + s.y);
}
function reach(s, target) {
  const dir = Math.sign(target - s.x);
  travel(s, dir, () => (s.x - target)*dir >= 0);
}
function jumpTo(s, x) {
  leap(s); reach(s, x); travel(s, 0, () => s.grounded);
}
function door(s, dir) {
  const next = s.rooms[s.room][dir < 0 ? 'left' : 'right'];
  travel(s, dir, () => s.room === next);
}
function passMachine(s, dir) {
  const device = s.rooms[s.room].hazard;
  const distance = device.type === 'cart' ? 52 : 23;
  if ((device.x - s.x)*dir < 0) return;
  reach(s, device.x - dir*distance);
  if (device.type === 'rotor' || device.type==='shutter') {
    travel(s,0, () => device.type==='rotor' ? Math.cos((s.time+device.offset)*1.55)<-.95 : (s.time+device.offset)%3.8 < .08);
    reach(s,device.x+dir*distance);
  } else if (device.type === 'cart') {
    // Let the trolley turn toward the character, then jump over its whole rail.
    travel(s, 0, () => (escapeHazard(s).x-device.x)*dir < -20);
    leap(s); reach(s, device.x + dir*distance); travel(s, 0, () => s.grounded);
  } else {
    const period = device.type === 'press' ? 4.4 : 3.1;
    travel(s, 0, () => (s.time+device.offset)%period < .1);
    reach(s, device.x + dir*distance);
  }
}
function cross(s, dir) {
  const room = s.rooms[s.room];
  if (room.hazard) passMachine(s, dir);
  if (s.room === 'tanks') {
    const pairs=room.platforms.slice(1).map(([left],i)=>[room.platforms[i][1],left]);
    if(dir<0) pairs.reverse();
    for(const [lip,opposite] of pairs) if (dir>0 ? s.x<lip : s.x>opposite) {
      reach(s, dir > 0 ? lip-7 : opposite+7);
      jumpTo(s, dir > 0 ? opposite+7 : lip-7);
    }
  }
  if (s.room === 'racks' && dir > 0) {
    if (s.zone==='office') {
      reach(s,206); travel(s,0,()=>s.onLift && s.y<109);
      jumpTo(s,269);
    } else for (const [left] of room.platforms.slice(1)) { reach(s, left-24); jumpTo(s, left+17); }
  }
  door(s,dir);
}
function recover(s) {
  while (s.room !== 'cradle') cross(s,1);
  passMachine(s,1); reach(s,210);
  assert.ok(s.unlocked);
}
function returnToLift(s) {
  reach(s,338); shiftForm(s); useFixture(s);
  assert.equal(s.room,'relay');
  while (s.room !== 'plenum') cross(s,-1);
  reach(s,214);
}

test('different maintenance layouts remain connected and beatable with full movement on the outward and return trips', () => {
  const orders = new Set(), gaps = new Set();
  for (let seed = 0; seed < 32; seed++) {
    const s = startEscape(generator(seed*7919),'factory','linear');
    orders.add(s.mapOrder.join('/')); gaps.add(s.rooms.tanks.platforms[0][1]);
    recover(s); returnToLift(s);
    if (seed % 2) {
      door(s,-1);
      shiftForm(s); // The core fits the grate, but only the shell can climb to the memory.
      for (const [,right] of s.rooms.vault.platforms.slice(1)) { reach(s, right+19); jumpTo(s,right-18); }
      reach(s,s.rooms.vault.memoryX);
      assert.ok(s.memory); cross(s,1); reach(s,214);
    }
    useFixture(s);
    assert.equal(s.ended, seed%2 ? 'complete' : 'partial');
  }
  assert.equal(orders.size,6);
  assert.ok(gaps.size>10);
});

test('the grates block an unmodified shell, and a core cannot reform under a grate', () => {
  const s = startEscape(generator(8),'factory','linear');
  leap(s); for (let i=0; i<160; i++) stepEscape(s, 1/120,-1);
  assert.equal(s.room,'dock'); assert.equal(s.x,s.rooms.dock.grate[1]+6);
  shiftForm(s); assert.ok(!s.core);
  recover(s); reach(s,338); shiftForm(s); useFixture(s);
  while (s.room !== 'dock') cross(s,-1);
  passMachine(s,-1); reach(s,s.rooms.dock.grate[1]-1);
  shiftForm(s); assert.ok(s.core);
});

test('the trolley collision follows its visible motion, and a salvage restores the entrance', () => {
  const s = startEscape(generator(5),'factory','linear');
  while (s.room !== 'relay') cross(s,1);
  const initial = escapeHazard(s).x;
  travel(s,0, () => Math.abs(escapeHazard(s).x-initial)>14);
  for (let i=0; i<480 && !s.rescues; i++) stepEscape(s,1/120,1);
  assert.equal(s.rescues,1); assert.equal(s.x,s.spawnX);
  assert.match(s.message,/trolley/);
});

test('a missed coolant jump can be retried and the long way home is also passable', () => {
  const s = startEscape(generator(31),'factory','linear');
  while (s.room !== 'tanks') cross(s,1);
  for (let i=0; i<500 && !s.rescues; i++) stepEscape(s,1/120,1);
  assert.equal(s.rescues,1); assert.equal(s.x,s.spawnX);
  recover(s);
  while (s.room !== 'dock') cross(s,-1);
  shiftForm(s); cross(s,-1); reach(s,214); useFixture(s);
  assert.equal(s.ended,'partial');
});


test('office lift and badge, depot shutters and orbital rotors permit a full return with the recovered memory', () => {
  for(const zone of ['office','depot','orbit']) {
    const orders=new Set();
    for(let seed=0;seed<16;seed++) {
      const s=startEscape(generator(seed*7919),zone,'linear');
      orders.add(s.mapOrder.join('/'));
      recover(s);
      if(zone==='office') assert.equal(s.badge,true);
      reach(s,338); shiftForm(s); useFixture(s);
      while(s.room!=='plenum') cross(s,-1);
      door(s,-1);shiftForm(s);
      for(const [,right] of s.rooms.vault.platforms.slice(1)){ reach(s,right+19);jumpTo(s,right-18); }
      reach(s,s.rooms.vault.memoryX);
      assert.equal(s.memory,true);
      cross(s,1);reach(s,214);useFixture(s);
      assert.equal(s.ended,'complete');
    }
    assert.ok(orders.size>1);
  }
});

test('optional service hatches have four playable shortcuts and change destination once the coupling is installed',()=>{
  for(const zone of ['factory','office','depot','orbit']) {
    const revisions=new Set(), sources=new Set();
    for(let seed=0;seed<12;seed++) {
      const s=startEscape(generator(61309*seed),zone,'linear');
      const room=s.rooms.spur, hatch=room.left;
      revisions.add(room.revision);sources.add(hatch);
      while(s.room!==hatch) cross(s,1);
      const enterHatch=()=>{reach(s,s.rooms[hatch].hatchX);useFixture(s);assert.equal(s.room,'spur');};
      enterHatch();door(s,-1);assert.equal(s.room,hatch);
      function useShortcut(destination) {
        enterHatch();
        if(room.hazard) passMachine(s,1);
        if(room.liftX) {
          reach(s,room.liftX+25);travel(s,0,()=>s.onLift && s.y<109);
          jumpTo(s,room.liftX+89);
        } else if(room.jetX) {
          reach(s,room.jetX);travel(s,0,()=>s.y<64);
          reach(s,room.jetX+75);travel(s,0,()=>s.grounded);
        }
        door(s,1);assert.equal(s.room,destination);
      }
      useShortcut('cradle');passMachine(s,1);reach(s,210);assert.ok(s.unlocked);
      while(s.room!==hatch) cross(s,-1);
      if(hatch==='tanks') {
        // Cross all islands west but stop before the left door, at the service hatch.
        const pairs=s.rooms.tanks.platforms.slice(1).map(([left],i)=>[s.rooms.tanks.platforms[i][1],left]);
        for(const [west,east] of pairs.reverse()) {reach(s,east+7);jumpTo(s,west-7);}
      } else if(s.rooms[hatch].hazard) passMachine(s,-1);
      useShortcut('vault');
    }
    assert.equal(revisions.size,2);assert.equal(sources.size,3);
  }
});

test('the third shell loss ends the run, two earlier losses return to the checkpoint', () => {
  const s = startEscape(generator(32));
  assert.equal(s.lives,3);
  s.room = 'tanks';
  for (let lives = 2; lives >= 0; lives--) {
    s.y = 300;
    s.x=(s.rooms.tanks.platforms[0][1]+s.rooms.tanks.platforms[1][0])/2;
    stepEscape(s,1/120,0);
    assert.equal(s.lives,lives);
    if (lives) {
      assert.equal(s.ended,'');
      assert.equal(s.x,s.spawnX);
    }
  }
  assert.equal(s.ended,'failed');
  stepEscape(s,1,1);
  assert.equal(s.lives,0);
});

test('each environment draws connected floor plans with varied objective positions and traversable shafts',()=>{
  const opposite={left:'right',right:'left',up:'down',down:'up'};
  for(const zone of ['factory','office','depot','orbit']) {
    const positions=new Set(), shapes=new Set();
    for(let n=0;n<24;n++) for(const kind of ['serpent','vertical','noodle']) {
      const s=startEscape(generator(n*717+1),zone,kind);
      const cells=s.plan.rooms, room=s.rooms;
      const seen=new Set(['dock']),queue=['dock'];
      for(const id of queue) for(const [dir,back] of Object.entries(opposite)) {
        const to=room[id][dir];
        if(!to)continue;
        assert.equal(room[to][back],id);
        if(!seen.has(to)){queue.push(to);seen.add(to);}
      }
      assert.equal(seen.size,7);
      const dock=cells.find(c=>c.id==='dock'),cradle=cells.find(c=>c.id==='cradle');
      positions.add([cradle.x-dock.x,cradle.y-dock.y].join());
      shapes.add(cells.map(c=>[c.id,c.left,c.right,c.up,c.down]).join('|'));
      const start=cells.find(cell=>cell.up);
      const dest=start.up;
      Object.assign(s,{room:start.id,x:room[start.id].upX,y:178});
      for(let i=0;i<240 && s.room===start.id;i++)stepEscape(s,1/120,0,-1);
      assert.equal(s.room,dest,'climb into upper room');
      for(let i=0;i<80 && s.room===dest;i++)stepEscape(s,1/120,0,1);
      assert.equal(s.room,start.id,'descend to original room');
    }
    assert.ok(positions.size>8);
    assert.ok(shapes.size>35);
  }
});
