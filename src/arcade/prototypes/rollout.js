// Distance and airborne height use world pixels. Changes of slope do not change jump clearance.
const width = 456, height = 222, anchor = 99, gravity = 480;
const tau = Math.PI * 2;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const courses = [
  { name: 'Solar viaduct', sky: '#264364', dusk: '#f4a272', far: '#735774', deck: '#3d6975', neon: '#ffcf86' },
  { name: 'Rain exchange', sky: '#122d48', dusk: '#97cabf', far: '#3f657b', deck: '#325a71', neon: '#88ffe0' },
  { name: 'Polar relay', sky: '#1c2147', dusk: '#ccaacb', far: '#625f90', deck: '#4c5277', neon: '#c7b4ff' },
];
const routes = [
  ['barrier','loop','gap','drone','gap','loop','barrier'],
  ['gap','drone','loop','barrier','gap','drone','loop'],
  ['drone','gap','loop','gap','barrier','loop','drone'],
  ['loop','barrier','gap','drone','loop','gap','barrier'],
];

export function startRollout(random = Math.random) {
  const integer = (min,max) => min + Math.floor(random()*(max-min+1));
  const theme = integer(0,courses.length-1);
  const route = routes[integer(0,routes.length-1)];
  const loops = [], gaps = [], hazards = [], hills = [];
  let station = 0, offset = 0;
  for (const kind of route) {
    const runup = integer(385,520);
    const crest = station - offset + runup*.42;
    hills.push({center:crest, radius:integer(52,116), height:integer(15,33)*(random()<.35 ? -1 : 1)});
    station += runup;
    const world = station-offset;
    if (kind === 'loop') {
      const corkscrew = loops.length === 1;
      const radius = integer(36,53), span = corkscrew ? integer(194,233) : integer(31,49);
      const arc = corkscrew ? Math.hypot(span, tau * radius) : tau * radius;
      loops.push({at:station, world, radius, span, arc, corkscrew, passed:false, engaged:false, banked:false});
      station += arc; offset += arc-span;
    } else if (kind === 'gap') {
      const span = integer(72,110);
      gaps.push({at:station,world,span,landed:false,flipped:false});
      station += span;
    } else hazards.push({x:station, world, drone:kind==='drone', cleared:false, resolved:false});
  }
  return {phase:'ready',theme,loops,gaps,hazards,hills,length:station+310, slope:random()*tau,lives:3,flash:0,
    x:0,z:0,vz:0,speed:207,time:0,launchedAt:0,stunt:false,spin:0,dodge:0,rest:0,hits:0,
    message:'Tuck over the blue induction pads to take the loops.'};
}

function groundAt(s,x) {
  let y=161+Math.sin(x/174+s.slope)*6;
  for (const hill of s.hills) {
    const d=(x-hill.center)/hill.radius;
    if (Math.abs(d)<1) y-=hill.height*(1+Math.cos(Math.PI*d))*.5;
  }
  return y;
}

// Project a full turn of the helix around its forward axis. The varying depth
// also scales the courier and the twin rails as they cross the near and far side.
function loopPosition(s, loop, t) {
  const a=t*tau, base=loop.world+loop.span*t;
  const depth = loop.corkscrew ? Math.sin(a) : 0;
  return {x:base + loop.radius*Math.sin(a)*(loop.corkscrew ? 1.15 : 1),
    y:groundAt(s,base)-loop.radius*(1-Math.cos(a)),angle:-a, depth, loop};
}
// Station always increases. On a loop, the car's world X reverses on the upper rail.
export function courierPosition(s,station=s.x) {
  let offset=0;
  for (const loop of s.loops) {
    if (station<loop.at) break;
    if (station<loop.at+loop.arc) {
      const t=(station-loop.at)/loop.arc, base=loop.world+loop.span*t;
      if (loop.engaged) return loopPosition(s,loop,t);
      return {x:base, y:groundAt(s,base), angle:0, loop:null, bypass:loop};
    }
    offset+=loop.arc-loop.span;
  }
  const x=station-offset;
  return {x, y:groundAt(s,x), angle:Math.atan2(groundAt(s,x+2)-groundAt(s,x-2),4),loop:null};
}
export function jumpRollout(s) {
  if (s.phase!=='run'||s.z>0||courierPosition(s).loop) return false;
  s.launchedAt=s.x; s.vz=209; s.z=.01; s.stunt=false; s.spin=0; return true;
}
export function stuntRollout(s) {
  if(s.phase!=='run') return false;
  const { loop } = courierPosition(s);
  if (loop?.corkscrew) {
    const turn = (s.x - loop.at) / loop.arc;
    if (loop.banked || turn < .22 || turn > .62) return false;
    loop.banked = true;
    s.speed = Math.min(375, s.speed + 38);
    s.message = 'Bank locked. Corkscrew stabilised.';
    return true;
  }
  if(s.z<9||s.stunt) return false;
  s.stunt=true; return true;
}
export function dodgeRollout(s) {
  if(s.phase!=='run'||s.rest>0||s.z>0||courierPosition(s).loop) return false;
  s.dodge=.40; s.rest=.76;
  const pad=s.loops.find(l=>l.at>s.x && l.at-s.x<=128);
  if (pad) {pad.armed=true; s.speed=Math.min(370,s.speed+66); s.message='Induction rail charged.';}
  return true;
}
export function rolloutScore(s) {
  return (s.gaps.filter(g=>g.landed).length/s.gaps.length + s.gaps.filter(g=>g.flipped).length/s.gaps.length +
    s.loops.filter(l=>l.passed && l.engaged && (!l.corkscrew || l.banked)).length/s.loops.length + s.hazards.filter(h=>h.cleared).length/s.hazards.length)/4;
}
export function stepRollout(s,dt) {
  for(let remaining=dt;remaining>1e-7 && s.phase==='run';) {
    const step=Math.min(remaining,1/120); remaining-=step;
    const prev=s.x, pose=courierPosition(s);
    // Gravity robs momentum on the climb and returns it on the descent.
    const pull=pose.loop ? 120*Math.sin(pose.angle) : s.z>0 ? 0 : 94*Math.sin(pose.angle);
    s.speed=clamp(s.speed+step*((272-s.speed)*.73+pull),196,375);
    s.x+=s.speed*step*(pose.bypass ? pose.bypass.arc/pose.bypass.span : 1); s.time+=step;
    s.flash=Math.max(0,s.flash-step);
    s.dodge=Math.max(0,s.dodge-step);s.rest=Math.max(0,s.rest-step);
    for (const loop of s.loops) {
      if(prev<loop.at && s.x>=loop.at) {
        loop.engaged=Boolean(loop.armed && !s.z);
        if (!loop.engaged) {
          // The service rail crosses the chord directly and rejoins after the loop.
          loop.passed=true;
          s.message='Service rail. Tuck on the striped blue pad to ride the crown.';
        }
      }
      if (loop.engaged && !loop.passed && s.x>=loop.at+loop.arc) {
        loop.passed=true;
        if (loop.corkscrew && !loop.banked) {
          s.speed = 196; s.message='Wide exit. Flip on the gold band to bank the corkscrew.';
        } else {
          s.speed=Math.min(375,s.speed+30);s.message='Loop linked. Exit boost!';
        }
      }
    }
    if (s.z>0) {
      s.vz-=gravity*step;s.z+=s.vz*step;
      if(s.stunt) s.spin=Math.min(1,s.spin+step/.38);
      if(s.z<=0) {
        s.z=0;s.vz=0;
        const gap=s.gaps.find(g=>!g.landed && s.launchedAt<=g.at && s.x>=g.at+g.span);
        if(gap) {gap.landed=true;gap.flipped=s.spin>=1;s.message=gap.flipped?'Flip landed.':'Clean jump.';}
      }
    }
    const missed = !s.z && s.gaps.find(g=>s.x>g.at && s.x<g.at+g.span);
    if (missed) {
      s.hits++; s.lives--; s.flash=.65;
      if (!s.lives) {s.phase='failed'; s.message='The last shell missed the rail.'; break;}
      s.x=missed.at-100; s.speed=210; s.dodge=0; s.stunt=false; s.spin=0;
      s.message='Lost a shell. Jump from the striped approach.'; continue;
    }
    for(const h of s.hazards) if(!h.resolved && s.x>=h.x) {
      h.resolved=true;h.cleared=s.dodge>0 || (!h.drone && s.z>20);
      if(!h.cleared) {
        s.hits++; s.lives--; s.flash=.65; s.speed=196;
        if (!s.lives) {s.phase='failed'; s.message='Last courier shell lost.'; break;}
      }
      s.message=h.cleared?'Clear.':'Shell lost. Rebuilding momentum.';
    }
    if(s.x>=s.length) {s.phase=rolloutScore(s)>=1?'complete':'partial';s.message='Courier parcel delivered.';}
  }
}
export function drawRollout(ctx,s, flipLabel='E') {
  const pose=courierPosition(s), c=courses[s.theme];
  const view=pose.loop ? pose.loop.world-anchor+(s.x-pose.loop.at)*pose.loop.span/pose.loop.arc : pose.x-anchor;
  const rider=pose.x-view;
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
    if(s.gaps.some(g=>x>=g.world && x<=g.world+g.span)) continue;
    const y=groundAt(s,x);
    rect(px,y,3,height-y,'#1a3148');rect(px,y,3,3,c.neon);rect(px,y+3,3,12,c.deck);
    if((x+10000)%45<8) rect(px,y+17,3,27,c.deck);
    if(s.gaps.some(g=>x>g.world-64 && x<g.world) && Math.floor(x/8)%2) rect(px,y-2,3,3,'#fff4cb');
  }
  for (const g of s.gaps) {
    const launch=g.world-view;
    if(launch<-g.span-20 || launch>width+85) continue;
    const y=groundAt(s,g.world)-10;text('JUMP + FLIP',launch-69,y-34,'#fff0b5');
    for(let i=0;i<3;i++) shape([[launch-32+i*9,y],[launch-26+i*9,y-5],[launch-32+i*9,y-10]],c.neon);
    rect(launch+g.span,groundAt(s,g.world+g.span)-23,2,23,'#92f6bd');rect(launch+g.span+2,groundAt(s,g.world+g.span)-23,9,5,'#a9f1c0');
  }
  for(const loop of s.loops) {
    const x=loop.world-view;
    if(x < -loop.span-75 || x>width+145) continue;
    const start=groundAt(s,loop.world);
    for(let i=10;i<=122;i+=9) rect(x-i,groundAt(s,loop.world-i)-2,5,4,'#71eaff');
    text(loop.corkscrew ? 'TUCK / CORKSCREW' : 'TUCK / LOOP',x-118,start-22,'#b6fbff');
    const vertices=[];
    for(let i=0;i<=58;i++) {
      const p=loopPosition(s,loop,i/58);
      vertices.push([p.x-view,p.y,p.depth]);
    }
    if (loop.corkscrew) {
      // The second rail swaps sides each half-turn. The gold track section
      // above the rider is the same banking window checked by stuntRollout.
      const secondRail = vertices.map(([vx,vy],i)=>{
        const a=i/58*tau, join=Math.min(1,i/5,(58-i)/5);
        const dx=1.15*loop.radius*(Math.sin(a+.64)-Math.sin(a));
        const dy=loop.radius*(Math.cos(a+.64)-Math.cos(a));
        return [vx+dx*join,vy+dy*join];
      });
      const ties = (first,last,colour,weight) => {
        ctx.lineWidth=weight;ctx.strokeStyle=colour;ctx.beginPath();
        for(let i=first;i<=last;i+=3) {
          const [x1,y1]=vertices[i], [x2,y2]=secondRail[i];
          ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);
        }
        ctx.stroke();
      };
      for (const i of [19,39]) {
        const [vx,vy]=secondRail[i], foot=groundAt(s,vx+view);
        shape([[vx-3,vy],[vx+3,vy],[vx+9,foot],[vx+3,foot]],'#334961');
        rect(vx,foot-3,13,3,'#5f6e87');
      }
      ctx.beginPath();ctx.lineWidth=5;ctx.strokeStyle='#987fa7';
      secondRail.forEach(([vx,vy],i)=>i?ctx.lineTo(vx,vy):ctx.moveTo(vx,vy));ctx.stroke();
      ties(30,57,'#59667e',2);
      ties(0,29,'#ceacd0',3);
    }
    ctx.lineJoin='round';
    for(const [line,color] of [[9,'#16283b'],[5,c.deck],[2,loop.armed?'#fff6b3':'#75f0ed']]) {
      ctx.lineWidth=line;ctx.strokeStyle=color;ctx.beginPath();
      vertices.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.stroke();
    }
    const [topX,topY]=vertices[29];
    if (loop.corkscrew) {
      ctx.beginPath();ctx.lineWidth=3;ctx.strokeStyle=loop.banked?'#88f2b8':'#ffcd78';
      vertices.slice(13,37).forEach(([vx,vy],i)=>i?ctx.lineTo(vx,vy):ctx.moveTo(vx,vy));ctx.stroke();
      text(loop.banked?'LOCKED':'FLIP · '+flipLabel,topX-20,topY-11,ctx.strokeStyle,10);
    } else rect(topX-8,topY-6,16,3,'#f2d489');
  }
  for(const h of s.hazards) {
    const x=h.world-view,y=groundAt(s,h.world);
    if(x<-30||x>width+35) continue;
    text(h.drone?'WEAVE':'WEAVE / JUMP',x-22,y-35,c.neon);
    if (h.drone) {
      const fy=y-12+Math.sin(s.time*7)*1.5;
      shape([[x-12,fy-4],[x+8,fy-6],[x+15,fy],[x+6,fy+3],[x-10,fy+2]],'#3c3248');rect(x-9,fy-2,13,2,'#ff9d9c');
      rect(x-13,fy-7,12,1,'#d7e4d7');rect(x+4,fy-9,13,1,'#d7e4d7');
    } else {
      rect(x-8,y-17,16,17,'#684353');rect(x-10,y-18,20,4,'#ffd196');
      for(let i=0;i<3;i++) rect(x-7+i*5,y-10+i%2,3,5,'#ef927d');
    }
  }
  const finish=courierPosition(s,s.length),fx=finish.x-view,fy=finish.y;
  if(fx<width+10) {rect(fx,fy-49,4,49,'#e4f3d5');rect(fx+4,fy-49,29,15,c.neon);text('END',fx+7,fy-38,'#273b46');}
  const ground=pose.y, offset=s.dodge>0 ? -Math.sin(Math.PI*s.dodge/.4)*4 : 0;
  const by=ground-11*Math.cos(pose.angle)-s.z-offset;
  ctx.save(); ctx.globalAlpha=.4;disc(rider,ground-2,7,'#14283c');ctx.restore();
  for(let i=0;i<3;i++) rect(rider-15-i*7,by-4+i*4,13-i*3,2,i===0?c.neon:c.deck);
  const size=1+(pose.depth??0)*.16;
  ctx.save();ctx.translate(rider,by);ctx.scale(size,size);ctx.translate(-rider,-by);
  disc(rider,by,12,'#132c40');disc(rider,by,10,s.flash>0?'#ff8e76':'#a7d1dc');disc(rider,by,8,'#45768a');
  ctx.save();ctx.translate(rider,by);ctx.rotate(s.x*.08 + s.spin*2*Math.PI);
  for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);rect(6,-2,4,3,'#e4f7f0');}ctx.restore();
  ctx.save();ctx.translate(rider,by);ctx.rotate(pose.angle+s.spin*Math.PI*2);
  rect(-4,-6,13,6,'#163143');rect(1,-5,3,3,'#9ffff0');rect(6,-5,2,3,'#9ffff0');
  rect(0,3,5,2,c.neon);ctx.restore();ctx.restore();
  rect(12,12,134,23,'#193145');text(c.name.toUpperCase(),18,26,'#d9f5ef',10);
  for(let i=0;i<3;i++) disc(165+13*i,22,5,i<s.lives?'#ffcf95':'#4a576b');
  rect(width-103,16,90,4,'#39546b');rect(width-103,16,90*Math.min(1,s.x/s.length),4,c.neon);
}
export default function mount(api) {
  const s=startRollout(api.random), {canvas,ctx}=api.canvas(width,height);
  const es=api.language?.startsWith('es');
  canvas.setAttribute('aria-label', es?'Pista con rampas de salto, una vuelta vertical y una espiral':'Courier course with takeoff stripes, a vertical loop and a twisting corkscrew with a gold banking marker');
  api.scoreFrom(()=>rolloutScore(s));
  const start=api.action(es?'Iniciar carrera':'Start run',()=>{
    s.phase='run';start.disabled=true;api.sfx?.('jump');api.stage.focus({preventScroll:true});
  },{primary:true});
  const play=(action,cue)=>{if(action(s))api.sfx?.(cue);};
  api.action(es?'Saltar':'Jump',()=>play(jumpRollout,'jump'));
  api.action(es?'Pirueta':'Flip',()=>play(stuntRollout,'flip'));
  api.action(es?'Esquivar / cargar':'Weave / charge',()=>play(dodgeRollout,'dodge'));
  api.onKey(e=>{
    const input={Space:[jumpRollout,'jump'],KeyW:[jumpRollout,'jump'],KeyK:[stuntRollout,'flip'],KeyS:[dodgeRollout,'dodge'],ArrowDown:[dodgeRollout,'dodge']}[e.code];
    if (input) {e.preventDefault();if(!e.repeat)play(...input);}
  });
  api.setStatus(es ? `Salta con {Space}. Usa {KeyS} para esquivar o cargar una plataforma azul. Haz una pirueta con {KeyK} en el aire y en el tramo dorado de la espiral. Tienes tres vidas.` :
    `{Space} jumps. {KeyS} weaves or charges a blue pad. Flip with {KeyK} in midair and on the gold section of the corkscrew. Three shells for the delivery.`);
  drawRollout(ctx,s,api.keyLabel?.('KeyK') ?? 'E');
  api.frame(dt=>{
    const hits=s.hits;
    stepRollout(s,dt); if(s.hits>hits) api.sfx?.('damage');
    drawRollout(ctx,s,api.keyLabel?.('KeyK') ?? 'E');
    api.setHud(`${courses[s.theme].name} · ${Math.round(s.speed/3)} km/h · ${Math.floor(s.x/10)}/${Math.ceil(s.length/10)} m · ${Math.round(rolloutScore(s)*100)}% · ${es ? 'Vidas' : 'Lives'} ${s.lives}/3`);
    if(!['ready','run'].includes(s.phase)) api.finish(s.phase,s.message,{gameOver: !s.lives});
  });
}
