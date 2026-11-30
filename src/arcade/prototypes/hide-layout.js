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
function ray(layout, origin, dir, range) {
  const lit = [origin];
  for (let step = 1; step <= range; step++) {
    const p = [origin[0] + step * dir[0], origin[1] + step * dir[1]];
    if (!open(layout, ...p)) break;
    lit.push(p);
  }
  return lit;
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
  if (guard.id === 'cross') {
    // The crossing flashes two perpendicular arms, then has one dark beat to cycle.
    lit = t % 4 === 3 ? [pos] : [...ray(layout,pos,heading,2), ...ray(layout,pos,[-heading[1],heading[0]],2).slice(1)];
  } else lit = ray(layout,pos,heading,guard.range);
  return {...guard,pos,heading,lit};
}

function makeLayout(random) {
  const pick = n => Math.floor(random() * n);
  const streets = Array.from({length:rows}, () => Array(columns).fill('.'));
  const district = pick(districts.length);
  for (const edge of [4,9]) {
    const doors = [1+pick(2), 4+pick(3)];
    for (let y=0;y<rows;y++) if (!doors.includes(y)) streets[y][edge] = '#';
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
  function post(id,x,y,range) {
    sentries.push({id, name:id==='cross'?'Cross scanner':'Iris turret',pos:[x,y],range,offset:pick(cycle)});
  }
  skimmer(1,2+pick(4),1,0,'skimmer');
  post('iris',2, pick(2) ? 1 : 6, 3);
  skimmer(5+pick(3),2,0,1,'rail');
  post('cross',8,2+pick(3),2);
  skimmer(10,1+pick(6),1,0,'rail');
  post('iris',12,pick(2) ? 2 : 5,4);
  const protectedCells = [start,key,...hosts.map(h=>h.point), ...sentries.flatMap(g=>g.path || [g.pos])];
  for (const first of [0,5,10]) for (let block=0;block<4;block++) {
    const x=first+pick(4), y=pick(rows);
    for (const xx of [x,Math.min(first+3,x+1)]) {
      if (!protectedCells.some(p=>same(p,[xx,y]))) streets[y][xx]='#';
    }
  }
  const layout = {streets:streets.map(r=>r.join('')),hosts,key,start,district:districts[district]};
  layout.frames = Array.from({length:cycle},(_,t)=>sentries.map(g=>patrolFrame(layout,g,t)));
  layout.lights = layout.frames.map(frame=>new Set(frame.flatMap(g=>g.lit.map(indexOf))));
  return layout;
}

// Check both extractions in space and time. A relay can only be entered after
// taking the access key, and the runner must survive the current AND next scan.
function routes(layout) {
  const lengths = [Infinity, Infinity], queue = [[...layout.start,0,false]], seen = new Set();
  for (let head=0;head<queue.length;head++) {
    const [x,y,t,unlocked] = queue[head], nextBeat=(t+1)%cycle;
    for (const {dx,dy} of moves) {
      const nx=x+dx, ny=y+dy, tile=ny*columns+nx;
      if (!open(layout,nx,ny) || layout.lights[t%cycle].has(tile) || layout.lights[nextBeat].has(tile)) continue;
      const key = unlocked || same(layout.key,[nx,ny]);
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
  const pos=[state.pos[0]+dx,state.pos[1]+dy];
  if (!open(state.layout,...pos)) return state;
  const turn=state.turn+1, key=state.key || same(pos,state.layout.key);
  for (const beat of [state.beat,state.beat+1]) {
    const caught=hidePatrols(state,beat).find(guard=>guard.lit.some(cell=>same(pos,cell)));
    if (caught) return {...state,pos,turn,beat,outcome:'caught',culprit:caught.name};
  }
  const outcome = key && same(pos,state.layout.hosts[state.target].point) ? 'complete' :
    turn>=state.budgets[state.target] ? 'expired' : '';
  return {...state,pos,turn,beat:state.beat+1,key,outcome};
}
