// Side-view cave coordinates are shared by the swimming physics, sonar and camera.
const worldWidth = 1280, worldHeight = 350;
const viewWidth = 560, viewHeight = 245;
const tau = Math.PI * 2, oxygenCapacity = 60, subRadius = 9;
const names = ['Gannet Bank', 'Iris Sound', 'Manta Rift'];
const clamp = (n, low, high) => Math.max(low, Math.min(n, high));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function reefAt(s, x) {
  const phase = s.chart * 1.8;
  return {
    top: 33 + 18 * Math.sin(x / 113 + phase) + 12 * Math.cos(x / 51 - phase) + 48 * Math.exp(-((x - 515) ** 2) / 9500),
    bottom: 279 + 36 * Math.sin(x / 150 + phase) + 12 * Math.cos(x / 66 + phase),
  };
}
export function newSoundings(chart = 0) {
  const s = { chart, x: 65, y: 145, vx: 0, vy: 0, face: 1, elapsed: 0, oxygen: oxygenCapacity, hull: 3,
    grace: 0, sonar: 0, lure: null, pingCooldown: 0, salvage: 0, taken: new Set(), bells: new Set(),
    outcome: '', note: '', cameraX: 0, cameraY: 0 };
  const offset = (chart - 1) * 28;
  s.islands = [460 + offset, 745 - offset, 1030 + offset].map((x, i) => ({
    x, y: (reefAt(s, x).top + reefAt(s, x).bottom) / 2 + 8 * Math.sin(i + chart),
    rx: 38 + i * 5, ry: 22 + (i % 2) * 9,
  }));
  function item(id, x, fromBottom, type) {
    return { id, x, y: fromBottom ? reefAt(s, x).bottom - fromBottom : reefAt(s, x).top + 35, type };
  }
  s.items = [
    item('shelf', 110, 30, 'shelf'), item('port-wreck', 305 + offset, 30, 'wreck'),
    item('bell-1', 545 + offset, 0, 'bell'), item('cable-wreck', 825 - offset, 0, 'wreck'),
    item('bell-2', 930, 30, 'bell'), item('deep-wreck', 1115 + offset, 34, 'wreck'),
    item('trench', 1225, 28, 'trench'),
  ];
  s.eel = { x: 690, y: 185 };
  s.jellies = [387 + offset, 902 - offset, 1152];
  return s;
}
export function jellyAt(s, anchor, i) {
  const bounds = reefAt(s, anchor);
  return { x: anchor + Math.cos(s.elapsed * .85 + i) * 15,
    y: bounds.top + 38 + (bounds.bottom - bounds.top - 80) * (.5 + .5 * Math.sin(s.elapsed * .75 + i * 1.7 + s.chart)) };
}
function openWater(s, x, y, radius) {
  const bounds = reefAt(s, x);
  return x >= radius && x <= worldWidth - radius && y >= bounds.top + radius && y <= bounds.bottom - radius &&
    s.islands.every(rock => ((x-rock.x)/(rock.rx+radius)) ** 2 + ((y-rock.y)/(rock.ry+radius)) ** 2 >= 1);
}
function tide(x, t, chart) {
  const center = 488 + chart * 38;
  return Math.sin(t * .75 + x / 150) * 38 * Math.exp(-((x-center) ** 2) / 7600);
}
export function swim(s, dt, dx = 0, dy = 0) {
  if (s.outcome || !dt) return;
  s.elapsed += dt; s.oxygen = Math.max(0, s.oxygen - dt);
  s.grace = Math.max(0, s.grace - dt); s.sonar = Math.max(0, s.sonar - dt);
  s.pingCooldown = Math.max(0, s.pingCooldown - dt);
  const length = Math.max(1, Math.hypot(dx, dy)), ease = 1 - Math.exp(-dt * 4.7);
  s.vx += (dx / length * 117 - s.vx) * ease;
  s.vy += (dy / length * 104 + 4 + tide(s.x, s.elapsed, s.chart) - s.vy) * ease;
  if (dx) s.face = Math.sign(dx);
  const x = s.x + s.vx * dt, y = s.y + s.vy * dt;
  if (openWater(s, x, s.y, subRadius) && (x <= 620 || s.salvage)) s.x = x;
  else {
    if (x > 620 && !s.salvage) s.note = 'Pressure gate closed. Salvage the amber wreck west of here.';
    s.vx = 0;
  }
  if (openWater(s, s.x, y, subRadius)) s.y = y;
  else s.vy = 0;

  const goal = s.sonar && s.lure ? s.lure : {
    x: 681 + 88 * Math.sin(s.elapsed * .56 + s.chart), y: 160 + 49 * Math.cos(s.elapsed * .8),
  };
  const reach = Math.min(1, (s.sonar ? 110 : 73) * dt / Math.max(1, dist(s.eel, goal)));
  const ex = s.eel.x + (goal.x - s.eel.x) * reach, ey = s.eel.y + (goal.y - s.eel.y) * reach;
  if (openWater(s, ex, s.eel.y, 3)) s.eel.x = ex;
  if (openWater(s, s.eel.x, ey, 3)) s.eel.y = ey;
  if (!s.grace && (dist(s, s.eel) < 20 || s.jellies.some((anchor, i) => dist(s, jellyAt(s, anchor, i)) < 18))) {
    s.hull--; s.grace = 2.2; s.note = 'Hull struck! Move clear while the plating discharges.';
  }
  if (s.hull <= 0) s.outcome = 'breach';
  else if (!s.oxygen) s.outcome = 'empty';
  s.cameraX = clamp(s.x - viewWidth * .4, 0, worldWidth - viewWidth);
  s.cameraY = clamp(s.y - viewHeight / 2, 0, worldHeight - viewHeight);
}

function nearby(s) { return s.items.find(item => dist(s, item) <= 35); }
export function diveAction(s, action) {
  if (s.outcome) return false;
  const item = nearby(s);
  if (action === 'ping' && s.pingCooldown <= 0) {
    s.sonar = 3.4; s.pingCooldown = 5; s.lure = { x:s.x, y:s.y };
    s.note = 'Sonar mapped the next objective. The eel heard the pulse.'; return true;
  }
  if (action === 'work' && item?.type === 'wreck' && !s.taken.has(item.id)) {
    s.taken.add(item.id); s.salvage++;
    s.note = s.salvage === 1 ? 'First spool recovered. Pressure gate open. Return to the shelf or dive deeper.' : 'Spool secured. The violet trench beacon is ready.';
    return true;
  }
  if (action === 'work' && item?.type === 'bell' && !s.bells.has(item.id)) {
    s.bells.add(item.id); s.oxygen = oxygenCapacity; s.hull = Math.min(3, s.hull + 1);
    s.note = 'Air bell used. Oxygen refilled and hull patched.'; return true;
  }
  if (action === 'beacon' && ((item?.type === 'shelf' && s.salvage >= 1) || (item?.type === 'trench' && s.salvage >= 2))) {
    s.outcome = item.type; return true;
  }
  return false;
}

function disc(ctx, x, y, radius, color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, radius, 0, tau); ctx.fill();
}
function path(ctx, points, color, filled = true, width = 1) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  if (filled) { ctx.closePath(); ctx.fillStyle = color; ctx.fill(); }
  else { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(); }
}
function drawItem(ctx, item, s) {
  const { x, y, type } = item;
  ctx.save(); ctx.translate(x, y);
  if (type === 'wreck') {
    ctx.rotate(-.16);
    path(ctx, [[-19,1],[-13,-3],[-9,-9],[0,-9],[3,-5],[17,-3],[10,7],[-13,8]], '#8b6557');
    ctx.fillStyle = '#b78c74'; ctx.fillRect(-10,-5,9,3);
    if (!s.taken.has(item.id)) {
      ctx.shadowBlur = 12; ctx.shadowColor = '#ffc875';
      ctx.fillStyle = '#ffcb7a'; ctx.fillRect(-1,-10,8,7);
      ctx.fillStyle = '#644c50'; ctx.fillRect(1,-8,4,3);
    }
  } else if (type === 'bell') {
    ctx.strokeStyle = s.bells.has(item.id) ? '#527775' : '#9df2c9'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0,3,11,Math.PI,0); ctx.lineTo(13,7); ctx.lineTo(-13,7); ctx.stroke();
    if (!s.bells.has(item.id)) for (let i=0;i<4;i++) disc(ctx, Math.sin(s.elapsed + i)*7, -8-(s.elapsed*12+i*7)%23,2,'#a8ead7');
  } else {
    const color = type === 'shelf' ? '#f5c46f' : '#d7afff';
    path(ctx,[[-10,9],[-6,5],[6,5],[10,9]], '#a7b6ac');
    path(ctx,[[0,6],[0,-15],[11,-11],[0,-5]],color,false,2);
    ctx.font = 'bold 8px monospace'; ctx.textAlign='center'; ctx.fillStyle=color;
    ctx.fillText(type === 'shelf' ? 'SHELF · 1' : 'TRENCH · 2',0,-20);
  }
  ctx.restore();
}
function paint(ctx, s) {
  if (!ctx) return;
  const t = s.elapsed, camX=s.cameraX, camY=s.cameraY;
  const water = ctx.createLinearGradient(0,0,0,viewHeight);
  water.addColorStop(0,'#1b5367'); water.addColorStop(.55,'#113a50'); water.addColorStop(1,'#0a2238');
  ctx.fillStyle=water; ctx.fillRect(0,0,viewWidth,viewHeight);
  for (let i=0;i<9;i++) {
    const x=(i*87-camX*.23+worldWidth)%700-60;
    path(ctx, [[x,-3],[x+17,-3],[x-30,158],[x-53,192]], '#78d6ce0c');
  }
  ctx.save(); ctx.translate(-camX,-camY);
  const xs = [];
  for(let x=Math.floor(camX/7)*7-7;x<camX+viewWidth+14;x+=7) xs.push(x);
  for (const [side, far, fill, rim] of [['top',0,'#163040','#37726e'], ['bottom',worldHeight,'#183640','#47817b']]) {
    const edge=xs.map(x=>[x,reefAt(s,x)[side]]);
    path(ctx, [[xs[0],far],...edge,[xs.at(-1),far]], fill);
    path(ctx, edge, rim, false, 2);
  }
  for(const rock of s.islands) {
    ctx.fillStyle='#254951'; ctx.strokeStyle='#528881'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.ellipse(rock.x,rock.y,rock.rx,rock.ry,0,0,tau); ctx.fill(); ctx.stroke();
    for(let i=0;i<5;i++) disc(ctx, rock.x+(i-2)*9, rock.y+3+Math.sin(i)*4, 1.5, '#689287');
  }
  for(let i=Math.floor(camX/22);i<Math.ceil((camX+viewWidth)/22);i++) {
    const x=i*22+5, y=reefAt(s,x).bottom;
    const h=7+(Math.sin(i*3.3+s.chart)+1)*8;
    path(ctx,[[x,y],[x+2,y-h*.4],[x+Math.sin(t*1.6+i)*4,y-h]],i%4?'#468576':'#c28684',false,2);
    if(i%4===0) disc(ctx,x+3,y-h+1,2.2,'#efaa93');
    const drift=tide(x,t,s.chart);
    const py=32+((i*37+t*(drift*.5-5))%185+185)%185;
    path(ctx,[[x,py],[x+2,py+drift*.13]],'#9ac4b17f',false);
  }
  if(!s.salvage) {
    const {top,bottom}=reefAt(s,620);
    ctx.setLineDash([4,5]);path(ctx,[[620,top],[620,bottom]],'#d5bc8a',false,2);ctx.setLineDash([]);
  }
  for (const item of s.items) drawItem(ctx,item,s);
  for (const [i,anchor] of s.jellies.entries()) {
    const {x,y}=jellyAt(s,anchor,i);
    for(let n=-2;n<=2;n++) path(ctx, [[x+n*3,y],[x+n*3+Math.sin(t*4+n)*2,y+7],[x+n*3+Math.sin(t*4+n+2)*3,y+13]], '#ce9ed2',false);
    ctx.fillStyle='#dfb0d7';ctx.beginPath();ctx.ellipse(x,y,9+Math.sin(t*4)*1.4,6,0,Math.PI,0);ctx.fill();
  }
  const eelLine=Array.from({length:15},(_,i)=>[s.eel.x-25+i*1.85,s.eel.y+Math.sin(t*6+i*.45)*3]);
  path(ctx,eelLine,s.sonar?'#e1a4a4':'#ada5d1',false,4);disc(ctx,s.eel.x+1,s.eel.y+Math.sin(t*6+6),2,'#fee6b8');
  if (s.sonar) {
    ctx.save(); ctx.globalAlpha=Math.min(1,s.sonar);ctx.strokeStyle='#8fead0';
    ctx.beginPath();ctx.arc(s.lure.x,s.lure.y,(3.4-s.sonar)*150,0,tau);ctx.stroke();ctx.restore();
  }
  ctx.save();ctx.translate(s.x,s.y);ctx.scale(s.face,1);ctx.rotate(s.vy*.0013);
  const lamp=ctx.createLinearGradient(5,0,84,0);lamp.addColorStop(0,'#fff1c154');lamp.addColorStop(1,'#fff1c100');
  path(ctx,[[7,-3],[85,-23],[85,23],[7,3]],lamp);
  path(ctx,[[-16,-5],[-10,-2],[-10,2],[-16,6]],'#bd7f51');
  ctx.fillStyle=s.grace&&Math.sin(t*19)>0?'#ffe9c9':'#edb75c';
  ctx.beginPath();ctx.ellipse(0,0,13,7,0,0,tau);ctx.fill();
  disc(ctx,5,-1,4,'#254a5a');disc(ctx,6,-2,2,'#c7fcf4');
  path(ctx,[[-8,5],[-5,9],[7,9],[10,6]],'#bdc9bc',false,1.5);
  path(ctx,[[-4,-6],[-4,-10],[2,-10]],'#b2c7ba',false,1.5);
  for(let i=0;i<4;i++) disc(ctx,-15-((t*32+i*8)%30),Math.sin(t*2+i)*3-(i*2),1.2,'#a8ded080');
  ctx.restore();ctx.restore();
  // A sonar bearing points at a real objective even if it is outside the viewport.
  if (s.sonar) {
    const target=s.salvage>=2?s.items.at(-1):s.items.filter(it=>it.type==='wreck'&&!s.taken.has(it.id)).sort((a,b)=>dist(s,a)-dist(s,b))[0];
    const x=clamp(target.x-camX,16,viewWidth-18),y=clamp(target.y-camY,27,viewHeight-16);
    ctx.strokeStyle='#c2fbce';ctx.strokeRect(x-9,y-9,18,18);ctx.fillStyle='#d2ffdb';ctx.font='9px monospace';
    ctx.fillText(target.type==='wreck'?'SPOOL':'BEACON',clamp(x-15,4,viewWidth-36),y-13);
  }
  ctx.fillStyle='#102431d9';ctx.fillRect(8,8,112,15);ctx.fillStyle='#abc8c5';ctx.font='9px monospace';ctx.fillText('O₂',13,19);
  ctx.fillStyle='#385058';ctx.fillRect(30,13,83,4);ctx.fillStyle=s.oxygen<15?'#f0a276':'#8cddc7';ctx.fillRect(30,13,83*s.oxygen/oxygenCapacity,4);
}

export default function mount(api) {
  const s=newSoundings(Math.floor(api.random()*names.length));
  const {canvas,ctx}=api.canvas(viewWidth,viewHeight);
  const directions=[['West','KeyA','ArrowLeft',-1,0],['East','KeyD','ArrowRight',1,0],['Rise','KeyW','ArrowUp',0,-1],['Dive','KeyS','ArrowDown',0,1]];
  const held=new Set(), pointers=new Map();
  let aim=null, guidance='', lastHud='';
  s.note='Hold the helm to swim. Salvage glowing wrecks, refill at green air bells and follow the trench east. Sonar shows a bearing to your next objective.';
  function act(action) {
    if (diveAction(s,action)) api.sfx?.(action==='ping'?'ping':'anchorage');
    if(s.outcome) finish();
  }
  for (const [name,slot,,dx,dy] of directions) {
    const button=api.action(name+' ({'+slot+'})',ev=>{if(!ev.detail) {s.vx+=dx*32;s.vy+=dy*32;}});
    button.style.touchAction='none';
    button.addEventListener('pointerdown', e=>{if(api.acceptsInput()){pointers.set(e.pointerId,slot);button.setPointerCapture(e.pointerId);}});
    for(const type of ['pointerup','pointercancel','lostpointercapture']) button.addEventListener(type,e=>pointers.delete(e.pointerId));
  }
  const ping=api.action('Sonar ping',()=>act('ping'));
  const work=api.action('Salvage / refill ({KeyE})',()=>act('work'),{primary:true});
  const drop=api.action('Deploy beacon ({KeyB})',()=>act('beacon'));
  function helmAim(e) {
    const rect=canvas.getBoundingClientRect();
    aim={id:e.pointerId,x:(e.clientX-rect.left)*viewWidth/rect.width,y:(e.clientY-rect.top)*viewHeight/rect.height};
  }
  canvas.style.touchAction='none';
  canvas.addEventListener('pointerdown',e=>{if(api.acceptsInput()){canvas.setPointerCapture(e.pointerId);helmAim(e);}});
  canvas.addEventListener('pointermove',e=>{if(aim?.id===e.pointerId)helmAim(e);});
  for(const type of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(type,()=>{aim=null;});
  api.onSuspend(()=>{held.clear();pointers.clear();aim=null;});
  api.onKey(e=>{
    e.preventDefault();
    if(directions.some(row=>row[1]===e.code||row[2]===e.code)) held.add(e.code);
    else if(!e.repeat) {const action={KeyE:'work',KeyP:'ping',KeyB:'beacon'}[e.code];if(action)act(action);}
  });
  api.onKeyUp(e=>held.delete(e.code));
  function finish() {
    const detail={shelf:'Shelf fallback established with one salvage spool.',trench:'Deep relay commissioned. The trench beacon is live.',
      breach:'The hull failed after repeated strikes.',empty:'The sub exhausted its oxygen supply.'};
    api.finish(s.outcome==='trench'?'complete':s.outcome==='shelf'?'partial':'failed',detail[s.outcome]);
  }
  function render() {
    const item=nearby(s);
    work.disabled=!(item?.type==='wreck'&&!s.taken.has(item.id)||item?.type==='bell'&&!s.bells.has(item.id));
    drop.disabled=!(item?.type==='shelf'&&s.salvage>=1||item?.type==='trench'&&s.salvage>=2);
    ping.disabled=s.pingCooldown>0;
    const prompt=work.disabled?(drop.disabled?'':'Deploy your survey beacon with {KeyB}.'):'Use {KeyE} to '+(item.type==='bell'?'refill oxygen.':'recover the spool.');
    const status=prompt||s.note;
    if(guidance!==status){api.setStatus(status);guidance=status;}
    const hud=names[s.chart]+' · O₂ '+Math.ceil(s.oxygen)+'s · Hull '+s.hull+'/3 · Spools '+Math.min(2,s.salvage)+'/2';
    if(lastHud!==hud){api.setHud(hud);canvas.setAttribute('aria-label',hud+'. Hold directions or drag on the water to steer.');lastHud=hud;}
    paint(ctx,s);
  }
  api.scoreFrom(()=> (Math.min(2,s.salvage)+Number(['shelf','trench'].includes(s.outcome)))/3);
  render();
  api.frame(dt=>{
    let dx=0,dy=0;
    for(const [,key,alias,x,y] of directions) if(held.has(key)||held.has(alias)||[...pointers.values()].includes(key)){dx+=x;dy+=y;}
    if(aim && !dx && !dy){dx=clamp((aim.x+s.cameraX-s.x)/28,-1,1);dy=clamp((aim.y+s.cameraY-s.y)/28,-1,1);}
    const hull=s.hull;
    swim(s,dt,dx,dy);
    if(s.hull<hull && !s.outcome) api.sfx?.('lifeLost');
    render();
    if(s.outcome)finish();
  });
}
