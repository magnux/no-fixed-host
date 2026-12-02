// All movement is expressed in rooftop coordinates. The camera follows the chase.
const width = 336, height = 156, roof = 121;
const runSpeed = 60;
const colors = {
  paper: '#ffedd0', brass: '#ffc875', rival: '#ff789c', mint: '#80f3d9',
  coat: '#306f78', shadow: '#142232', ink: '#101727',
};

const lines = {
  en: {
    jump: 'Jump', slide: 'Slide', fire: 'Fire', cases: 'Files', cover: 'Cover',
    help: 'Auto-run. {KeyW} jumps to platforms or over amber landing marks. {KeyS} slides. Hold {KeyK} to fire. Shoot each flashing case and collect it.',
    complete: 'Three dossiers delivered to the last train.', partial: ' dossiers recovered.',
    failed: 'The dossiers slipped away.', stage: 'Rooftop chase through three city districts. Amber rings mark lobbed charges, blue platforms offer a high route.',
  },
  es: {
    jump: 'Saltar', slide: 'Deslizar', fire: 'Disparar', cases: 'Dosieres', cover: 'Cobertura',
    help: 'Corres automáticamente. {KeyW} salta a plataformas y evita marcas ámbar. {KeyS} se desliza. Mantén {KeyK} para disparar. Acierta a cada maletín cuando brille y recógelo.',
    complete: 'Entregaste los tres dosieres en el último tren.', partial: ' dosieres recuperados.',
    failed: 'Los dosieres se perdieron.', stage: 'Persecución por tres distritos. Los aros ámbar marcan las cargas y las plataformas azules ofrecen una ruta elevada.',
  },
};

export function startPursuit(random = () => .5) {
  const pick = (from,to) => from + Math.floor(random()*(to-from+1));
  const platforms=[], couriers=[], enemies=[], obstacles=[], gaps=[], zones=[];
  let edge=0;
  const opener=pick(0,1);
  for (let i=0;i<3;i++) {
    const end=edge+pick(489,564), gapAt=end-pick(63,95);
    const gap=[gapAt,gapAt+pick(20,34)];
    zones.push(edge); gaps.push(gap);
    const balcony=edge+pick(68,105), level=roof-pick(17,24);
    platforms.push({x:balcony,y:level,w:pick(45,72),travel:0,phase:0},
      {x:gapAt-pick(12,22),y:roof-pick(15,23),w:pick(45,65),travel:pick(0,1)*11,phase:random()*6});
    const drone=(i+opener)%2===1, patrol=edge+pick(154,187);
    enemies.push({kind:drone?'drone':'lobber',base:patrol,x:patrol,y:roof-13,phase:random()*6,
      disabled:false,warn:0,cooldown:0});
    const courierX=edge+pick(227,278);
    couriers.push({x:courierX,origin:courierX,limit:gapAt-17,index:i,phase:'waiting',clock:0,volley:0,glint:0});
    obstacles.push({kind:(i+pick(0,1))%2?'gantry':'dolly',base:edge+pick(321,357),
      phase:random()*6,speed:pick(12,19)/10});
    edge=end;
  }
  return {
    phase:'chase',x:0,y:roof,vy:0,grounded:true,slide:0,time:0,cover:4,grace:0,
    reload:0,files:0,shots:[],glints:[],alerts:[],lobbed:[],nextGap:0,station:edge,
    zones,platforms,couriers,enemies,obstacles,gaps,skySeed:pick(0,180)
  };
}
export function platformX(platform,time) { return platform.x+platform.travel*Math.sin(time*1.3+platform.phase); }

export function obstacleBox(obstacle,time) {
  const cycle=Math.sin(time*obstacle.speed+obstacle.phase);
  return obstacle.kind==='dolly'
    ? {x:obstacle.base+cycle*12,y:roof-9,w:12,h:9}
    : {x:obstacle.base,y:roof-28+cycle*6,w:16,h:8};
}

export function leap(game) {
  if (game.phase !== 'chase' || !game.grounded) return;
  game.slide = 0;
  game.vy = -168; game.grounded=false;
  game.alerts.push('jump');
}

export function slide(game) {
  if (game.phase === 'chase' && game.grounded) game.slide = .55;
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
    courier.x = Math.min(courier.limit, courier.x + (17 + 3 * courier.index) * dt);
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
      const foe = game.enemies.find(e => !e.disabled && e.x >= previous-5 && e.x <= shot.x+5 && Math.abs(e.y-shot.y)<9);
      if (foe) {
        foe.disabled=true;
        flash(game,foe.x,foe.y,colors.mint);
        game.alerts.push('silence');
        continue;
      }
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

function pursuersStep(game,dt) {
  for (const foe of game.enemies) {
    if (foe.disabled) continue;
    if (foe.kind==='drone') {
      foe.x=foe.base+Math.sin(game.time*1.8+foe.phase)*14;
      foe.y=roof-24+Math.sin(game.time*3.2+foe.phase)*11;
    } else foe.y=roof-13;
    if (foe.x-game.x< -10 || foe.x-game.x>133) continue;
    if (foe.warn>0) {
      foe.warn-=dt;
      if (foe.warn<=0) {
        if (foe.kind==='drone') game.shots.push({x:foe.x-7,y:foe.y,vx:-134,rival:true});
        else game.lobbed.push({start:foe.x,fromY:foe.y-4,target:foe.target,flight:.92,age:0});
        foe.cooldown=1.7;
      }
    } else {
      foe.cooldown-=dt;
      if (foe.cooldown<=0) {
        foe.warn=.52;
        foe.target=game.x+runSpeed*(foe.warn+.92);
      }
    }
    if (Math.abs(game.x-foe.x)<7 && overlapsRunner(game,foe.y-6,12)) loseCover(game);
  }
  for (const charge of game.lobbed) {
    charge.age+=dt;
    if (charge.age>=charge.flight && charge.age<charge.flight+.30 &&
        Math.abs(game.x-charge.target)<15 && game.y>=roof-10) loseCover(game);
  }
  game.lobbed=game.lobbed.filter(c=>c.age<c.flight+.30);
  for (const obstacle of game.obstacles) {
    const b=obstacleBox(obstacle,game.time);
    if (game.x+4>b.x && game.x-4<b.x+b.w && overlapsRunner(game,b.y,b.h)) loseCover(game);
  }
}

function overlapsRunner(game,top,h) {
  return game.y>top && game.y-(game.slide?9:23)<top+h;
}
export function stepPursuit(game, dt, { firing = false, sliding = false } = {}) {
  if (game.phase !== 'chase') return;
  game.time += dt;
  game.x += runSpeed * dt;
  game.grace = Math.max(0, game.grace - dt);
  game.reload = Math.max(0, game.reload - dt);
  game.slide = Math.max(0, game.slide - dt);
  const previousY=game.y;
  game.vy += 405 * dt;
  game.y += game.vy * dt;
  game.grounded=false;
  const gap=game.gaps[game.nextGap];
  const overGap=gap && game.x>=gap[0] && game.x<gap[1];
  let floor=overGap ? Infinity : roof;
  for (const platform of game.platforms) {
    const x=platformX(platform,game.time);
    if (game.x>=x-2 && game.x<=x+platform.w+2 && previousY<=platform.y+.01 && game.vy>=0)
      floor=Math.min(floor,platform.y);
  }
  if (game.y>=floor) { game.y=floor; game.vy=0; game.grounded=true; }

  if (sliding) slide(game);
  if (firing) firePulse(game);
  for (const courier of game.couriers) courierStep(game, courier, dt);
  pursuersStep(game,dt);
  shotsStep(game, dt);
  if (gap && game.x >= gap[0]) {
    if (game.x < gap[1] && game.y >= roof - 1) {
      loseCover(game);
      game.x = gap[1] + 1;
      game.y = roof;
      game.vy = 0; game.grounded=true;
    }
    if (game.x >= gap[1]) game.nextGap++;
  }
  game.glints = game.glints.filter(fx => fx.until > game.time);
  if (game.phase === 'chase' && game.x >= game.station) {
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

export function drawPursuit(ctx, game) {
  const {station,gaps}=game;
  const cam = game.x - 57;
  const district = game.zones.filter(x=>x<=game.x).length-1;
  const palette = night[district];
  const sky = ctx.createLinearGradient(0, 0, 0, roof);
  sky.addColorStop(0, palette[0]); sky.addColorStop(1, palette[1]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#efd0ad'; ctx.beginPath(); ctx.arc(253 - cam * .009, 27, 10, 0, 2 * Math.PI); ctx.fill();
  skyline(ctx, cam * .16 + game.skySeed, 102, 26, palette[2], 1);
  skyline(ctx, cam * .41 + game.skySeed, roof, 37, palette[3], 2);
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
  for (const p of game.platforms) {
    const x=platformX(p,game.time);
    if (x+p.w<cam || x>cam+width) continue;
    if (p.travel) {
      rect(ctx,p.x-12,p.y-25,p.w+24,2,'#756979');
      for (const pole of [x+5,x+p.w-5]) rect(ctx,pole,p.y-24,1,24,'#ae999a');
    } else for (let brace=x+3;brace<x+p.w-5;brace+=13) {
      ctx.strokeStyle='#517585';ctx.beginPath();ctx.moveTo(brace,p.y+3);ctx.lineTo(brace+7,p.y+11);ctx.lineTo(brace+12,p.y+3);ctx.stroke();
    }
    rect(ctx,x,p.y,p.w,2,'#a0d6da'); rect(ctx,x,p.y+2,p.w,3,'#3f646f');
    for(let lx=x+3;lx<x+p.w;lx+=12) rect(ctx,lx,p.y+3,3,1,colors.brass);
  }
  for (const obstacle of game.obstacles) {
    const b=obstacleBox(obstacle,game.time);
    if (b.x<cam-20 || b.x>cam+width) continue;
    if (obstacle.kind==='gantry') {
      rect(ctx,b.x+2,b.y-40,1,40,'#a18b84');rect(ctx,b.x+12,b.y-40,1,40,'#a18b84');
      rect(ctx,b.x,b.y,b.w,b.h,'#5b5661');
    } else {
      rect(ctx,b.x,b.y,b.w,7,'#515a6c');rect(ctx,b.x+1,b.y+6,3,3,'#8595a7');rect(ctx,b.x+8,b.y+6,3,3,'#8595a7');
    }
    for(let x=b.x;x<b.x+b.w-2;x+=5) rect(ctx,x,b.y,3,3,'#ffb46e');
  }
  function warningRing(x,size,hot) {
    ctx.strokeStyle=hot?'#ff7855':'#ffbf6d';ctx.lineWidth=1.3;
    ctx.beginPath();ctx.ellipse(x,roof-2,size,hot?7:3,0,0,Math.PI*2);ctx.stroke();
    if (hot) { ctx.fillStyle='#ffab563f';ctx.fill();rect(ctx,x-2,roof-17,4,12,'#ffe1a9'); }
  }
  for (const foe of game.enemies) {
    if (foe.x<cam-18 || foe.x>cam+width || foe.disabled) continue;
    if (foe.kind==='drone') {
      rect(ctx,foe.x-8,foe.y-2,16,4,'#bb9aaf');rect(ctx,foe.x-4,foe.y-5,8,9,'#473952');
      rect(ctx,foe.x-13,foe.y-4,8,2,'#ffc1de');rect(ctx,foe.x+5,foe.y-4,8,2,'#ffc1de');
      rect(ctx,foe.x-5,foe.y,4,2,foe.warn>0?'#fff1ab':'#fc7d9e');
    } else {
      drawAgent(ctx,foe.x,roof,0,false,true,false,false);
      rect(ctx,foe.x-9,roof-13,12,5,'#ab8874');rect(ctx,foe.x-12,roof-16,5,6,foe.warn>0?'#ffe4a3':'#6e636a');
      if (foe.warn>0) warningRing(foe.target,15,false);
    }
  }
  for (const charge of game.lobbed) {
    const t=Math.min(1,charge.age/charge.flight);
    const xx=charge.start+(charge.target-charge.start)*t;
    const yy=charge.fromY+(roof-2-charge.fromY)*t-38*4*t*(1-t);
    warningRing(charge.target,15,t>=1);
    if (t<1) { rect(ctx,xx-2,yy-2,5,5,'#f3ac67'); rect(ctx,xx,yy-2,2,1,'#fff4c2'); }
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
    if (!action || (event.physicalCode === 'Space' && event.target.closest?.('button'))) return;
    event.preventDefault();
    held.add(event.code);
    if (!event.repeat) {
      if (action === 'jump') leap(game);
      if (action === 'slide') slide(game);
      if (action === 'fire') firePulse(game);
    }
  });
  const release = e => held.delete(e.code);
  const clear = () => { held.clear(); pointers.clear(); };
  api.onSuspend?.(clear);
  const blur = e => { if (!api.stage.contains(e.relatedTarget) && !api.controls.contains(e.relatedTarget)) clear(); };
  api.onKeyUp(release); window.addEventListener('blur', clear);
  api.stage.addEventListener('focusout', blur); api.controls.addEventListener('focusout', blur);
  document.addEventListener('visibilitychange', clear);
  api.onCleanup(() => {
    clear();
    window.removeEventListener('blur', clear);
    api.stage.removeEventListener('focusout', blur); api.controls.removeEventListener('focusout', blur);
    document.removeEventListener('visibilitychange', clear);
  });
  function paint() {
    api.setHud(l.cases + ' ' + game.files + '/3 · ' + l.cover + ' ' + game.cover + '/4');
    drawPursuit(ctx, game);
  }
  paint();
  api.frame(dt => {
    const inputs = [...pointers.values(), ...[...held].map(code => bindings[code])];
    for (let remaining = dt; remaining > 0 && game.phase === 'chase'; remaining -= 1 / 120) {
      stepPursuit(game, Math.min(1 / 120, remaining), { firing: inputs.includes('fire'), sliding: inputs.includes('slide') });
    }
    for (const cue of game.alerts.splice(0)) api.sfx?.(cue);
    paint();
    if (game.phase !== 'chase') api.finish(game.phase, game.phase === 'partial' ? game.files + '/3' + l.partial : l[game.phase], { gameOver: !game.cover });
  });
}
