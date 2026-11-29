// Distance and airborne height use world pixels. Changes of slope do not change jump clearance.
const width = 456, height = 222, anchor = 83, speed = 126, gravity = 328;
const courses = [
  { name: 'Solar viaduct', sky: '#264364', dusk: '#f4a272', far: '#735774', deck: '#3d6975', neon: '#ffcf86' },
  { name: 'Rain exchange', sky: '#122d48', dusk: '#97cabf', far: '#3f657b', deck: '#325a71', neon: '#88ffe0' },
  { name: 'Polar relay', sky: '#1c2147', dusk: '#ccaacb', far: '#625f90', deck: '#4c5277', neon: '#c7b4ff' },
];
export function startRollout(random = Math.random) {
  const theme = Math.floor(random() * courses.length);
  const length = Math.floor(2040 + random()*530), gap = Math.round(length*(.36 + random()*.15));
  const hazards = [{ x: Math.round(length*.72), cleared: false, resolved: false, drone: random() < .5 }];
  if (random() < .6) hazards.unshift({ x: Math.round(length*.2), cleared: false, resolved: false, drone: !hazards[0].drone });
  return { phase:'ready', theme, length, gap, span: 58 + Math.floor(random()*21), slope: random()*6,
    hazards, x:0, z:0, vz:0, time:0, launchedAt:0, stunt:false, spin:0, leapDone:false,
    stuntDone:false, dodge:0, rest:0, hits:0, message:'Wait for the striped takeoff marker.' };
}
export function jumpRollout(s) {
  if (s.phase !== 'run' || s.z > 0 || s.vz > 0) return false;
  s.launchedAt = s.x; s.vz = 166; s.z = .01; s.stunt = false; s.spin = 0;
  return true;
}
export function stuntRollout(s) {
  if (s.phase !== 'run' || s.z < 10 || s.stunt) return false;
  s.stunt = true;
  return true;
}
export function dodgeRollout(s) {
  if (s.phase !== 'run' || s.rest > 0 || s.z > 0) return false;
  s.dodge = .56; s.rest = 1.25;
  return true;
}
export function rolloutScore(s) {
  return (Number(s.leapDone) + Number(s.stuntDone) + s.hazards.filter(h => h.cleared).length/s.hazards.length)/3;
}
export function stepRollout(s, dt) {
  if (s.phase !== 'run') return;
  for (let remaining = dt; remaining > 1e-7 && s.phase === 'run';) {
    const step = Math.min(remaining,1/90);
    remaining -= step;
    const prev = s.x;
    s.x += speed * step; s.time += step;
    s.dodge = Math.max(0,s.dodge-step); s.rest = Math.max(0,s.rest-step);
    if (s.vz || s.z > 0) {
      s.vz -= gravity*step; s.z += s.vz*step;
      if (s.stunt) s.spin = Math.min(1,s.spin + step/.37);
      if (s.z <= 0) {
        s.z = 0; s.vz = 0;
        if (s.launchedAt < s.gap && s.x >= s.gap+s.span && !s.leapDone) {
          s.leapDone = true; s.stuntDone = s.spin >= 1;
          s.message = s.stuntDone ? 'Clean landing. Stunt confirmed.' : 'Gap cleared. The flip needs more airtime.';
        }
      }
    }
    if (s.x > s.gap && s.x < s.gap+s.span && s.z <= 0) {
      s.phase = 'failed'; s.message = 'Missed the landing rail.'; break;
    }
    for (const h of s.hazards) {
      if (prev < h.x && s.x >= h.x && !h.resolved) {
        h.resolved = true; h.cleared = s.dodge > 0;
        if (!h.cleared) s.hits++;
        s.message = h.cleared ? 'Clean weave.' : 'Glancing hit. The courier shell held.';
      }
    }
    if (s.x >= s.length) { s.phase = rolloutScore(s) >= 1 ? 'complete' : 'partial'; s.message = 'Delivery received at the ground host.'; }
  }
}
function groundAt(s, x) {
  return 161 + Math.sin(x/176+s.slope)*9 + Math.sin(x/81+s.slope)*3;
}
export function drawRollout(ctx,s) {
  const c = courses[s.theme], view = s.x-anchor;
  const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h);};
  function shape(points,color) {
    ctx.fillStyle=color;ctx.beginPath();
    for (const [i,[x,y]] of points.entries()) i ? ctx.lineTo(x,y) : ctx.moveTo(x,y);
    ctx.closePath();ctx.fill();
  }
  function disc(x,y,r,color) { ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill(); }
  function text(str,x,y,tint,size=9) {ctx.fillStyle=tint;ctx.font='bold '+size+'px monospace';ctx.fillText(str,x,y);}
  const sky=ctx.createLinearGradient(0,0,0,height);sky.addColorStop(0,c.sky);sky.addColorStop(.88,c.dusk);
  ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
  for (let i=0;i<22;i++) rect((i*91+9000-view*.03)%490-12,17+(i*31)%68,2,1,'#dfcfba');
  disc(342-view*.025,69,s.theme===1?18:24,c.neon);
  for(let i=0;i<7;i++) rect(306-view*.025,63+i*4,66,1+i/4,c.dusk);
  for(let layer=0;layer<2;layer++) {
    const spacing=layer?51:68, drift=view*(layer?.32:.13), tint=layer?c.deck:c.far;
    for(let n=Math.floor(drift/spacing)-1;n<Math.ceil((drift+width)/spacing)+1;n++){
      const x=n*spacing-drift, r=(Math.abs(n*47+s.theme*13)%53), top=103+r*.65-layer*7;
      if (s.theme===2) shape([[x-17,166],[x+spacing*.4,top-18],[x+spacing+15,166]],tint);
      else {
        rect(x,top,spacing-5,100,tint);rect(x+5,top-4,spacing-17,5,tint);
        if ((n%3)===0) {rect(x+12,top-21,2,18,tint);rect(x+11,top-23,4,2,c.neon);}
        for(let k=6;k<spacing-8;k+=9) for(let y=top+7;y<157;y+=11) if((k+y+n)%4>1) rect(x+k,y,4,2,c.dusk);
      }
    }
  }
  for(let px=0;px<=width;px+=3) {
    const x=view+px;
    if(x>=s.gap && x<=s.gap+s.span) continue;
    const y=groundAt(s,x);
    rect(px,y,3,height-y,'#1a3148');rect(px,y,3,3,c.neon);rect(px,y+3,3,12,c.deck);
    if((x+10000)%45<8) rect(px,y+17,3,27,c.deck);
    if(x>s.gap-44 && x<s.gap && Math.floor(x/6)%2) rect(px,y-2,3,3,'#fff4cb');
  }
  const launch=s.gap-view;
  if(launch>-35 && launch<width+80) {
    const y=groundAt(s,s.gap)-10; text('JUMP + FLIP',launch-65,y-37,'#fff0b5');
    for(let i=0;i<3;i++) shape([[launch-32+i*9,y],[launch-26+i*9,y-5],[launch-32+i*9,y-10]],c.neon);
    rect(launch+s.span,groundAt(s,s.gap+s.span)-23,2,23,'#92f6bd');rect(launch+s.span+2,groundAt(s,s.gap+s.span)-23,9,5,'#a9f1c0');
  }
  for(const h of s.hazards) {
    const x=h.x-view,y=groundAt(s,h.x);
    if(x<-30||x>width+35) continue;
    text('WEAVE',x-14,y-35,c.neon);
    if (h.drone) {
      const fy=y-12+Math.sin(s.time*7)*1.5;
      shape([[x-12,fy-4],[x+8,fy-6],[x+15,fy],[x+6,fy+3],[x-10,fy+2]],'#3c3248');rect(x-9,fy-2,13,2,'#ff9d9c');
      rect(x-13,fy-7,12,1,'#d7e4d7');rect(x+4,fy-9,13,1,'#d7e4d7');
    } else {
      rect(x-8,y-17,16,17,'#684353');rect(x-10,y-18,20,4,'#ffd196');
      for(let i=0;i<3;i++) rect(x-7+i*5,y-10+i%2,3,5,'#ef927d');
    }
  }
  const fx=s.length-view,fy=groundAt(s,s.length);
  if(fx<width+10) {rect(fx,fy-49,4,49,'#e4f3d5');rect(fx+4,fy-49,29,15,c.neon);text('END',fx+7,fy-38,'#273b46');}
  const ground=groundAt(s,s.x), offset=s.dodge>0?Math.sin(Math.PI*s.dodge/.56)*10:0;
  const by=ground-11-s.z-offset;
  ctx.save(); ctx.globalAlpha=.4;disc(anchor,ground-2,7,'#14283c');ctx.restore();
  for(let i=0;i<3;i++) rect(anchor-15-i*7,by-4+i*4,13-i*3,2,i===0?c.neon:c.deck);
  disc(anchor,by,12,'#132c40');disc(anchor,by,10,'#a7d1dc');disc(anchor,by,8,'#45768a');
  ctx.save();ctx.translate(anchor,by);ctx.rotate(s.x*.08 + s.spin*2*Math.PI);
  for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);rect(6,-2,4,3,'#e4f7f0');}ctx.restore();
  ctx.save();ctx.translate(anchor,by);ctx.rotate(s.spin*Math.PI*2);
  rect(-4,-6,13,6,'#163143');rect(1,-5,3,3,'#9ffff0');rect(6,-5,2,3,'#9ffff0');
  rect(0,3,5,2,c.neon);ctx.restore();
  rect(12,12,134,23,'#193145');text(c.name.toUpperCase(),18,26,'#d9f5ef',10);
  rect(width-103,16,90,4,'#39546b');rect(width-103,16,90*Math.min(1,s.x/s.length),4,c.neon);
}
export default function mount(api) {
  const s=startRollout(api.random), {canvas,ctx}=api.canvas(width,height);
  const es=api.language==='es';
  canvas.setAttribute('aria-label', es?'Pista de mensajería con una rampa y obstáculos':'Robot courier course with a takeoff stripe, landing flag and marked hazards');
  api.scoreFrom(()=>rolloutScore(s));
  const start=api.action(es?'Iniciar carrera':'Start run',()=>{
    s.phase='run';start.disabled=true;api.sfx?.('jump');api.stage.focus({preventScroll:true});
  },{primary:true});
  const play=(action,cue)=>{if(action(s))api.sfx?.(cue);};
  api.action(es?'Saltar':'Jump',()=>play(jumpRollout,'jump'));
  api.action(es?'Pirueta':'Flip',()=>play(stuntRollout,'flip'));
  api.action(es?'Esquivar':'Weave',()=>play(dodgeRollout,'dodge'));
  api.onKey(e=>{
    const input={Space:[jumpRollout,'jump'],KeyW:[jumpRollout,'jump'],KeyK:[stuntRollout,'flip'],KeyS:[dodgeRollout,'dodge'],ArrowDown:[dodgeRollout,'dodge']}[e.code];
    if (input) {e.preventDefault();if(!e.repeat)play(...input);}
  });
  api.setStatus(es?'Espacio salta en la franja, K hace una pirueta en el aire y S esquiva los obstáculos.':'Space jumps at the stripe. K flips in midair. S weaves past a drone or barricade.');
  drawRollout(ctx,s);
  api.frame(dt=>{
    const hits=s.hits;
    stepRollout(s,dt); if(s.hits>hits) api.sfx?.('damage');
    drawRollout(ctx,s);
    api.setHud(`${courses[s.theme].name} · ${Math.floor(s.x/10)}/${Math.ceil(s.length/10)} m · ${Math.round(rolloutScore(s)*100)}%`);
    if(!['ready','run'].includes(s.phase)) api.finish(s.phase,s.message);
  });
}
