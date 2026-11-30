// Coordinates are shared by the flight model and the network map.
const referenceLayers = [
  [{ name: 'Shell', x: 44, y: 135 }],
  [{ name: 'Mica', x: 187, y: 74 }, { name: 'Birch', x: 187, y: 201 }],
  [{ name: 'Halo', x: 340, y: 64 }, { name: 'Echo', x: 340, y: 136 }, { name: 'Rook', x: 340, y: 211 }],
  [{ name: 'Spire', x: 493, y: 76 }, { name: 'Moth', x: 493, y: 202 }],
  [{ name: 'Haven', x: 636, y: 135 }],
];
const referenceLinks = [
  [[0, 1]], [[0, 1, 2], [1, 2]], [[0], [0, 1], [1]], [[0], [0]],
];
const referenceMesh = {
  layers:referenceLayers, links:referenceLinks,
  patrols: [0,2.5,4.5,1.2].map((phase, i) => ({kind:'listener', phase, speed:.92+i*.17})),
};
export const packetRadius = 4;
const uplinkSpeed = 86;
const gravity = 107;
const lift = -39;
const dockHeight = 25;
const maxExcursion = 53;
const relayNames = ['Mica','Birch','Halo','Echo','Rook','Spire','Moth','Thorn','Wisp','Opal','Lumen','Cove'];
const choose = (random, array) => array[Math.floor(random() * array.length)];

function shuffle(array, random) {
  for (let i = array.length-1; i > 0; i--) {
    const j = Math.floor(random() * (i+1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

function connect(source, dest, random) {
  const indices = dest.map((_, i) => i);
  if (source.length === 1) return [indices];
  const rows = source.map(() => {
    const order = shuffle([...indices], random);
    return order.slice(0, Math.min(dest.length, random() < .72 ? 2 : 1));
  });
  // Every socket can be reached from Shell and has an onward link to Haven.
  for (const index of indices) if (!rows.some(row => row.includes(index))) choose(random, rows).push(index);
  return rows.map(row => row.sort((a,b) => a-b));
}

export function generateMesh(random) {
  const hops = choose(random, [3,4,4,5]);
  const names = shuffle([...relayNames], random);
  const layers = [[{name:'Shell', x:44, y:112+Math.round(random()*46)}]];
  for (let hop = 1; hop < hops; hop++) {
    const count = random() < .5 ? 2 : 3;
    const x = Math.round(44 + hop * 592/hops + (random()-.5)*15);
    const positions = count === 2 ? [76,195] : [61,134,207];
    layers.push(positions.map(y => ({
      name:names.pop(), x, y:y+Math.round((random()-.5)*24),
    })));
  }
  layers.push([{name:'Haven', x:636, y:112+Math.round(random()*46)}]);
  const links = layers.slice(1).map((dest,i) => connect(layers[i], dest, random));
  const kinds = shuffle(['listener','skater','orbiter'], random);
  const patrols = links.map((rows, i) => {
    const from = Math.floor(random()*rows.length);
    return {kind:kinds[i%kinds.length], phase:random()*Math.PI*2, speed:.9+random()*.5,
      from, to:choose(random,rows[from])};
  });
  return {layers, links, patrols};
}

// The tutorial reference can be replayed exactly. Ordinary campaign and tester runs supply an RNG.
export function startJump(random) {
  const mesh = random ? generateMesh(random) : referenceMesh;
  return { mesh, limit:mesh.links.length*12, hop:0, relay:0, choice:mesh.links[0][0][0],
    energy:0, phase:'docked', outcome:'active', elapsed:0, time:0, started:false,
    progress:0, offset:0, velocity:0, trail:[0], reason:'' };
}
export function candidates(state) {
  return state.mesh.links[state.hop]?.[state.relay] ?? [];
}
export function selectRelay(state, index) {
  if (state.outcome === 'active' && state.phase === 'docked' && candidates(state).includes(index)) state.choice = index;
}
export function pulseJump(state) {
  if (state.outcome !== 'active') return;
  state.started = true;
  if (state.phase === 'flying') {
    state.velocity = lift;
    return;
  }
  state.energy = Math.min(100, state.energy + 28);
  if (state.energy >= 94) {
    state.phase = 'flying';
    state.energy = 0;
    state.velocity = lift * .55;
  }
}
// The renderers and collision check use exactly the same positions and radii.
export function patrolAt(mesh, gap, time) {
  const spec = mesh.patrols[gap], a = mesh.layers[gap][spec.from ?? 0], b = mesh.layers[gap+1][spec.to ?? 0];
  const mid = (a.x+b.x)/2, angle = time*spec.speed + spec.phase;
  if (spec.kind === 'skater') {
    const t = .5+.30*Math.sin(angle*1.6);
    return {kind:spec.kind, x:a.x+(b.x-a.x)*t, y:a.y+(b.y-a.y)*t, radius:8};
  }
  if (spec.kind === 'orbiter') {
    return {kind:spec.kind, x:mid+(b.x-a.x)*.22*Math.cos(angle), y:(a.y+b.y)/2+33*Math.sin(angle), radius:9};
  }
  return {kind:'listener', x:mid+Math.sin(angle*2)*8, y:136+Math.sin(angle)*88, radius:10};
}
export function packetAt(state) {
  const a = state.mesh.layers[state.hop][state.relay];
  if (state.phase !== 'flying') return a;
  const b = state.mesh.layers[state.hop + 1][state.choice];
  return { x: a.x + (b.x - a.x) * state.progress, y: a.y + (b.y - a.y) * state.progress + state.offset };
}
function fail(state, outcome, reason) {
  state.outcome = outcome;
  state.reason = reason;
}
function advance(state, dt) {
  state.time += dt;
  if (state.started) state.elapsed += dt;
  if (state.elapsed >= state.limit) return fail(state, 'expired', 'Haven closed its port before you reached it.');
  if (state.phase === 'docked') {
    state.energy = Math.max(0, state.energy - dt * 14);
    return;
  }
  const a = state.mesh.layers[state.hop][state.relay], b = state.mesh.layers[state.hop + 1][state.choice];
  state.progress = Math.min(1, state.progress + dt * uplinkSpeed / Math.hypot(b.x - a.x, b.y - a.y));
  state.offset += state.velocity * dt + gravity * dt * dt / 2;
  state.velocity += gravity * dt;
  const packet = packetAt(state), eye = patrolAt(state.mesh, state.hop, state.time);
  if (Math.hypot(packet.x - eye.x, packet.y - eye.y) <= eye.radius + packetRadius) {
    return fail(state, 'traced', 'The ' + eye.kind + ' caught your packet inside its sensor ring.');
  }
  if (Math.abs(state.offset) > maxExcursion) return fail(state, 'expired', 'Carrier lost. Keep the packet close to the highlighted wire.');
  if (state.progress < 1) return;
  if (Math.abs(state.offset) > dockHeight) return fail(state, 'expired', 'Missed the relay socket. Follow the wire back into the receiver.');
  state.hop++;
  state.relay = state.choice;
  state.trail.push(state.relay);
  state.phase = 'docked';
  state.progress = state.offset = state.velocity = 0;
  if (state.hop === state.mesh.links.length) state.outcome = 'complete';
  else state.choice = candidates(state)[0];
}
export function tickJump(state, seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return;
  // Bound travel per step so a slow display cannot tunnel through a listener.
  while (seconds > 0 && state.outcome === 'active') {
    const dt = Math.min(seconds, 1/120);
    advance(state, dt);
    seconds -= dt;
  }
}
