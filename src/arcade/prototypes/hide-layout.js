// Occupied and illuminated cells share the same eight-beat cycle as the board.
export const columns = 15, rows = 8, cycle = 8;
const directions = [[1,0], [0,1], [-1,0], [0,-1]];
export const moves = [
  { name:'Up', es:'Arriba', key:'ArrowUp', letter:'w', dx:0, dy:-1 },
  { name:'Left', es:'Izquierda', key:'ArrowLeft', letter:'a', dx:-1, dy:0 },
  { name:'Wait', es:'Esperar', key:'.', letter:'h', dx:0, dy:0 },
  { name:'Right', es:'Derecha', key:'ArrowRight', letter:'d', dx:1, dy:0 },
  { name:'Down', es:'Abajo', key:'ArrowDown', letter:'s', dx:0, dy:1 },
];
const districts = [
  ['Cable Exchange','Central de cables'], ['Mirror Archives','Archivo de espejos'],
  ['Night Sorting Hall','Clasificación nocturna'], ['Switchyard','Patio de enlaces'],
];
export const coord = ([x, y]) => String.fromCharCode(65 + x) + (y + 1);
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const indexOf = ([x,y]) => y * columns + x;
const open = (layout, x, y) => layout.streets[y]?.[x] === '.';
// The shutters admit traffic through five beats of each eight-beat scan.
export function shutterOpen(door, beat) { return (beat + door.offset) % cycle < 5; }

const ferryTrack = [8, 8, 9, 10, 10, 10, 9, 8];
export function ferryPosition(layout, beat) {
  return [ferryTrack[(beat + layout.ferry.offset) % cycle], layout.ferry.y];
}

function admits(layout, point, beat) {
  if (!open(layout, ...point)) return false;
  const door = layout.shutters.find(d => same(d.point, point));
  return !door || shutterOpen(door, beat);
}

function ray(layout, origin, dir, range, beat) {
  const lit = [origin];
  for (let step = 1; step <= range; step++) {
    const p = [origin[0] + step * dir[0], origin[1] + step * dir[1]];
    if (!admits(layout, p, beat)) break;
    lit.push(p);
  }
  return lit;
}

// The echo probe sends two short concentric pulses down the accessible aisles.
function echoRing(layout, origin, phase, beat) {
  const ring = phase === 4 ? 1 : phase === 5 ? 2 : 0;
  const visited = new Set([indexOf(origin)]);
  let frontier = [origin];
  for (let radius = 0; radius < ring; radius++) {
    const next = [];
    for (const [x,y] of frontier) for (const [dx,dy] of directions) {
      const point = [x+dx,y+dy];
      if (!admits(layout, point, beat) || visited.has(indexOf(point))) continue;
      visited.add(indexOf(point));
      next.push(point);
    }
    frontier = next;
  }
  return ring ? [origin, ...frontier] : [origin];
}

function patrolFrame(layout, guard, beat) {
  const t = (beat + guard.offset) % cycle;
  let pos = guard.pos, heading, lit;
  if (guard.path) {
    const i = t % guard.path.length;
    pos = guard.path[i];
    const next = guard.path[(i+1) % guard.path.length];
    heading = [next[0]-pos[0],next[1]-pos[1]];
  } else heading = directions[Math.floor(t/2)];
  if (guard.id === 'echo') {
    lit = echoRing(layout, pos, t, beat);
  } else if (guard.id === 'prism') {
    heading = [[1,1],[-1,1],[-1,-1],[1,-1]][Math.floor(t/2)];
    lit = ray(layout,pos,heading,guard.range,beat);
  } else if (guard.id === 'cross') {
    // The crossing flashes two perpendicular arms, then has one dark beat to cycle.
    lit = t % 4 === 3 ? [pos] : [...ray(layout,pos,heading,2,beat), ...ray(layout,pos,[-heading[1],heading[0]],2,beat).slice(1)];
  } else lit = ray(layout,pos,heading,guard.range,beat);
  return {...guard,pos,heading,lit};
}

function makeLayout(random) {
  const pick = n => Math.floor(random() * n);
  const streets = Array.from({length:rows}, () => Array(columns).fill('.'));
  const district = pick(districts.length);
  const gates = [1+pick(2), 4+pick(3)];
  const ferry = { y:1+pick(2), offset:pick(cycle) };
  const lowerCrossing = 5+pick(2);
  for (let y=0;y<rows;y++) {
    if (!gates.includes(y)) streets[y][4] = '#';
    if (y !== ferry.y && y !== lowerCrossing) streets[y][9] = '#';
  }
  const key = [6+pick(2),pick(2) ? 1 : 6];
  const start = [0, 3+pick(2)];
  const hosts = [
    { name:'Relay', es:'Repetidor', mark:'A', point:[14,pick(2)] },
    { name:'Vault', es:'Bóveda', mark:'B', point:[14,6+pick(2)] },
  ];
  const sentries=[];
  function skimmer(x,y,dx,dy,kind) {
    const path = [[x,y],[x+dx,y+dy],[x+2*dx,y+2*dy],[x+dx,y+dy]];
    sentries.push({id:kind, name:kind==='rail'?'Rail tracker':'Skimmer', path, range:kind==='rail'?2:1, offset:pick(cycle)});
  }
  function post(id,name,x,y,range) {
    const guard = {id, name, pos:[x,y], range, offset:pick(cycle)};
    sentries.push(guard);
    return guard;
  }
  const upper = post('iris','Iris turret',2,gates[0],3);
  const lower = post('prism','Prism lookout',3,gates[1]-1,3);
  const shutters = [
    { point:[4,gates[0]], offset:(upper.offset+1)%cycle },
    { point:[4,gates[1]], offset:(lower.offset+1)%cycle },
  ];
  post('echo','Echo probe',key[0],key[1] === 1 ? 3 : 4,2);
  // One rotating patrol assignment for the freight district leaves room to scout.
  switch (pick(3)) {
    case 0: post('cross','Cross scanner',8,ferry.y+2,2); break;
    case 1: skimmer(11,lowerCrossing-2,0,1,'rail'); break;
    default: skimmer(11,ferry.y,1,0,'skimmer'); break;
  }
  // Preserve the actual lanes the sentries watch, including both shutter
  // thresholds, the vault key and the approaches on either side of the river.
  const protectedCells = [start,key,...hosts.map(h=>h.point), ...sentries.flatMap(g=>g.path || [g.pos]),
    [3,gates[0]],[3,gates[1]],[5,gates[0]],[5,gates[1]], [key[0],key[1] === 1 ? 2 : 5],
    ...[8,9,10,11].map(x=>[x,ferry.y]), [8,lowerCrossing],[10,lowerCrossing],[10,ferry.y+1],[8,ferry.y-1]];
  for (const first of [0,5,10]) for (let block=0;block<3;block++) {
    const x=first+pick(4), y=pick(rows);
    for (const xx of [x,Math.min(first+3,x+1)]) {
      if (!protectedCells.some(p=>same(p,[xx,y]))) streets[y][xx]='#';
    }
  }
  const layout = {streets:streets.map(r=>r.join('')),hosts,key,start,shutters,ferry,district:districts[district]};
  layout.frames = Array.from({length:cycle},(_,t)=>sentries.map(g=>patrolFrame(layout,g,t)));
  layout.lights = layout.frames.map(frame=>new Set(frame.flatMap(g=>g.lit.map(indexOf))));
  return layout;
}

// A boarded shuttle carries the robot one tile as the patrols advance. A move
// can be detected at the boarding tile now or the arrival tile on the next beat.
function transition(layout, x, y, beat, dx, dy) {
  const entry = [x+dx,y+dy], nextBeat = beat + 1;
  if (!admits(layout,entry,beat)) return null;
  const onFerry = same(entry,ferryPosition(layout,beat));
  if (!onFerry && entry[0] === 9 && entry[1] === layout.ferry.y) return null;
  const arrival = onFerry ? ferryPosition(layout,nextBeat) : entry;
  if (!admits(layout,arrival,nextBeat)) return null;
  const caughtNow = layout.lights[beat%cycle].has(indexOf(entry));
  if (caughtNow) return {pos:entry, beat, caught:true};
  return {pos:arrival, beat:nextBeat, caught:layout.lights[nextBeat%cycle].has(indexOf(arrival))};
}

// Check both extractions in space and time. A relay can only be entered after
// taking the access key, and the runner must survive the current AND next scan.
function routes(layout) {
  const lengths = [Infinity, Infinity], queue = [[...layout.start,0,false]], seen = new Set();
  for (let head=0;head<queue.length;head++) {
    const [x,y,t,unlocked] = queue[head], nextBeat=(t+1)%cycle;
    for (const {dx,dy} of moves) {
      const step = transition(layout,x,y,t,dx,dy);
      if (!step || step.caught) continue;
      const [nx,ny] = step.pos, tile = indexOf(step.pos);
      const key = unlocked || same(layout.key,step.pos);
      const visit = (tile*cycle+nextBeat)*2 + Number(key);
      if (seen.has(visit)) continue;
      seen.add(visit);
      if (key) layout.hosts.forEach((host,i)=>{if (same(host.point,[nx,ny])) lengths[i]=Math.min(lengths[i],t+1);});
      if (lengths.every(Number.isFinite)) return lengths;
      queue.push([nx,ny,t+1,key]);
    }
  }
  return lengths;
}

export function newHide(random=Math.random) {
  // Seed a private stream before retrying so even a constant RNG in a tester
  // selects a repeatable set of alternate blueprints.
  let seed = Math.floor(random()*0x100000000) >>> 0;
  const next = () => ((seed = (Math.imul(seed,1664525)+1013904223) >>> 0)/0x100000000);
  for (let tries=0; tries<=16; tries++) {
    if (tries===16) seed=3; // A verified two-exit blueprint after sixteen rejected layouts.
    const layout = makeLayout(next);
    if (layout.lights[0].has(indexOf(layout.start)) || layout.lights[1].has(indexOf(layout.start))) continue;
    const lengths = routes(layout);
    if (lengths.some(n=>!Number.isFinite(n))) continue;
    const budgets = lengths.map(n=>n+Math.max(7,Math.ceil(n*.35)));
    return { layout, budgets, pos:layout.start, turn:0, beat:0, target:null, key:false, outcome:'', culprit:'' };
  }
  throw new Error('The reference search grid must have two reachable hosts.');
}
export function hidePatrols(state,beat=state.beat) { return state.layout.frames[beat%cycle]; }

export function stepHide(state,dx,dy) {
  if (state.target===null || state.outcome || !moves.some(m=>m.dx===dx&&m.dy===dy)) return state;
  const step = transition(state.layout,...state.pos,state.beat,dx,dy);
  if (!step) return state;
  const {pos,beat} = step, turn = state.turn + 1;
  const key = state.key || same(pos,state.layout.key);
  if (step.caught) {
    const guard = hidePatrols(state,beat).find(g=>g.lit.some(p=>same(p,pos)));
    return {...state,pos,turn,beat,outcome:'caught',culprit:guard.name};
  }
  const outcome = key && same(pos,state.layout.hosts[state.target].point) ? 'complete' :
    turn>=state.budgets[state.target] ? 'expired' : '';
  return {...state,pos,turn,beat:state.beat+1,key,outcome};
}
