const width = 520,
  height = 260,
  deadline = 90;
const tolerance = 8,
  captureSpeed = 5,
  settleTime = 1.35;
const names = ['A', 'B', 'C'];
const tones = ['#ffe4a8', '#b9a9ff', '#8ee6e2'];
const slots = [
  { x: 133, y: 108 },
  { x: 259, y: 166 },
  { x: 386, y: 91 },
];
const entry = { x: 26, y: 170 },
  exit = { x: 492, y: 137 };
const cap = (n) => Math.max(-24, Math.min(24, n));

export function startConstellation(random = Math.random) {
  const birds = slots.map((target, i) => {
    const angle = random() * Math.PI * 2 + i;
    const separation = 21 + 10 * random();
    return {
      x: target.x + separation * Math.cos(angle),
      y: target.y + separation * Math.sin(angle),
      vx: 2.6 * (random() - 0.5),
      vy: 2.6 * (random() - 0.5),
      target,
      locked: false,
      hold: 0,
      jetX: 0,
      jetY: 0,
      plume: 0,
    };
  });
  return { birds, selected: 0, elapsed: 0, locks: 0, impulses: 0, outcome: null };
}

export function selectBird(state, index) {
  if (!state.outcome && Number.isInteger(index) && index >= 0 && index < state.birds.length)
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
    if (bird.y < 25 || bird.y > height - 38) {
      bird.vy *= -0.65;
      bird.y = Math.max(25, Math.min(height - 38, bird.y));
    }
    bird.plume = Math.max(0, bird.plume - dt);
    if (distance(bird) <= tolerance && Math.hypot(bird.vx, bird.vy) <= captureSpeed) bird.hold += dt;
    else bird.hold = 0;
    if (bird.hold >= settleTime) {
      Object.assign(bird, { x: bird.target.x, y: bird.target.y, vx: 0, vy: 0, locked: true });
      state.locks++;
    }
  }
  state.elapsed += dt;
  if (state.locks === 3) state.outcome = 'complete';
  else if (state.elapsed >= deadline - 1e-7) state.outcome = state.locks ? 'partial' : 'failed';
}

export function stepConstellation(state, seconds) {
  let left = Math.max(0, Math.min(seconds, deadline - state.elapsed));
  while (left > 1e-8 && !state.outcome) {
    const dt = Math.min(left, 1 / 30);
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
  const t = state.elapsed;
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
  const route = [entry, ...slots, exit];
  ctx.setLineDash([3, 6]);
  for (let i = 1; i < route.length; i++) segment(ctx, route[i - 1], route[i], '#627585');
  ctx.setLineDash([]);
  route.forEach((p, index) => {
    if (index === 0) return;
    const lastOK = index === 1 || state.birds[index - 2].locked;
    const nextOK = index === 4 || state.birds[index - 1].locked;
    if (lastOK && nextOK) {
      segment(ctx, route[index - 1], p, '#86dcc6', 2);
      const weight = (t * 0.75 + index * 0.36) % 1;
      const other = route[index - 1];
      ctx.fillStyle = '#e0fff3';
      ctx.beginPath();
      ctx.arc(other.x + (p.x - other.x) * weight, other.y + (p.y - other.y) * weight, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  terminal(ctx, entry, false);
  terminal(ctx, exit, true);
  for (let i = 0; i < 3; i++) {
    const b = state.birds[i],
      p = b.target;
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
    ctx.fillText(names[i], b.x - 4, b.y - 22);
  }
}

export default function mount(api) {
  const state = startConstellation(api.random);
  api.scoreFrom(() => state.locks / 3);
  const { canvas, ctx } = api.canvas(width, height);
  const es = (api.language ?? document.documentElement.dataset.menuLanguage) === 'es';
  const say = (en, spanish) => (es ? spanish : en);
  let started = false;
  canvas.setAttribute(
    'aria-label',
    say(
      'Three drifting satellites with matching laser alignment rings',
      'Tres satélites a la deriva con sus anillos de alineación láser',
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
    selectBird(state, i);
    api.sfx?.('select');
    draw();
  };
  api.action(say('Switch (Q)', 'Cambiar (Q)'), () => select((state.selected + 1) % 3));
  const thrusters = [
    ['↑ W', say('Up impulse (W)', 'Impulso arriba (W)'), 0, -1],
    ['← A', say('Left impulse (A)', 'Impulso a la izquierda (A)'), -1, 0],
    ['↓ S', say('Down impulse (S)', 'Impulso abajo (S)'), 0, 1],
    ['→ D', say('Right impulse (D)', 'Impulso a la derecha (D)'), 1, 0],
  ];
  for (const [label, description, dx, dy] of thrusters) {
    api.action(label, () => burn(dx, dy)).setAttribute('aria-label', description);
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
    if (delta || ['q', '1', '2', '3'].includes(key)) {
      e.preventDefault();
      if (e.repeat) return;
      if (delta) burn(...delta);
      else select(key === 'q' ? (state.selected + 1) % 3 : Number(key) - 1);
    }
  });
  function draw() {
    if (ctx) drawConstellation(ctx, state);
    const bird = state.birds[state.selected];
    const drift = Math.hypot(bird.vx, bird.vy).toFixed(1);
    api.setHud(
      say(
        `${Math.ceil(deadline - state.elapsed)}s · Linked ${state.locks}/3 · ${names[state.selected]}: offset ${Math.round(distance(bird))}, drift ${drift}`,
        `${Math.ceil(deadline - state.elapsed)}s · Enlaces ${state.locks}/3 · ${names[state.selected]}: desvío ${Math.round(distance(bird))}, deriva ${drift}`,
      ),
    );
  }
  api.setStatus(
    say(
      'Tap WASD for small impulses. Coast into each matching ring; tap the opposite key to brake below 5. Switch craft with Q, 1–3 or a tap.',
      'Pulsa WASD para dar pequeños impulsos. Entra en el anillo del mismo color y frena por debajo de 5 con la tecla opuesta. Cambia con Q, 1–3 o un toque.',
    ),
  );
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
              `Window closed with ${state.locks} of 3 relays aligned.`,
              `Ventana cerrada con ${state.locks} de 3 repetidores alineados.`,
            ),
      );
  });
}
