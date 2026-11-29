// All movement is expressed in rooftop coordinates. The camera follows the chase.
const width = 336, height = 156, roof = 121, station = 1555;
const runSpeed = 60;
const colors = {
  paper: '#ffedd0', brass: '#ffc875', rival: '#ff789c', mint: '#80f3d9',
  coat: '#306f78', shadow: '#142232', ink: '#101727',
};
const gaps = [[450, 477], [880, 909], [1360, 1390]];
const lines = {
  en: {
    jump: 'Jump', slide: 'Slide', fire: 'Fire', cases: 'Files', cover: 'Cover',
    help: 'Run is automatic. Space jumps gaps. S slides under high bolts. K fires. Tag a flashing case and run through it.',
    complete: 'Three dossiers delivered to the last train.', partial: ' dossiers recovered.',
    failed: 'The dossiers slipped away.', stage: 'Night pursuit across three rooftops. Gold briefcases carry the files.',
  },
  es: {
    jump: 'Saltar', slide: 'Deslizar', fire: 'Disparar', cases: 'Dosieres', cover: 'Cobertura',
    help: 'Corres automáticamente. Espacio salta huecos. S esquiva disparos altos. K dispara. Acierta al maletín cuando brille y recógelo.',
    complete: 'Entregaste los tres dosieres en el último tren.', partial: ' dosieres recuperados.',
    failed: 'Los dosieres se perdieron.', stage: 'Persecución nocturna por tres azoteas. Los dosieres van en los maletines dorados.',
  },
};

export function startPursuit(random = () => .5) {
  return {
    phase: 'chase', x: 0, y: roof, vy: 0, slide: 0, time: 0, cover: 4, grace: 0,
    reload: 0, files: 0, shots: [], glints: [], alerts: [], nextGap: 0,
    couriers: [245, 722, 1200].map(x => x + Math.round((random()-.5)*70)).map((x, index) => ({
      x, origin: x, index, phase: 'waiting', clock: 0, volley: 0, glint: 0,
    })),
  };
}

export function leap(game) {
  if (game.phase !== 'chase' || game.y < roof - .01 || game.vy < 0) return;
  game.slide = 0;
  game.vy = -168;
  game.alerts.push('jump');
}

export function slide(game) {
  if (game.phase === 'chase' && game.y >= roof - .01 && game.vy >= 0) game.slide = .55;
}

export function firePulse(game) {
  if (game.phase !== 'chase' || game.reload > 0) return;
  game.reload = .34;
  game.shots.push({ x: game.x + 10, y: game.y - (game.slide ? 6 : 14), vx: 290, rival: false });
  game.alerts.push('pulse');
}

function flash(game, x, y, color) {
  game.glints.push({ x, y, color, until: game.time + .32 });
}

function loseCover(game) {
  if (game.grace > 0 || game.phase !== 'chase') return;
  game.grace = 1.2;
  game.cover--;
  game.alerts.push('damage');
  flash(game, game.x, game.y - 13, colors.rival);
  if (!game.cover) game.phase = game.files ? 'partial' : 'failed';
}

function courierStep(game, courier, dt) {
  if (courier.phase === 'waiting' && courier.x - game.x < 185) courier.phase = 'running';
  if (courier.phase === 'running') {
    courier.x += (17 + 3 * courier.index) * dt;
    courier.clock += dt;
    courier.glint = Math.max(0, courier.glint - dt);
    if (courier.clock >= 1.42) {
      courier.clock -= 1.42;
      const low = (courier.volley++ + courier.index) % 2;
      game.shots.push({ x: courier.x - 12, y: roof - (low ? 6 : 18), vx: -104, rival: true });
      courier.glint = 1.02;
    }
    if (courier.x < game.x - 8) courier.phase = 'escaped';
  }
  if (courier.phase === 'dropped' && Math.abs(courier.x - game.x) < 12 && game.y > roof - 17) {
    courier.phase = 'collected';
    game.files++;
    game.alerts.push('pickup');
    flash(game, courier.x, roof - 7, colors.brass);
  }
}

function shotsStep(game, dt) {
  const live = [];
  for (const shot of game.shots) {
    const previous = shot.x;
    shot.x += shot.vx * dt;
    if (shot.rival) {
      if (shot.x <= game.x + 5 && previous >= game.x - 5 &&
          shot.y > game.y - (game.slide > 0 ? 11 : 25) && shot.y <= game.y) {
        loseCover(game);
        continue;
      }
    } else {
      const struck = game.couriers.find(c => c.phase === 'running' && c.x + 6 >= previous &&
        c.x - 6 <= shot.x && shot.y >= roof - 25 && shot.y <= roof - 3);
      if (struck) {
        if (struck.glint > 0) {
          struck.phase = 'dropped';
          flash(game, struck.x, roof - 13, colors.brass);
        } else flash(game, struck.x, shot.y, colors.shadow);
        continue;
      }
    }
    if (shot.x > game.x - 70 && shot.x < game.x + width) live.push(shot);
  }
  game.shots = live;
}

export function stepPursuit(game, dt, { firing = false, sliding = false } = {}) {
  if (game.phase !== 'chase') return;
  game.time += dt;
  game.x += runSpeed * dt;
  game.grace = Math.max(0, game.grace - dt);
  game.reload = Math.max(0, game.reload - dt);
  game.slide = Math.max(0, game.slide - dt);
  game.vy += 405 * dt;
  game.y += game.vy * dt;
  if (game.y >= roof) { game.y = roof; game.vy = 0; }
  if (sliding) slide(game);
  if (firing) firePulse(game);
  for (const courier of game.couriers) courierStep(game, courier, dt);
  shotsStep(game, dt);
  const gap = gaps[game.nextGap];
  if (gap && game.x >= gap[0]) {
    if (game.x < gap[1] && game.y >= roof - 1) {
      loseCover(game);
      game.x = gap[1] + 1;
      game.y = roof;
      game.vy = 0;
    }
    if (game.x >= gap[1]) game.nextGap++;
  }
  game.glints = game.glints.filter(fx => fx.until > game.time);
  if (game.phase === 'chase' && game.x >= station) {
    game.phase = game.files === 3 ? 'complete' : game.files ? 'partial' : 'failed';
  }
}

const districts = ['RIALTO', 'ARCADIA', 'GARE 03'];
const night = [
  ['#17233e', '#71516c', '#403954', '#243149'],
  ['#1c284e', '#97657a', '#50445c', '#2a344e'],
  ['#202740', '#897366', '#504958', '#283644'],
];

function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function skyline(ctx, grip, horizon, step, palette, layer) {
  const first = Math.floor(grip / step);
  for (let i = first; i <= first + Math.ceil(width / step) + 1; i++) {
    const seed = Math.abs(Math.imul(i + 46, layer === 1 ? 773 : 857) % 77);
    const x = i * step - grip, top = 26 + seed % 46 + layer * 10;
    rect(ctx, x, top, step - 2, horizon - top, palette);
    if (i % 3 === 0) {
      rect(ctx, x + 6, top - 4, step - 14, 4, palette);
      rect(ctx, x + 8, top - 11, 1, 8, palette);
    }
    if (layer === 2) {
      for (let wy = top + 6; wy < horizon - 2; wy += 8)
        for (let wx = 4; wx < step - 4; wx += 7)
          if ((wx + wy + seed) % 5 > 1) rect(ctx, x + wx, wy, 2, 3, (seed + wx) % 3 ? '#756577' : '#bd9684');
    }
  }
}

function drawAgent(ctx, x, y, t, rival, crouched, jumping, firing) {
  ctx.save(); ctx.translate(Math.round(x), Math.round(y));
  const stride = Math.sin(t * 16);
  const body = rival ? '#84516b' : colors.coat;
  const trim = rival ? colors.rival : colors.mint;
  const bob = crouched ? 10 : jumping ? 0 : Math.round(Math.abs(stride) * 2);
  for (const side of [-1, 1]) {
    const swing = crouched ? side * 5 : jumping ? side * 4 : Math.round(side * stride * 5);
    rect(ctx, side * 2 - 1, -9 + Math.min(bob, 2), 4, 6, colors.ink);
    rect(ctx, -1 + swing, -4 - Math.max(0, swing / 2), 3, 4, colors.shadow);
    rect(ctx, -1 + swing, -1 - Math.max(0, swing / 2), 5, 2, '#94a8b0');
  }
  ctx.translate(crouched ? 3 : 0, bob);
  ctx.fillStyle = colors.ink; ctx.beginPath(); ctx.moveTo(-5, -18); ctx.lineTo(4, -18);
  ctx.lineTo(5, -8); ctx.lineTo(-10, -6); ctx.closePath(); ctx.fill();
  rect(ctx, -4, -17, 8, 8, body); rect(ctx, 1, -17, 2, 5, trim);
  rect(ctx, -3, -22, 7, 5, '#e3c0a4'); rect(ctx, 2, -21, 3, 1, colors.ink);
  rect(ctx, -4, -26, 8, 5, colors.ink); rect(ctx, -7, -23, 14, 2, body);
  const face = rival ? -1 : 1;
  rect(ctx, face < 0 ? -10 : 3, -15, 8, 2, colors.paper);
  rect(ctx, face < 0 ? -12 : 7, -16, 6, 2, trim);
  if (firing) rect(ctx, face < 0 ? -16 : 14, -17, 3, 4, '#ffde84');
  if (rival) {
    rect(ctx, 4, -7, 9, 5, '#cf9956');
    rect(ctx, 6, -9, 4, 2, colors.paper);
  }
  ctx.restore();
}

function draw(ctx, game) {
  const cam = game.x - 57;
  const district = Math.min(2, Math.floor((game.x + 30) / 525));
  const palette = night[district];
  const sky = ctx.createLinearGradient(0, 0, 0, roof);
  sky.addColorStop(0, palette[0]); sky.addColorStop(1, palette[1]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#efd0ad'; ctx.beginPath(); ctx.arc(253 - cam * .009, 27, 10, 0, 2 * Math.PI); ctx.fill();
  skyline(ctx, cam * .16, 102, 26, palette[2], 1);
  skyline(ctx, cam * .41, roof, 37, palette[3], 2);
  // Occasional passing train, seen between the foreground viaduct and the skyline.
  rect(ctx, 0, 104, width, 2, colors.shadow);
  const train = Math.floor(game.time * 47) % 500 - 100;
  for (let car = 0; car < 3; car++) {
    const x = train - car * 33;
    rect(ctx, x, 95, 30, 8, '#58616d');
    for (let w = 3; w < 27; w += 6) rect(ctx, x + w, 97, 3, 2, '#f2c09d');
  }
  ctx.save(); ctx.translate(-Math.round(cam), 0);
  for (let b = Math.floor(cam / 138); b < Math.ceil((cam + width) / 138); b++) {
    const x = b * 138 + 27;
    rect(ctx, x, 88, 2, 33, '#313141'); rect(ctx, x, 87, 12, 2, '#586071');
    rect(ctx, x + 7, 89, 6, 2, colors.brass);
    if (b % 3 === 1) {
      rect(ctx, x + 32, 86, 3, 35, '#6a5965');
      rect(ctx, x + 15, 84, 43, 12, '#2d3245');
      ctx.fillStyle = '#f5cba2'; ctx.font = 'bold 8px monospace';
      ctx.fillText(districts[district], x + 18, 93);
    }
  }
  // Draw individual roof spans so the city and train remain visible through their gaps.
  let left = -150;
  for (const [right, next] of [...gaps, [station + width, 0]]) {
    if (right >= cam && left <= cam + width) {
      rect(ctx, left, roof, right - left, height - roof, '#202537');
      rect(ctx, left, roof, right - left, 2, '#b2afaf');
      rect(ctx, left, roof + 3, right - left, 3, '#59616d');
      for (let x = Math.max(left + 9, Math.floor(cam / 26) * 26 + 9); x < Math.min(right - 6, cam + width); x += 26) {
        rect(ctx, x, roof + 11, 3, 14, '#343848');
        rect(ctx, x, roof + 12, 3, 2, '#575766');
      }
      if (right < station) {
        for (let x = right - 21; x < right; x += 6) rect(ctx, x, roof, 3, 2, colors.brass);
      }
    }
    left = next;
  }
  const stationX = station - 18;
  rect(ctx, stationX, roof - 35, 42, 35, '#4a565c'); rect(ctx, stationX + 6, roof - 26, 15, 26, colors.shadow);
  rect(ctx, stationX + 5, roof - 31, 17, 3, colors.mint);
  for (const courier of game.couriers) {
    if (courier.phase === 'running') {
      drawAgent(ctx, courier.x, roof, game.time + courier.index, true, false, false, courier.glint > .88);
      if (courier.glint > 0) {
        ctx.strokeStyle = colors.brass;
        ctx.strokeRect(Math.round(courier.x + 3), roof - 10, 11, 9);
        rect(ctx, courier.x + 9, roof - 33, 2, 4, colors.brass);
        rect(ctx, courier.x + 9, roof - 28, 2, 1, colors.brass);
      }
    } else if (courier.phase === 'dropped') {
      const y = roof - 9 + Math.round(Math.sin(game.time * 8) * 2);
      rect(ctx, courier.x - 6, y, 12, 7, colors.brass); rect(ctx, courier.x - 3, y - 2, 6, 2, colors.paper);
      rect(ctx, courier.x - 1, y + 2, 2, 2, colors.ink);
    }
  }
  if (game.grace <= 0 || Math.floor(game.time * 12) % 2 === 0)
    drawAgent(ctx, game.x, game.y, game.time, false, game.slide > 0, game.y < roof - 2, game.reload > .26);
  for (const s of game.shots) {
    rect(ctx, s.x - 4, s.y - 1, 8, 3, s.rival ? colors.rival : colors.mint);
    rect(ctx, s.x + (s.rival ? -5 : 3), s.y, 2, 1, colors.paper);
  }
  for (const fx of game.glints) {
    const age = 1 - (fx.until - game.time) / .32;
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      rect(ctx, fx.x + Math.cos(a) * 12 * age, fx.y + Math.sin(a) * 12 * age, 2, 2, fx.color);
    }
  }
  ctx.restore();
  for (let i = 0; i < 17; i++) {
    const x = ((i * 37 - game.time * 34) % width + width) % width;
    const y = (i * 23 + game.time * 63) % height;
    rect(ctx, x, y, 1, 3, '#bacdd32a');
  }
  rect(ctx, 9, 7, 77, 2, '#353448'); rect(ctx, 9, 7, 77 * Math.min(1, game.x / station), 2, colors.mint);
  for (let i = 0; i < 3; i++) rect(ctx, 29 + i * 23, 6, 2, 4, game.couriers[i].phase === 'collected' ? colors.brass : '#898598');
}

export default function mount(api) {
  const l = lines[api.language || document.documentElement.dataset.menuLanguage] || lines.en;
  const game = startPursuit(api.random), held = new Set(), pointers = new Map();
  api.scoreFrom(() => game.files / 3);
  const { canvas, ctx } = api.canvas(width, height);
  canvas.style.imageRendering = 'pixelated';
  canvas.setAttribute('aria-label', l.stage);
  api.setStatus(l.help);
  api.action(l.jump, () => leap(game));
  function heldAction(label, key, tap) {
    const button = api.action(label, () => tap(game));
    button.style.touchAction = 'none';
    button.addEventListener('pointerdown', event => {
      button.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, key);
      tap(game);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
      button.addEventListener(type, event => pointers.delete(event.pointerId));
  }
  heldAction(l.slide, 'slide', slide);
  heldAction(l.fire, 'fire', firePulse);
  const bindings = { Space: 'jump', KeyW: 'jump', ArrowUp: 'jump', KeyS: 'slide', ArrowDown: 'slide', KeyK: 'fire' };
  api.onKey(event => {
    const action = bindings[event.code];
    if (!action || (event.code === 'Space' && event.target.closest?.('button'))) return;
    event.preventDefault();
    held.add(event.code);
    if (!event.repeat && action === 'jump') leap(game);
  });
  const release = e => held.delete(e.code);
  const clear = () => { held.clear(); pointers.clear(); };
  api.onSuspend?.(clear);
  const blur = e => { if (!api.stage.contains(e.relatedTarget) && !api.controls.contains(e.relatedTarget)) clear(); };
  window.addEventListener('keyup', release); window.addEventListener('blur', clear);
  api.stage.addEventListener('focusout', blur); api.controls.addEventListener('focusout', blur);
  document.addEventListener('visibilitychange', clear);
  api.onCleanup(() => {
    clear();
    window.removeEventListener('keyup', release); window.removeEventListener('blur', clear);
    api.stage.removeEventListener('focusout', blur); api.controls.removeEventListener('focusout', blur);
    document.removeEventListener('visibilitychange', clear);
  });
  function paint() {
    api.setHud(l.cases + ' ' + game.files + '/3 · ' + l.cover + ' ' + game.cover + '/4');
    draw(ctx, game);
  }
  paint();
  api.frame(dt => {
    const inputs = [...pointers.values(), ...[...held].map(code => bindings[code])];
    for (let remaining = dt; remaining > 0 && game.phase === 'chase'; remaining -= 1 / 120) {
      stepPursuit(game, Math.min(1 / 120, remaining), { firing: inputs.includes('fire'), sliding: inputs.includes('slide') });
    }
    for (const cue of game.alerts.splice(0)) api.sfx?.(cue);
    paint();
    if (game.phase !== 'chase') api.finish(game.phase, game.phase === 'partial' ? game.files + '/3' + l.partial : l[game.phase]);
  });
}
