import { formations, formationView } from './laser-formations.js';

const width = 520, height = 260;
const tolerance = 8, captureSpeed = 5, settleTime = 1.1;
const tones = ['#ffe4a8','#b9a9ff','#8ee6e2','#ffaeae','#a8dca3','#96c6ff','#f7afe1','#d4dfa7'];
const entry = {x:22,y:140}, exit = {x:498,y:117};
const cap = (n) => Math.max(-24, Math.min(24, n));

export function startConstellation(random = Math.random, layout) {
  const formation = formations[layout ?? Math.floor(random() * formations.length)];
  const vertices = formationView(formation, random);
  const indices = vertices.map((_, i) => i);
  const spatialOrder = [...indices].sort((a, b) => vertices[a].x - vertices[b].x);
  const start = spatialOrder[0], end = spatialOrder.at(-1);
  const order = indices.map(vertex => ({ vertex, draw: random() }))
    .sort((a, b) => a.draw - b.draw).slice(0, formation.adjustable);
  const birds = order.map(({ vertex }, i) => {
    const target = vertices[vertex];
    const angle = random() * Math.PI * 2 + i;
    const separation = 22 + random() * 9;
    return {
      x: Math.min(width - 24, Math.max(24, target.x + separation * Math.cos(angle))),
      y: Math.min(height - 27, Math.max(24, target.y + separation * Math.sin(angle))),
      vx: 2.1 * (random() - .5), vy: 2.1 * (random() - .5),
      target, vertex, locked: false, hold: 0, jetX: 0, jetY: 0, plume: 0,
    };
  });
  const state = {
    formation, vertices, start, end, birds,
    fixed: new Set(indices.filter(i => !birds.some(bird => bird.vertex === i))),
    selected: 0, elapsed: 0, locks: 0, impulses: 0, outcome: null, confirmation: null,
    deadline: 24 + birds.length * 14,
  };
  updateLinks(state);
  state.startingLinks = state.liveLinks;
  return state;
}

function updateLinks(state) {
  const ready = new Set([...state.fixed, ...state.birds.filter(bird => bird.locked).map(bird => bird.vertex)]);
  const online = new Set(ready.has(state.start) ? [state.start] : []);
  const pending = [...online];
  while (pending.length) {
    const vertex = pending.pop();
    for (const [a, b] of state.formation.edges) {
      const other = a === vertex ? b : b === vertex ? a : -1;
      if (ready.has(other) && !online.has(other)) {
        online.add(other);
        pending.push(other);
      }
    }
  }
  state.online = online;
  state.liveLinks = state.formation.edges.filter(([a, b]) => online.has(a) && online.has(b)).length;
}

export function constellationScore(state) {
  const addedLinks = state.liveLinks - state.startingLinks;
  const possibleLinks = state.formation.edges.length - state.startingLinks;
  return .7 * (state.locks / state.birds.length) + .3 * (addedLinks / possibleLinks);
}

export function selectBird(state, index) {
  if (!state.outcome && state.confirmation === null && Number.isInteger(index) && index >= 0 && index < state.birds.length)
    state.selected = index;
}

export function thrust(state, dx, dy) {
  const bird = state.birds[state.selected];
  if (state.outcome || bird.locked || Math.abs(dx) + Math.abs(dy) !== 1) return false;
  bird.vx = cap(bird.vx + dx * 4.25);
  bird.vy = cap(bird.vy + dy * 4.25);
  bird.jetX = dx;
  bird.jetY = dy;
  bird.plume = 0.22;
  state.impulses++;
  return true;
}

function distance(bird) {
  return Math.hypot(bird.x - bird.target.x, bird.y - bird.target.y);
}

function coast(state, dt) {
  // Velocity is relative to the chain's reference orbit. A small automatic trim damps it.
  const damping = Math.exp(-0.135 * dt);
  for (const bird of state.birds) {
    if (bird.locked) continue;
    bird.x += (bird.vx * (1 - damping)) / 0.135;
    bird.y += (bird.vy * (1 - damping)) / 0.135;
    bird.vx *= damping;
    bird.vy *= damping;
    if (bird.x < 22 || bird.x > width - 22) {
      bird.vx *= -0.65;
      bird.x = Math.max(22, Math.min(width - 22, bird.x));
    }
    if (bird.y < 25 || bird.y > height - 24) {
      bird.vy *= -0.65;
      bird.y = Math.max(25, Math.min(height - 24, bird.y));
    }
    bird.plume = Math.max(0, bird.plume - dt);
    if (distance(bird) <= tolerance && Math.hypot(bird.vx, bird.vy) <= captureSpeed) bird.hold += dt;
    else bird.hold = 0;
    if (bird.hold >= settleTime) {
      Object.assign(bird, { x: bird.target.x, y: bird.target.y, vx: 0, vy: 0, locked: true });
      state.locks++;
      updateLinks(state);
    }
  }
  state.elapsed += dt;
  if (state.locks === state.birds.length) state.confirmation = 0;
  else if (state.elapsed >= state.deadline - 1e-7) state.outcome = state.locks ? 'partial' : 'failed';
}

export function stepConstellation(state, seconds) {
  let left = seconds;
  while (left > 1e-8 && !state.outcome) {
    if (state.confirmation !== null) {
      state.confirmation = Math.min(1, state.confirmation + left);
      if (state.confirmation >= 1 - 1e-8) state.outcome = 'complete';
      return;
    }
    const dt = Math.min(left, 1 / 30, state.deadline - state.elapsed);
    coast(state, dt);
    left -= dt;
  }
}

function segment(ctx, a, b, color, size = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = size;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

function ring(ctx, x, y, r, color, line = 1, start = 0, end = Math.PI * 2) {
  ctx.strokeStyle = color;
  ctx.lineWidth = line;
  ctx.beginPath();
  ctx.arc(x, y, r, start, end);
  ctx.stroke();
}

function satellite(ctx, bird, idx, selected, t) {
  ctx.save();
  ctx.translate(bird.x, bird.y);
  if (selected) {
    ring(ctx, 0, 0, 19, tones[idx], 1.5, 0.34, 1.6);
    ring(ctx, 0, 0, 19, tones[idx], 1.5, 2.3, 3.6);
    ring(ctx, 0, 0, 19, tones[idx], 1.5, 4.4, 5.7);
    if (!bird.locked && Math.abs(bird.vx) + Math.abs(bird.vy) > 1) {
      ctx.setLineDash([2, 4]);
      segment(ctx, { x: 0, y: 0 }, { x: bird.vx * 2.6, y: bird.vy * 2.6 }, '#eaf4ff');
      ctx.setLineDash([]);
    }
  }
  if (bird.plume > 0) {
    const length = 7 + (14 * bird.plume) / 0.22;
    segment(
      ctx,
      { x: -bird.jetX * 5, y: -bird.jetY * 5 },
      { x: -bird.jetX * length, y: -bird.jetY * length },
      '#8bf0d9',
      3,
    );
  }
  ctx.rotate(-0.25 + 0.12 * Math.sin(0.45 * t + idx));
  ctx.fillStyle = '#9ebacb';
  ctx.fillRect(-13, -1, 26, 2);
  for (const x of [-16, 6]) {
    ctx.fillStyle = '#263e69';
    ctx.fillRect(x, -5, 10, 10);
    ctx.strokeStyle = '#7ba4c1';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, -5, 10, 10);
    ctx.fillStyle = '#607fad';
    ctx.fillRect(x + 3, -5, 1, 10);
    ctx.fillRect(x + 6, -5, 1, 10);
    ctx.fillRect(x, 0, 10, 1);
  }
  ctx.fillStyle = '#c9ac7b';
  ctx.fillRect(-4, -6, 8, 12);
  ctx.fillStyle = bird.locked ? '#a8f9ce' : '#f6e6be';
  ctx.fillRect(-3, -5, 5, 5);
  ctx.fillStyle = '#edf3f6';
  ctx.beginPath();
  ctx.arc(0, -5, 4.1, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function terminal(ctx, p, receiving) {
  ctx.save();
  ctx.translate(p.x, p.y);
  if (receiving) ctx.scale(-1, 1);
  ctx.fillStyle = '#8195ab';
  ctx.fillRect(-6, -7, 7, 16);
  ctx.fillStyle = '#c8e1d9';
  ctx.beginPath();
  ctx.arc(1, 0, 7, -Math.PI / 2, Math.PI / 2);
  ctx.fill();
  segment(ctx, { x: 1, y: 0 }, { x: 11, y: 0 }, '#ffdfa1', 2);
  ctx.restore();
}

export function drawConstellation(ctx, state) {
  const t = state.elapsed + (state.confirmation ?? 0);
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#0b1024');
  sky.addColorStop(0.72, '#172438');
  sky.addColorStop(1, '#244151');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < 86; i++) {
    const x = (i * 179.7 + 31 - t * 0.18) % width,
      y = (i * i * 13.1 + 9) % height;
    ctx.fillStyle = i % 6 ? '#60748c' : '#c3d1da';
    ctx.fillRect(x, y, i % 6 ? 1 : 2, 1);
  }
  // The lit planetary limb is a foreground silhouette below the operating corridor.
  ctx.fillStyle = '#152b3a';
  ctx.beginPath();
  ctx.ellipse(150, 333, 340, 103, -0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#62999f';
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let i = 0; i < 19; i++) {
    const x = 68 + i * 13.5,
      y = 244 + Math.sin(i * 0.41) * 6 + ((i * 7) % 9);
    ctx.fillStyle = '#789f9d';
    ctx.fillRect(x, y, 2.3, 1.1);
  }
  const selected = state.birds[state.selected].vertex;
  const links = [[entry,state.vertices[state.start],state.online.has(state.start)],
    [state.vertices[state.end],exit,state.online.has(state.end)]];
  for (const [a,b] of state.formation.edges) {
    const p=state.vertices[a], q=state.vertices[b], live=state.online.has(a)&&state.online.has(b);
    links.push([p,q,live,a===selected || b===selected]);
  }
  for(const [p,q,live,near] of links) {
    ctx.setLineDash(live?[]:[3,5]);
    const deep = (p.depth??0)+(q.depth??0)<0;
    if (state.confirmation !== null) {
      const fade = 1 - state.confirmation;
      segment(ctx,p,q,'rgba(100,255,209,' + (.17 + .2 * fade) + ')', 4 + 8 * fade);
    }
    segment(ctx,p,q,live?'#8bf5d2':near?'#e4cc94':deep?'#455971':'#7291a8',live?1.8:near?1.5:1);
    if(live) {
      const pulse=(t*.6+.043*p.x)%1;
      ctx.fillStyle='#d9fff4';ctx.fillRect(p.x+(q.x-p.x)*pulse-1,p.y+(q.y-p.y)*pulse-1,3,3);
    }
  }
  ctx.setLineDash([]);
  terminal(ctx,entry,false);terminal(ctx,exit,true);
  for(const vertex of state.fixed) {
    const p=state.vertices[vertex];
    ring(ctx,p.x,p.y,5,state.online.has(vertex)?'#85eed2':'#9baabb',1.5);
    ctx.fillStyle='#b8c6d7';ctx.fillRect(p.x-2,p.y-2,4,4);
  }
  ctx.textAlign='left';
  ctx.font='bold 12px monospace';ctx.fillStyle='#c6dcee';
  ctx.fillText(state.formation.name.toUpperCase(),12,17);
  ctx.font='10px monospace';ctx.fillStyle='#93b6ba';
  ctx.fillText('UPLINK',7,entry.y+20);ctx.fillText('RX',exit.x-6,exit.y+20);
  for (const [i,b] of state.birds.entries()) {
    const p = b.target;
    if (!b.locked) {
      ctx.setLineDash([3, 3]);
      segment(ctx, b, p, tones[i] + '99');
      ctx.setLineDash([]);
      ring(ctx, p.x, p.y, tolerance, tones[i], 1.4);
      segment(ctx, { x: p.x - 4, y: p.y }, { x: p.x + 4, y: p.y }, tones[i]);
      segment(ctx, { x: p.x, y: p.y - 4 }, { x: p.x, y: p.y + 4 }, tones[i]);
      if (b.hold > 0)
        ring(
          ctx,
          p.x,
          p.y,
          12,
          '#b9ffdc',
          2,
          -Math.PI / 2,
          (Math.PI * 2 * b.hold) / settleTime - Math.PI / 2,
        );
    }
    satellite(ctx, b, i, state.selected === i, t);
    ctx.fillStyle = b.locked ? '#a8e8c8' : tones[i];
    ctx.font = 'bold 13px monospace';
    ctx.fillText(String(i+1), b.x-4,b.y-16);
    if(!b.locked) {ctx.font='10px monospace';ctx.fillText(String(i+1),p.x+10,p.y+3);}
  }
}

export default function mount(api) {
  const state = startConstellation(api.random, api.seed % formations.length);
  api.scoreFrom(() => constellationScore(state));
  const { canvas, ctx } = api.canvas(width, height);
  const es = (api.language ?? document.documentElement.dataset.menuLanguage) === 'es';
  const say = (en, spanish) => (es ? spanish : en);
  let started = false;
  canvas.setAttribute(
    'aria-label',
    say(
      state.formation.name + ' laser formation with numbered spacecraft and an uplink on the left',
      state.formation.spanish + ' con satélites numerados y enlace de entrada a la izquierda',
    ),
  );
  const burn = (dx, dy) => {
    if (thrust(state, dx, dy)) {
      started = true;
      api.sfx?.('trim');
      draw();
    }
  };
  const select = (i) => {
    if (state.confirmation !== null || state.outcome) return;
    selectBird(state, i);
    api.sfx?.('select');
    draw();
  };
  function nextCraft() {
    for(let step=1;step<=state.birds.length;step++){
      const i=(state.selected+step)%state.birds.length;
      if(!state.birds[i].locked){ select(i);return; }
    }
  }
  api.action(say('Switch','Cambiar')+' ({KeyQ})', nextCraft);
  const thrusters = [
    ['↑ W', say('Up impulse (W)', 'Impulso arriba (W)'), 0, -1],
    ['← A', say('Left impulse (A)', 'Impulso a la izquierda (A)'), -1, 0],
    ['↓ S', say('Down impulse (S)', 'Impulso abajo (S)'), 0, 1],
    ['→ D', say('Right impulse (D)', 'Impulso a la derecha (D)'), 1, 0],
  ];
  for (const [label, description, dx, dy] of thrusters) {
    const literal=label.at(-1), slot='Key'+literal;
    const action=api.action(label.slice(0,-1)+'{'+slot+'}', () => burn(dx, dy));
    const annotate=()=>action.setAttribute('aria-label',description.replace('('+literal+')','('+(api.keyLabel?.(slot) ?? literal)+')'));
    annotate();api.onBindingsChange?.(annotate);
  }
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) * width) / rect.width,
      y = ((e.clientY - rect.top) * height) / rect.height;
    let nearest = state.selected,
      best = 28;
    for (const [i, b] of state.birds.entries()) {
      const d = Math.hypot(b.x - x, b.y - y);
      if (d < best) {
        nearest = i;
        best = d;
      }
    }
    if (best < 28) {
      select(nearest);
      api.stage.focus();
    }
  });
  api.onKey((e) => {
    const key = e.key.toLowerCase();
    const delta = {
      w: [0, -1],
      arrowup: [0, -1],
      s: [0, 1],
      arrowdown: [0, 1],
      a: [-1, 0],
      arrowleft: [-1, 0],
      d: [1, 0],
      arrowright: [1, 0],
    }[key];
    if (delta || key==='q' || /^[1-8]$/.test(key)) {
      e.preventDefault();
      if (e.repeat) return;
      if (delta) burn(...delta);
      else if(key==='q') nextCraft();
      else select(Number(key)-1);
    }
  });
  function draw() {
    if (ctx) drawConstellation(ctx, state);
    if (state.confirmation !== null) {
      api.setHud(say('Formation locked · both terminals online', 'Formación alineada · ambos terminales en línea'));
      return;
    }
    const bird = state.birds[state.selected];
    const drift = Math.hypot(bird.vx, bird.vy).toFixed(1);
    const offsetX=Math.round(bird.target.x-bird.x), offsetY=Math.round(bird.target.y-bird.y);
    const relay = String(state.selected + 1);
    const status = bird.locked ? (state.online.has(bird.vertex) ? say('Optical lock','En línea') : say('Waiting for uplink','Espera conexión'))
      : (Math.hypot(bird.vx,bird.vy)>captureSpeed ? say('Brake','Frena') : say('Drift','Deriva'));
    api.setHud(say(state.formation.name,state.formation.spanish)+' · '+Math.ceil(state.deadline-state.elapsed)+'s · '+
      say('Aligned ','Alineados ')+state.locks+'/'+state.birds.length+' · '+say('Links ','Enlaces ')+state.liveLinks+'/'+state.formation.edges.length+
      ' · #'+relay+' '+(offsetX<0?'←':'→')+Math.abs(offsetX)+' '+(offsetY<0?'↑':'↓')+Math.abs(offsetY)+' · '+status+' '+(bird.locked?'':drift));
  }
  const moveKeys='{KeyW}/{KeyA}/{KeyS}/{KeyD}';
  api.setStatus(say(state.formation.description,state.formation.noteEs)+' '+say(
    'Start at the left uplink. Tap '+moveKeys+' to thrust or brake. Settle below 5 in a matching ring. Tap a craft or use {KeyQ} to switch.',
    'Empieza en el enlace izquierdo. Presiona '+moveKeys+' para empujar o frenar. Entra en el anillo a menos de 5. Toca un satélite o presiona {KeyQ} para cambiar.'));
  draw();
  api.frame((dt) => {
    if (!started) return;
    const previous = state.locks;
    stepConstellation(state, dt);
    draw();
    if (state.locks > previous) api.sfx?.('lock');
    if (state.outcome)
      api.finish(
        state.outcome,
        state.outcome === 'complete'
          ? say(
              'Both terminals report a continuous optical link.',
              'Ambos terminales confirman el enlace óptico completo.',
            )
          : say(
              `Window closed with ${state.locks} of ${state.birds.length} relays aligned.`,
              `Ventana cerrada con ${state.locks} de ${state.birds.length} repetidores alineados.`,
            ),
      );
  });
}
