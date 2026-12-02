const width = 520;
const height = 260;
const lanes = 4;
const horizon = 74;
const flightDuration = 60;
const routeTarget = 35;
const carPaint = ['#45a9aa', '#c57672', '#827abb', '#7895aa', '#d19d58'];
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

// Each district changes the lane route, drone response and landmark silhouette.
export const flightDistricts = [
  {id:'harbor', name:'Golden Port', weather:'Clear sunset', es:'Puerto Dorado · Atardecer', speed:5.1, sight:3.25,
    sky:['#293654','#c56d6b','#ffc38d'], fringe:'#325260', road:'#37384b', line:'#ffd18a'},
  {id:'metro', name:'Glass Mile', weather:'Monsoon night', es:'Milla de Cristal · Monzón', speed:4.55, sight:2.8,
    sky:['#111632','#394267','#81849a'], fringe:'#243a51', road:'#253344', line:'#69ece3'},
  {id:'alpine', name:'Alpine Ring', weather:'Snow flurries', es:'Anillo Alpino · Nevada', speed:4.0, sight:3.1,
    sky:['#567baa','#9fb9ca','#f2dfcb'], fringe:'#c5d9db', road:'#455461', line:'#f1dd9b'},
  {id:'mesa', name:'Copper Mesa', weather:'Dust squalls', es:'Meseta Cobre · Polvo', speed:4.7, sight:2.95,
    sky:['#534254','#c7825f','#f5ce91'], fringe:'#a8735b', road:'#51434b', line:'#f7d59d'},
];

function makeRow(time, coin, previous, wall, district, random) {
  // The low car is in front of the token. Every ordinary pack also has an
  // adjacent open lane from which the token can be cut back into after it passes.
  const sideLanes = [coin - 1, coin + 1].filter(lane => lane >= 0 && lane < lanes);
  const gap = sideLanes.length === 1 ? sideLanes[0] : previous === coin
    ? sideLanes[Math.floor(random() * sideLanes.length)] : coin + Math.sign(previous - coin);
  const vehicles = Array.from({length:lanes}, (_,lane) => {
    if (lane === coin) return 'car';
    if (wall) return 'bus';
    if (lane === gap) return null;
    const roll = random();
    if (roll < .20) return null;
    return roll < (district.id === 'metro' || district.id === 'mesa' ? .74 : .50) ? 'bus' : 'car';
  });
  return {
    time, trafficTime:time - (.36 + random() * .06), coin, gap:wall ? null : gap,
    wall, vehicles, paint:Math.floor(random() * carPaint.length),
    trafficPassed:false, struck:false, passed:false,
  };
}

export function startFlight(random = Math.random, districtIndex = Math.floor(random()*flightDistricts.length)) {
  const district=flightDistricts[districtIndex];
  let sweep=random()<.5 ? -1 : 1;
  const rows = [];
  let coin = Math.floor(random() * lanes);
  let nextWall = 4 + Math.floor(random() * 3);
  for (let time = 2; time < flightDuration - 0.2; ) {
    const previous = rows.length ? coin : 1;
    if (district.id==='harbor') {
      if (coin+sweep<0 || coin+sweep>=lanes) sweep*=-1;
      if (rows.length%7!==5) coin+=sweep;
    } else if (district.id==='metro') {
      if(rows.length%3===0) coin=(coin+2)%lanes;
      else coin=clamp(coin+(random()<.5?-1:1),0,lanes-1);
    } else if (district.id==='mesa') {
      // Gusts carry tokens across paired lanes, followed by a long switchback.
      coin=rows.length%5===0 ? 3-coin : clamp(coin+(rows.length%4<2?1:-1),0,lanes-1);
    } else if (random()>.25) coin=clamp(coin+(random()<.5?-1:1),0,lanes-1);
    // The first pickup always asks for a deliberate lane change.
    if (!rows.length && coin === 1) coin = 2;
    const wall = rows.length === nextWall;
    if (wall) nextWall += 4 + Math.floor(random() * 4);
    rows.push(makeRow(time, coin, previous, wall, district, random));
    time += 1.34 - (.14 * time) / flightDuration + .21 * random();
  }
  return {
    rows, districtIndex,
    elapsed: 0,
    lane: 1,
    target: 1,
    collected: 0,
    hits: 0,
    lives: 3,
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
  flight.lane += Math.sign(distance) * Math.min(Math.abs(distance), flightDistricts[flight.districtIndex].speed * dt);
  flight.rise = Math.max(0, flight.rise - dt);
  flight.flash = Math.max(0, flight.flash - dt);
}

function climbHeight(flight) {
  return 28 * Math.sin((Math.PI * flight.rise) / 0.78);
}

function crossTraffic(flight, row) {
  row.trafficPassed = true;
  const vehicle = row.vehicles[Math.round(flight.lane)];
  if (!vehicle || (vehicle === 'car' && climbHeight(flight) >= 14)) return;
  row.struck = true;
  flight.lives--;
  flight.hits++;
  flight.flash = .55;
  flight.lastEvent = 'mast';
  flight.eventId++;
  if (!flight.lives) flight.outcome = flight.collected ? 'partial' : 'failed';
}

function crossCoin(flight, row) {
  row.passed = true;
  if (row.struck || climbHeight(flight) >= 12 || Math.abs(row.coin - flight.lane) >= .46) return;
  flight.collected++;
  flight.lastEvent = 'coin';
  flight.eventId++;
}

export function stepFlight(flight, dt) {
  if (flight.outcome) return;
  const until = Math.min(flightDuration, flight.elapsed + Math.max(0, dt));
  function advanceTo(time) {
    move(flight, time - flight.elapsed);
    flight.elapsed = time;
  }
  for (const row of flight.rows) {
    if (row.passed) continue;
    if (!row.trafficPassed && row.trafficTime <= until) {
      advanceTo(row.trafficTime);
      crossTraffic(flight, row);
      if (flight.outcome) return;
    }
    if (row.time > until) break;
    advanceTo(row.time);
    crossCoin(flight, row);
  }
  advanceTo(until);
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

function traffic(ctx, lane, depth, paint, kind, marked) {
  const p = point(lane, depth), bus = kind === 'bus';
  const top = bus ? -67 : -28, half = bus ? 25 : 19;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.scale, p.scale);
  ctx.fillStyle = '#101927';
  ctx.fillRect(-half - 2, -8, half * 2 + 4, 12);
  ctx.fillStyle = paint;
  ctx.fillRect(-half, top, half * 2, -top);
  ctx.fillStyle = '#27374b';
  ctx.fillRect(-half + 3, top + 5, half * 2 - 6, bus ? 19 : 10);
  ctx.fillStyle = '#6e8f9b';
  ctx.fillRect(-half + 5, top + 7, half - 5, bus ? 15 : 6);
  if (bus) {
    ctx.fillStyle = '#ffdb89';
    ctx.fillRect(-half + 1, -35, half * 2 - 2, 4);
    ctx.font = 'bold 9px monospace';
    ctx.fillText('BUS', -8, -19);
    ctx.fillStyle = '#fff1b4';
    ctx.fillRect(-half + 3, top + 1, 8, 2);
    ctx.fillRect(half - 11, top + 1, 8, 2);
  } else if (marked) {
    // Gold tail markings remain visible while the car masks its own token.
    polygon(ctx, '#ffdc70', [[-7,-9],[0,-15],[7,-9],[0,-12]]);
  }
  ctx.fillStyle = '#ff9989';
  ctx.fillRect(-half + 2, -6, 6, 3);
  ctx.fillRect(half - 8, -6, 6, 3);
  ctx.restore();
}

function token(ctx, lane, depth, time) {
  const p = point(lane, depth),
    spin = 0.5 + 0.5 * Math.abs(Math.sin(time * 4.7 + lane));
  ctx.save();
  ctx.translate(p.x, p.y - 24 * p.scale);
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
  const y = p.y - 24 - lift + 2 * Math.sin(state.elapsed * 4);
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

function skyline(ctx, theme, time) {
  const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
  const bank=(x,span)=>((x-time*2)%(width+span)+width+span)%(width+span)-span/2;
  const sky=ctx.createLinearGradient(0,0,0,horizon+16);
  theme.sky.forEach((color,i)=>sky.addColorStop(i/2,color));
  ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
  if (theme.id==='harbor' || theme.id==='mesa') {
    ctx.beginPath();ctx.fillStyle=theme.id==='harbor'?'#ffe6a9':'#eec798';ctx.arc(355,35,21,0,Math.PI*2);ctx.fill();
  }
  if(theme.id==='alpine') {
    for(let i=0;i<9;i++) {
      const x=bank(i*78,126), top=10+(i*17)%22;
      polygon(ctx,'#758da7',[[x-41,horizon],[x+13,top],[x+69,horizon]]);
      polygon(ctx,'#edf3e9',[[x-4,top+18],[x+13,top],[x+29,top+16],[x+15,top+10],[x+8,top+15]]);
      const cabin=x+34;rect(cabin,horizon-12,24,12,'#6b6e75');
      polygon(ctx,'#ebe0cb',[[cabin-3,horizon-12],[cabin+10,horizon-23],[cabin+27,horizon-12]]);
      rect(cabin+4,horizon-8,5,4,'#f2ce84');
    }
    line(ctx,'#5b7388',1,0,49,width,26);
    for(let i=0;i<5;i++){const x=(i*119+time*7)%width;const y=49-23*x/width;rect(x,y,1,4,'#4f6579');rect(x-3,y+4,8,5,'#8e514c');}
  } else if(theme.id==='metro') {
    for(let i=0;i<27;i++) {
      const x=bank(i*23,35), h=16+(i*43)%50, neon=i%3===0?'#d185ae':'#7bb4bc';
      rect(x,horizon-h,18,h,'#23334b');rect(x+2,horizon-h-2,14,2,neon);
      for(let y=horizon-h+4;y<horizon-3;y+=6) rect(x+3,y,11,1,neon);
      if(i%4===0){rect(x+6,horizon-h-6,5,6,'#354761');rect(x+8,horizon-h-15,1,9,neon);}
    }
  } else if(theme.id==='harbor') {
    for(let i=0;i<8;i++) {
      const x=bank(i*81,78);
      rect(x,horizon-31,4,31,'#3f5361');rect(x-6,horizon-34,45,3,'#425767');
      line(ctx,'#586273',2,x+2,horizon-46,x+39,horizon-34);
      line(ctx,'#576375',1,x+29,horizon-34,x+29,horizon-17);
      for(let j=0;j<4;j++)rect(x-13+j*13,horizon-6*(1+j%2),12,6*(1+j%2),'#765660');
    }
  } else {
    for(let i=0;i<7;i++) {
      const x=bank(i*95,100);
      polygon(ctx,'#966a66',[[x-30,horizon],[x-12,54],[x-1,52],[x+6,32+i%3*6],[x+30,32+i%3*6],[x+40,55],[x+51,56],[x+68,horizon]]);
      line(ctx,'#c88b66',2,x+6,37+i%3*6,x+27,37+i%3*6);
      rect(x+48,horizon-18,9,18,'#675354');rect(x+44,horizon-19,17,3,'#7c6263');
      rect(x+23,horizon-9,3,9,'#5c6355');rect(x+20,horizon-8,3,2,'#5c6355');
    }
  }
}

function roadside(ctx,district,t) {
  // Paint from the horizon outwards so the closest props occlude distant ones.
  const offset=t*.29;
  for(let i=0;i<12;i++) {
    const depth=(i+offset%1)/10;
    const n=((i-Math.floor(offset))%12+12)%12;
    const lane=n%2 ? 4.61 : -1.59;
    const p=point(lane,depth);
    ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.scale,p.scale);
    const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
    if(district.id==='harbor') {
      for(let j=0;j<(n%3===0?2:1);j++) {
        const y=-23*(j+1);
        rect(-30,y,59,22,j?'#b16854':'#567c82');rect(-29,y,57,2,'#d29d7e');
        for(let k=-25;k<28;k+=7) rect(k,y+3,2,16,j?'#8b524d':'#3f636b');
        rect(18,y+7,8,5,'#d8c7a1');
      }
    } else if(district.id==='metro') {
      rect(-18,-72,35,72,'#273753');rect(-21,-73,41,3,'#76a3bb');
      for(let h=-64;h<-7;h+=11) for(let x=-13;x<=10;x+=10)
        rect(x,h,5,3,'#87b9bb');
      rect(-21,-39,44,17,'#453f60');rect(-21,-39,44,2,'#e8a2bc');
      rect(-16,-33,27,2,'#f1cba5');rect(-16,-28,20,1,'#bcdde3');
    } else if(district.id==='alpine') {
      if(n%3===0) {
        rect(-20,-23,41,23,'#8d776d');
        polygon(ctx,'#d8ecf1',[[-27,-22],[0,-40],[28,-22]]);
        rect(-15,-18,8,7,'#ebc681');rect(6,-18,8,7,'#ebc681');
        rect(-4,-12,8,12,'#61565b');
      } else {
        rect(-2,-26,4,26,'#746e67');
        for(let y=0;y<3;y++) {
          const r=17-y*4, top=-32-y*10;
          polygon(ctx,'#547783',[[-r,top+21],[0,top],[r,top+21]]);
          polygon(ctx,'#d2e6e9',[[-r*.56,top+12],[0,top],[r*.56,top+12]]);
        }
      }
    } else if(n%3===0) {
      for(const x of [-13,11]) rect(x,-39,3,39,'#705754');
      line(ctx,'#896960',2,-13,-3,12,-36);line(ctx,'#896960',2,13,-3,-12,-36);
      rect(-17,-57,35,22,'#a67864');rect(-18,-57,37,3,'#dfaa81');rect(-18,-39,37,3,'#88695d');
      polygon(ctx,'#86645d',[[-20,-57],[0,-65],[21,-57]]);
    } else {
      rect(-3,-34,7,34,'#586e5c');rect(-12,-18,12,5,'#586e5c');
      rect(-12,-27,4,11,'#586e5c');rect(2,-12,11,5,'#65775d');rect(10,-23,4,14,'#65775d');
    }
    ctx.restore();
  }
}

function weather(ctx,theme,t) {
  if(theme.id==='harbor') return;
  const rain=theme.id==='metro', snow=theme.id==='alpine', count=snow?48:rain?40:24;
  for(let i=0;i<count;i++) {
    const x=(i*79+t*(rain?34:snow?12:103))%(width+12)-6;
    const y=(i*41+t*(rain?143:snow?26:6))%(height-20);
    if(snow) {ctx.fillStyle='#f1f9ffe0';ctx.fillRect(x+Math.sin(i+t)*3,y,2,2);}
    else line(ctx,rain?'#a8cad75c':'#ffdd8d66',1,x,y,x+(rain?3:13),y+(rain?9:1));
  }
}

export function drawFlight(ctx,state) {
  const t=state.elapsed,district=flightDistricts[state.districtIndex];
  skyline(ctx,district,t);
  ctx.fillStyle=district.fringe;ctx.fillRect(0,horizon,width,height-horizon);
  polygon(ctx, district.road, [
    [243, horizon],
    [277, horizon],
    [width + 40, height],
    [-40, height],
  ]);
  for (const lane of [-0.57, 3.57]) {
    const a = point(lane, 0),
      b = point(lane, 1.24);
    line(ctx, district.line, 3, a.x, a.y, b.x, b.y);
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
  roadside(ctx,district,t);
  weather(ctx,district,t);
  const passTime=district.sight;
  for (let i=state.rows.length-1;i>=0;i--) {
    const row = state.rows[i];
    if (row.time < t - .5 || row.trafficTime > t + passTime) continue;
    if (!row.passed) token(ctx, row.coin, 1 - (row.time - t) / passTime, t);
    const depth = 1 - (row.trafficTime - t) / passTime;
    if (depth > 1.28) continue;
    for (let lane=0;lane<lanes;lane++) {
      const kind = row.vehicles[lane];
      if (kind) traffic(ctx, lane, depth, kind === 'bus' ? '#996479' : carPaint[(row.paint + lane) % carPaint.length], kind, lane === row.coin);
    }
  }
  drone(ctx, state);
  ctx.fillStyle='#152335';ctx.fillRect(7,6,175,15);
  ctx.font='bold 9px monospace';ctx.fillStyle=district.line;ctx.fillText(district.name.toUpperCase()+' / '+district.weather.toUpperCase(),12,17);
  ctx.fillStyle = '#102631';
  ctx.fillRect(0, height - 4, width, 4);
  ctx.fillStyle = '#89e2d0';
  ctx.fillRect(0, height - 4, (width * t) / flightDuration, 4);
  ctx.fillStyle='#182737';ctx.fillRect(width-70,6,63,15);
  for(let i=0;i<3;i++) {
    ctx.fillStyle = i < state.lives ? '#ffbc83' : '#465363';
    ctx.fillRect(width-65+i*19,10,13,7);
  }
}

export default function mount(api) {
  const state = startFlight(api.random);
  const district=flightDistricts[state.districtIndex];
  api.scoreFrom(() => flightScore(state));
  const { canvas, ctx } = api.canvas(width, height);
  const es = (api.language ?? document.documentElement.dataset.menuLanguage ?? 'en').startsWith('es');
  const say = (en, spanish) => (es ? spanish : en);
  canvas.setAttribute(
    'aria-label',
    say(
      'Four-lane highway with trailing tokens, low marked cars and tall buses',
      'Autopista de cuatro carriles con monedas detrás de autos bajos y autobuses altos',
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
  api.action(say('Left ({KeyA})', 'Izquierda ({KeyA})'), () => steer(-1));
  api.action(say('Right ({KeyD})', 'Derecha ({KeyD})'), () => steer(1));
  api.action(say('Climb ({KeyW})', 'Subir ({KeyW})'), hop);
  api.onKey((e) => {
    if (e.physicalCode === 'Space' && e.target.closest?.('button')) return;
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
        `${district.name} · Time ${Math.ceil(flightDuration - state.elapsed)}s · Coins ${state.collected}/${routeTarget} · Lane ${Math.round(state.lane) + 1}/4 · Lives ${state.lives}/3`,
        `${district.es} · Tiempo ${Math.ceil(flightDuration - state.elapsed)}s · Monedas ${state.collected}/${routeTarget} · Carril ${Math.round(state.lane) + 1}/4 · Vidas ${state.lives}/3`,
      ),
    );
  }
  api.setStatus(
    say(
      'Follow the gold-marked car. Cut in behind it with {KeyA}/{KeyD}, or climb early with {KeyW} and land on the coin. Buses are too tall to clear. Three hits end the flight.',
      'Sigue el auto con la marca dorada. Entra detrás con {KeyA}/{KeyD}, o sube pronto con {KeyW} y aterriza sobre la moneda. Los autobuses son demasiado altos. Tres choques terminan el vuelo.',
    ),
  );
  draw();
  api.frame((dt) => {
    if (!started) return;
    const prevId = state.eventId;
    stepFlight(state, dt);
    if (!state.outcome && prevId !== state.eventId) api.sfx?.(state.lastEvent);
    draw();
    if (state.outcome)
      api.finish(
        state.outcome,
        say(
          `${state.lives ? 'Landed' : 'Drone grounded'} with ${state.collected} coins. Traffic strikes: ${state.hits}.`,
          `${state.lives ? 'Aterrizaje' : 'Vuelo interrumpido'} con ${state.collected} monedas. Choques: ${state.hits}.`,
        ),
        { score: flightScore(state), gameOver: !state.lives },
      );
  });
}
