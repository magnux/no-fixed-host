const width = 520;
const height = 260;
const lanes = 4;
const horizon = 74;
const passTime = 3;
const flightDuration = 60;
const routeTarget = 35;
const carPaint = ['#45a9aa', '#c57672', '#827abb', '#7895aa', '#d19d58'];
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

function makeRow(time, coin, mast, random) {
  return {
    time,
    coin,
    mast,
    car: (coin + 1 + Math.floor(random() * 3)) % lanes,
    paint: Math.floor(random() * carPaint.length),
    passed: false,
  };
}

export function startFlight(random = Math.random) {
  const rows = [];
  let coin = Math.floor(random() * lanes);
  for (let time = 2; time < flightDuration - 0.2; ) {
    coin = clamp(coin + (random() < 0.5 ? -1 : 1), 0, lanes - 1);
    // The first pickup always asks for a deliberate lane change.
    if (!rows.length && coin === 1) coin = 2;
    const mast = (coin + 1 + Math.floor(random() * 3)) % lanes;
    rows.push(makeRow(time, coin, mast, random));
    time += 1.13 - (0.26 * time) / flightDuration + 0.32 * random();
  }
  return {
    rows,
    elapsed: 0,
    lane: 1,
    target: 1,
    collected: 0,
    hits: 0,
    switches: 0,
    rise: 0,
    climbReady: 0,
    flash: 0,
    lastEvent: null,
    eventId: 0,
    outcome: null,
  };
}

export function changeLane(flight, direction) {
  if (flight.outcome) return false;
  const next = clamp(flight.target + Math.sign(direction), 0, lanes - 1);
  if (next === flight.target) return false;
  flight.target = next;
  flight.switches++;
  return true;
}

export function climb(flight) {
  if (flight.outcome || flight.climbReady > flight.elapsed) return false;
  flight.rise = 0.78;
  flight.climbReady = flight.elapsed + 2;
  return true;
}

export function flightScore(flight) {
  return clamp(flight.collected / routeTarget, 0, 1);
}

function move(flight, dt) {
  const distance = flight.target - flight.lane;
  flight.lane += Math.sign(distance) * Math.min(Math.abs(distance), 4.8 * dt);
  flight.rise = Math.max(0, flight.rise - dt);
  flight.flash = Math.max(0, flight.flash - dt);
}

function climbHeight(flight) {
  return 28 * Math.sin((Math.PI * flight.rise) / 0.78);
}

function cross(flight, row) {
  row.passed = true;
  const altitude = climbHeight(flight);
  if (altitude < 19 && Math.abs(row.mast - flight.lane) < 0.48) {
    flight.collected = Math.max(0, flight.collected - 2);
    flight.hits++;
    flight.flash = 0.45;
    flight.lastEvent = 'mast';
    flight.eventId++;
  } else if (flight.switches > 0 && altitude < 10 && Math.abs(row.coin - flight.lane) < 0.46) {
    flight.collected++;
    flight.lastEvent = 'coin';
    flight.eventId++;
  }
}

export function stepFlight(flight, dt) {
  if (flight.outcome) return;
  const until = Math.min(flightDuration, flight.elapsed + Math.max(0, dt));
  for (const row of flight.rows) {
    if (row.passed || row.time > until) continue;
    move(flight, row.time - flight.elapsed);
    flight.elapsed = row.time;
    cross(flight, row);
  }
  move(flight, until - flight.elapsed);
  flight.elapsed = until;
  if (until === flightDuration)
    flight.outcome = flight.collected >= routeTarget ? 'complete' : flight.collected > 0 ? 'partial' : 'failed';
}

function polygon(ctx, color, points) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
}

function line(ctx, color, thickness, x, y, x2, y2) {
  ctx.strokeStyle = color;
  ctx.lineWidth = thickness;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

// Lane space narrows at the horizon. Cars, tokens, lane lines and hit tests
// all share this coordinate system and pass the aircraft at depth 1.
function point(lane, depth) {
  const scale = 0.085 + Math.max(0, depth) ** 1.8 * 0.915;
  return { x: width / 2 + (lane - 1.5) * 83 * scale, y: horizon + (144 * (scale - 0.085)) / 0.915, scale };
}

function traffic(ctx, lane, depth, paint, mast) {
  const p = point(lane, depth);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.scale, p.scale);
  ctx.fillStyle = '#111d2c';
  ctx.fillRect(-21, -8, 42, 12);
  ctx.fillStyle = paint;
  ctx.fillRect(-19, mast ? -37 : -21, 38, mast ? 37 : 21);
  ctx.fillStyle = '#253546';
  ctx.fillRect(-15, mast ? -26 : -17, 30, 8);
  ctx.fillStyle = '#e8b084';
  ctx.fillRect(-17, -5, 6, 3);
  ctx.fillRect(11, -5, 6, 3);
  if (mast) {
    ctx.fillStyle = '#ffe393';
    ctx.fillRect(-16, -36, 32, 4);
    line(ctx, '#e0b1d9', 2, 0, -36, 0, -61);
    ctx.strokeStyle = '#fe909b';
    ctx.lineWidth = 2;
    for (const radius of [5, 10]) {
      ctx.beginPath();
      ctx.arc(0, -61, radius, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff3b5';
    ctx.fillRect(-2, -62, 4, 4);
  }
  ctx.restore();
}

function token(ctx, lane, depth, time) {
  const p = point(lane, depth),
    spin = 0.5 + 0.5 * Math.abs(Math.sin(time * 4.7 + lane));
  ctx.save();
  ctx.translate(p.x, p.y - 43 * p.scale);
  ctx.scale(p.scale * spin, p.scale);
  ctx.fillStyle = '#794615';
  ctx.beginPath();
  ctx.ellipse(0, 1, 11, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffce58';
  ctx.beginPath();
  ctx.ellipse(0, -1, 10, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff2b1';
  ctx.lineWidth = 2;
  ctx.stroke();
  polygon(ctx, '#a95c18', [
    [0, -8],
    [4, -1],
    [0, 6],
    [-4, -1],
  ]);
  ctx.restore();
}

function drone(ctx, state) {
  const p = point(state.lane, 1);
  const lift = climbHeight(state);
  const y = p.y - 43 - lift + 2 * Math.sin(state.elapsed * 4);
  ctx.fillStyle = '#09151a88';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 2, 20, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(p.x, y);
  ctx.rotate(0.12 * (state.target - state.lane));
  ctx.lineWidth = 2;
  for (const side of [-1, 1])
    for (const front of [-1, 1]) {
      const x = side * (21 + front * 3),
        yy = front * 7;
      line(ctx, '#739ba0', 4, side * 6, 0, x, yy);
      ctx.strokeStyle = '#60e8e3';
      ctx.beginPath();
      ctx.ellipse(x, yy, 8.6, 3.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      const blade = Math.cos(state.elapsed * 54 + side + front);
      line(ctx, '#cef9e3', 1.2, x - 7 * blade, yy - 1.6, x + 7 * blade, yy + 1.6);
    }
  polygon(ctx, state.flash ? '#ff797a' : '#dff2d6', [
    [-8, -7],
    [7, -7],
    [11, 0],
    [6, 8],
    [-6, 8],
    [-11, 0],
  ]);
  polygon(ctx, '#244747', [
    [-5, -3],
    [6, -3],
    [5, 4],
    [-5, 4],
  ]);
  ctx.fillStyle = '#fcb771';
  ctx.fillRect(-3, 5, 6, 2);
  ctx.restore();
}

export function drawFlight(ctx, state) {
  const t = state.elapsed;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon + 16);
  sky.addColorStop(0, '#272549');
  sky.addColorStop(0.66, '#a76077');
  sky.addColorStop(1, '#ffb980');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#ffcb8b';
  ctx.beginPath();
  ctx.arc(367, 43, 22, 0, Math.PI * 2);
  ctx.fill();
  // Piers and red aircraft lights move more slowly than the road.
  for (let i = 0; i < 26; i++) {
    const x = ((((i * 29 - t * 2) % (width + 44)) + width + 44) % (width + 44)) - 20;
    const h = 7 + ((i * 17) % 27);
    ctx.fillStyle = i % 3 ? '#4b4159' : '#694c62';
    ctx.fillRect(x, horizon - h, 12 + (i % 10), h);
    if (!(i % 4)) {
      ctx.fillStyle = '#ffd19b';
      ctx.fillRect(x + 3, horizon - h + 3, 4, 2);
    }
  }
  ctx.fillStyle = '#26404d';
  ctx.fillRect(0, horizon, width, height - horizon);
  polygon(ctx, '#313448', [
    [243, horizon],
    [277, horizon],
    [width + 40, height],
    [-40, height],
  ]);
  for (const lane of [-0.57, 3.57]) {
    const a = point(lane, 0),
      b = point(lane, 1.24);
    line(ctx, '#ffba87', 3, a.x, a.y, b.x, b.y);
  }
  for (let i = 0; i < 13; i++) {
    const d = (i / 12 + t * 0.32) % 1.17;
    for (const lane of [0.5, 1.5, 2.5]) {
      const a = point(lane, d),
        b = point(lane, d + 0.027);
      line(ctx, '#b0b5b2', Math.max(1, 2 * a.scale), a.x, a.y, b.x, b.y);
    }
    for (const lane of [-0.68, 3.68]) {
      const p = point(lane, d);
      line(ctx, '#7595a0', p.scale * 3 + 1, p.x, p.y, p.x, p.y - 13 * p.scale);
    }
  }
  const visible = state.rows.filter((r) => r.time >= t - 0.44 && r.time <= t + passTime);
  for (const row of visible.reverse()) {
    const depth = 1 - (row.time - t) / passTime;
    if (row.car !== row.mast) traffic(ctx, row.car, depth, carPaint[row.paint], false);
    traffic(ctx, row.mast, depth, '#94566a', true);
    if (!row.passed) token(ctx, row.coin, depth, t);
  }
  drone(ctx, state);
  ctx.fillStyle = '#102631';
  ctx.fillRect(0, height - 4, width, 4);
  ctx.fillStyle = '#89e2d0';
  ctx.fillRect(0, height - 4, (width * t) / flightDuration, 4);
}

export default function mount(api) {
  const state = startFlight(api.random);
  api.scoreFrom(() => flightScore(state));
  const { canvas, ctx } = api.canvas(width, height);
  const es = (api.language ?? document.documentElement.dataset.menuLanguage) === 'es';
  const say = (en, spanish) => (es ? spanish : en);
  canvas.setAttribute(
    'aria-label',
    say(
      'Four-lane highway with coins and antenna trucks',
      'Autopista de cuatro carriles con monedas y camiones con antena',
    ),
  );
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    startButton.hidden = true;
    api.stage.focus();
    api.sfx?.('lift');
  };
  const steer = (delta) => {
    if (!started) start();
    if (changeLane(state, delta)) api.sfx?.('bank');
  };
  const hop = () => {
    if (!started) start();
    if (climb(state)) api.sfx?.('lift');
  };
  const startButton = api.action(say('Launch drone', 'Lanzar dron'), start, { primary: true });
  api.action(say('Left (A)', 'Izquierda (A)'), () => steer(-1));
  api.action(say('Right (D)', 'Derecha (D)'), () => steer(1));
  api.action(say('Climb (W)', 'Subir (W)'), hop);
  api.onKey((e) => {
    if (e.key === ' ' && e.target.closest?.('button')) return;
    const key = e.key.toLowerCase(),
      fn = {
        a: () => steer(-1),
        arrowleft: () => steer(-1),
        d: () => steer(1),
        arrowright: () => steer(1),
        w: hop,
        arrowup: hop,
        ' ': hop,
      }[key];
    if (fn) {
      e.preventDefault();
      if (!e.repeat) fn();
    }
  });
  function draw() {
    if (ctx) drawFlight(ctx, state);
    api.setHud(
      say(
        `Time ${Math.ceil(flightDuration - state.elapsed)}s · Coins ${state.collected}/${routeTarget} · Lane ${Math.round(state.lane) + 1}/4`,
        `Tiempo ${Math.ceil(flightDuration - state.elapsed)}s · Monedas ${state.collected}/${routeTarget} · Carril ${Math.round(state.lane) + 1}/4`,
      ),
    );
  }
  api.setStatus(
    say(
      'Use A/D to enter the coin route. Each coin pays toward the 35-coin target. W climbs above antenna trucks and coins.',
      'Entra en la ruta con A/D. Cada moneda cuenta para el objetivo de 35. W te eleva sobre los camiones y las monedas.',
    ),
  );
  draw();
  api.frame((dt) => {
    if (!started) return;
    const prevId = state.eventId;
    stepFlight(state, dt);
    if (prevId !== state.eventId) api.sfx?.(state.lastEvent);
    draw();
    if (state.outcome)
      api.finish(
        state.outcome,
        say(
          `Landed with ${state.collected} coins. Antenna strikes: ${state.hits}.`,
          `Aterrizaje con ${state.collected} monedas. Choques con antenas: ${state.hits}.`,
        ),
        { score: flightScore(state) },
      );
  });
}
