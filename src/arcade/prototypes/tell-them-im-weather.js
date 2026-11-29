import { broadcastStyles, chordAtBeat, accompaniment } from './broadcast-harmony.js';
import { WEATHER_BPM } from '../tempo.js';

const fronts = ['Marine layer','Crosswind','Squall line','Electrical storm'];
const keys = 'ASDF';
const bands = ['Wind', 'Rain', 'Cloud', 'Bolt'];
const bandsEs = ['Viento', 'Lluvia', 'Nubes', 'Rayos'];
const colors = ['#72efbe','#82d9ff','#ffd985','#ed9ddd'];
const beat = 60 / WEATHER_BPM, leadIn = 4 * beat;
const hitWindow = .15, chordSpread = .11, settle = .035;
const width = 560, height = 310, horizon = 70, receptor = 252;
function chartFor(style, rotation) {
  return style.chords.flatMap((chord,bar) => style.patterns[bar%style.patterns.length].map(([offset,shape])=>({
    time:leadIn+(bar*style.meter+offset)*beat,
    lanes:[...shape].map(symbol=>(keys.indexOf(symbol)+rotation)%4).sort((a,b)=>a-b),chord,
  })));
}
export const broadcastChart=chartFor(broadcastStyles[0],0);
export const broadcastEnd=leadIn+broadcastStyles[0].beats*beat+.3;

export function newBroadcast(rotation = 0, styleIndex = 0) {
  const style=broadcastStyles[styleIndex], chart=chartFor(style,rotation);
  return { chart, style, end:leadIn+style.beats*beat+.3, labels:keys.split(''), running:false,
    time:0,cursor:0,held:new Set(),attempt:null,hits:0,perfect:0,combo:0,best:0,noise:0,misses:0,flash:null };
}

function judge(state, text, note, hit = false, perfect = false) {
  state.flash = { text, time: state.time, lanes: note?.lanes ?? [], hit };
  if (hit) {
    state.hits++;
    if (perfect) state.perfect++;
    state.combo++;
    state.best = Math.max(state.best, state.combo);
  } else {
    state.combo = 0;
    state.misses++;
  }
  state.attempt = null;
  state.cursor++;
}

export function advanceBroadcast(state, dt) {
  if (!state.running) return;
  state.time = Math.min(state.end, state.time + dt);
  while (state.cursor < state.chart.length) {
    const note = state.chart[state.cursor], attempt = state.attempt;
    if (attempt?.complete != null && state.time >= attempt.complete + settle) {
      const perfect = attempt.error <= .055;
      judge(state, perfect ? 'Perfect' : 'On air', note, true, perfect);
    } else if (state.time > note.time + hitWindow && attempt?.complete == null) {
      judge(state, attempt ? 'Split chord' : 'Miss', note);
    } else break;
  }
}

export function pressBand(state, lane) {
  if (!state.running || state.held.has(lane)) return;
  state.held.add(lane);
  if (state.time < leadIn - hitWindow || state.cursor >= state.chart.length) return;
  const note = state.chart[state.cursor], offset = Math.abs(note.time - state.time);
  if (offset > hitWindow && state.attempt?.complete == null) {
    state.noise++;
    state.combo = 0;
    state.flash = { text: 'Static', time: state.time, lanes: [lane], hit: false };
    return;
  }
  const attempt = state.attempt ??= { first: state.time, pressed: new Set(), error: 0, complete: null };
  if (!note.lanes.includes(lane) || state.time - attempt.first > chordSpread || attempt.pressed.has(lane)) {
    judge(state, 'Crossed signal', note);
    return;
  }
  attempt.pressed.add(lane);
  attempt.error = Math.max(attempt.error, offset);
  if (attempt.pressed.size === note.lanes.length) {
    if (!note.lanes.every(band => state.held.has(band))) { judge(state, 'Split chord', note); return; }
    attempt.complete = state.time;
  }
}

export function releaseBand(state, lane) {
  state.held.delete(lane);
}

export function reception(state) {
  const accuracy = Math.max(0, (state.hits - .5 * state.noise) / state.chart.length);
  return accuracy >= .8 ? 'complete' : accuracy >= .4 ? 'partial' : 'failed';
}

function path(ctx, points, color, width = 1, fill = false) {
  ctx.beginPath();
  points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  if (fill) { ctx.closePath(); ctx.fillStyle=color; ctx.fill(); }
  else { ctx.strokeStyle=color; ctx.lineWidth=width; ctx.stroke(); }
}
function label(ctx, text, x, y, size, color, align = 'left') {
  ctx.textAlign=align; ctx.fillStyle=color; ctx.font='bold '+size+'px ui-monospace,monospace';
  ctx.fillText(text,x,y);
}
function laneX(lane, y) {
  const span = 15 + (y-horizon)/(receptor-horizon)*98;
  return width/2 + (lane-1.5)*span;
}
function symbol(ctx, lane, x, y, radius, color) {
  // The square, diamond, triangle and circle keep every lane legible in monochrome.
  ctx.fillStyle=color;
  if (lane === 0) ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
  if (lane === 1) path(ctx,[[x,y-radius*1.2],[x+radius,y],[x,y+radius*1.2],[x-radius,y]],color,1,true);
  if (lane === 2) path(ctx,[[x,y-radius*1.2],[x+radius*1.2,y+radius],[x-radius*1.2,y+radius]],color,1,true);
  if (lane === 3) { ctx.beginPath();ctx.arc(x,y,radius,0,2*Math.PI);ctx.fill(); }
}
export function drawStation(ctx, s) {
  const t = s.time, section = Math.min(3, Math.max(0, Math.floor((t-leadIn)/(s.style.beats*beat/4))));
  const sky = ctx.createLinearGradient(0,0,0,height);
  sky.addColorStop(0,'#121c37'); sky.addColorStop(.43,s.style.colour); sky.addColorStop(.44,'#122931'); sky.addColorStop(1,'#0e1726');
  ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
  if (section <= 1) {
    // Low fog lifts into ribbons of fast, curling wind as the front moves inland.
    for (let i = 0; i < 10; i++) {
      const x = (i * 73 + t * (section ? 31 : 9)) % (width + 60) - 45;
      const y = 48 + (i * 29) % 67;
      ctx.strokeStyle = section ? '#718897' : '#506472';
      ctx.lineWidth = section ? 1 : 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x+13,y-4,x+24,y+2,x+37,y-2);
      if (section && i % 3 === 0) ctx.bezierCurveTo(x+49,y-6,x+40,y-16,x+36,y-9);
      ctx.stroke();
    }
  } else {
    for (let i = 0; i < 56; i++) {
      const x = (i*103 + t*(section+1)*13) % width;
      const y = 11 + (i*67+t*(section+1)*44)%114;
      path(ctx, [[x,y],[x-3-section,y+6+section]], '#527380');
    }
    if (section === 3) {
      // A distant fork fades slowly behind the ridge, once per measure.
      const age = (t - leadIn) % (s.style.meter * beat);
      if (age < .45) {
        const x = Math.floor(t / (s.style.meter * beat)) % 2 ? 94 : 410;
        ctx.save();ctx.globalAlpha = .6 * (1 - age / .45);
        path(ctx, [[x,0],[x-9,15],[x-4,19],[x-15,36],[x-10,34],[x-20,53]], '#b7ceeb', 2);
        path(ctx, [[x-4,19],[x+7,27],[x+3,31],[x+11,37]], '#99b3d0');
        ctx.restore();
      }
    }
  }
  const ridge=[[0,111],[49,93],[88,110],[135,77],[190,104],[247,86],[308,103],[352,81],[387,93],[454,65],[515,98],[560,88],[560,145],[0,145]];
  path(ctx,ridge,'#182d39',1,true);
  // Broadcast mast, antenna rings and a signal lamp above the ridge.
  const mast=455;
  path(ctx,[[mast-9,82],[mast,39],[mast+9,82],[mast-9,82],[mast+6,66],[mast-4,59],[mast+2,52]],'#a8c2bc',1.4);
  for(let i=0;i<3;i++) {
    const r=5+(i*7+t*13)%21;
    ctx.strokeStyle='#90cfbc'; ctx.lineWidth=1;
    for(const a of [0,Math.PI]) {ctx.beginPath();ctx.arc(mast,39,r,a-.68,a+.68);ctx.stroke();}
  }
  for(let i=0;i<4;i++) path(ctx,[[laneX(i-.5,horizon),horizon],[laneX(i+.5,horizon),horizon],
    [laneX(i+.5,height),height],[laneX(i-.5,height),height]],i%2?'#1a2838':'#192f39',1,true);
  for(let i=0;i<=4;i++) path(ctx,[[laneX(i-.5,horizon),horizon],[laneX(i-.5,height),height]],'#45606a',1.4);
  const lookAhead=2.25;
  const project=until => horizon + (receptor-horizon)*(1-until/lookAhead)**1.55;
  for(let n=Math.ceil((t-.48)/beat);n<=(t+lookAhead)/beat;n++) {
    const y=project(n*beat-t);
    path(ctx,[[laneX(-.5,y),y],[laneX(3.5,y),y]],(n-4)%s.style.meter?'#364855':'#55716e',(n-4)%s.style.meter?1:2);
  }
  path(ctx,[[laneX(-.5,receptor),receptor],[laneX(3.5,receptor),receptor]],'#9abbc2',2);
  const flash=s.flash, age=flash?t-flash.time:Infinity;
  for(let i=0;i<4;i++) {
    const x=laneX(i,receptor);
    const lit=s.held.has(i) || (flash?.hit && age<.16 && flash.lanes.includes(i));
    ctx.fillStyle=lit?colors[i]:'#263849';ctx.strokeStyle=colors[i];ctx.lineWidth=2;
    ctx.beginPath();ctx.roundRect(x-24,receptor-7,48,14,5);ctx.fill();ctx.stroke();
    label(ctx,s.labels[i],x,287,s.labels[i].length>2?11:18,colors[i],'center');
    label(ctx,bands[i],x,301,10,'#b8ccd1','center');
  }
  for(let i=s.chart.length-1;i>=s.cursor;i--) {
    const note=s.chart[i], until=note.time-t;
    if(until>lookAhead || until<-.21) continue;
    const y=project(until), r=3+(y-horizon)/(receptor-horizon)*7;
    const xs=note.lanes.map(lane=>laneX(lane,y));
    if(xs.length>1) path(ctx,[[xs[0],y],[xs.at(-1),y]],'#e0d9c2',2+r*.18);
    if(i===s.cursor && until<1.4) {
      label(ctx,note.chord.symbol,Math.min(width-24,xs.at(-1)+r*2+6),y+3,12,'#f5edbc');
    }
    note.lanes.forEach((lane,index)=>{
      const x=xs[index];ctx.fillStyle=colors[lane];ctx.strokeStyle='#0c1b24';ctx.lineWidth=1.6;
      ctx.beginPath();ctx.roundRect(x-r*2,y-r*.8,4*r,1.6*r,r*.55);ctx.fill();ctx.stroke();
      symbol(ctx,lane,x,y,r*.48,'#1d2c36');
    });
  }
  const chord = chordAtBeat(s.style,(t-leadIn)/beat);
  ctx.fillStyle='#152534';ctx.fillRect(12,8,172,45);ctx.fillRect(350,8,198,45);
  label(ctx,'FM 88.6   '+fronts[section],20,24,10,'#b9dcda');
  label(ctx,s.style.genre.toUpperCase(),20,44,17,'#eef1dc');
  label(ctx,s.style.instrument.toUpperCase()+'  '+chord.symbol,360,25,15,'#fff1ba');
  const bar = Math.max(0, Math.floor((t-leadIn)/(s.style.meter*beat)));
  const changes = s.style.chords.slice(bar,bar+4).map(chord=>chord.symbol).join('  ·  ');
  label(ctx,changes,360,43,11,'#c4dfec');
  if(!s.running || t<leadIn-.15) label(ctx,s.running?String(Math.ceil((leadIn-t)/beat)):'STAND BY',width/2,151,24,'#fff2c1','center');
  else if(flash && age<.45) {
    ctx.save();ctx.globalAlpha=Math.min(1,(.45-age)*8);
    label(ctx,flash.text,width/2,54-age*10,18,flash.hit?'#a9f9ca':'#ffc4b2','center');ctx.restore();
    if(flash.hit && age<.28) for(const lane of flash.lanes) {
      const x=laneX(lane,receptor);ctx.save();ctx.globalAlpha=1-age/.28;
      for(let p=0;p<6;p++) {
        const angle=Math.PI*(1.06+p*.17);
        path(ctx,[[x+Math.cos(angle)*(11+age*78),receptor+Math.sin(angle)*(11+age*78)],
          [x+Math.cos(angle)*(17+age*85),receptor+Math.sin(angle)*(17+age*85)]],colors[lane],2);
      }ctx.restore();
    }
  }
}

export default function mount(api) {
  const s=newBroadcast(Math.floor(api.random()*4),api.seed % broadcastStyles.length), {canvas,ctx}=api.canvas(width,height), radio=api.radio;
  api.scoreFrom(() => Math.max(0, s.hits - .5 * s.noise) / s.chart.length);
  const spanish=api.language?.startsWith('es');
  const say=(en,es)=>spanish ? es : en;
  const progression=s.style.chords.map(c=>c.symbol).join(' → ');
  const mixer={drive:s.style.drive,sustain:s.style.sustain};
  const lead={rock:'guitar',blues:'guitar',classical:'piano',jazz:'tines',synth:'synth'}[s.style.id];
  function refreshLabels() {
    s.labels=['KeyA','KeyS','KeyD','KeyF'].map((code,i)=>api.keyLabel?.(code) ?? keys[i]);
    canvas.setAttribute('aria-label',s.style.name+'. '+say('Play ','Toca ')+s.labels.join(', ')+say(' at the strike line. Horizontal bridges join the pads of a chord.', ' en la línea. Las barras unen las teclas de un acorde.'));
    drawStation(ctx,s);
  }
  refreshLabels();api.onBindingsChange?.(refreshLabels);
  canvas.style.touchAction='none';
  function hud() {
    api.setHud(s.style.name+' · '+WEATHER_BPM+' BPM · '+s.hits+'/'+s.chart.length+say(' signals · Combo ',' señales · Racha ')+s.combo+say(' · Best ',' · Récord ')+s.best);
  }
  function startRound() {
    if(s.running) return;
    s.running=true;api.setMusicMode?.('concert'); api.sfx?.('tune');
    if(radio?.enabled) radio.setEnabled(true);
    start.disabled=true;pads.forEach(pad=>pad.disabled=false);
    api.stage.focus({preventScroll:true});
    api.setStatus(say('Four beats in. ','Cuatro pulsos de entrada. ')+progression+'. '+say('Play joined notes together.','Toca las notas unidas a la vez.'));
  }
  const start=api.action(say('Tune in','Sintonizar'), startRound, {primary:true});
  const sources=new Map();
  function down(id,lane) {
    if(!s.running || sources.has(id)) return;
    sources.set(id,lane);
    const cue=s.chart[s.cursor];
    pressBand(s,lane);
    const onBeat=cue && Math.abs(cue.time-s.time)<=hitWindow;
    const harmony=onBeat ? cue.chord : chordAtBeat(s.style,(s.time-leadIn)/beat);
    if (onBeat && s.attempt?.complete != null) {
      radio?.playNotes(harmony.keys, lead, .57, .8, mixer, false);
    } else {
      radio?.playNotes([harmony.keys[lane%harmony.keys.length]],lead,.27,.48,mixer,false);
    }
    pads[lane].setAttribute('aria-pressed','true');
    hud();
  }
  function up(id) {
    if(!sources.has(id)) return;
    const lane=sources.get(id);sources.delete(id);
    if(![...sources.values()].includes(lane)) {releaseBand(s,lane);pads[lane].setAttribute('aria-pressed','false');}
  }
  function bindPad(surface, selectLane) {
    surface.addEventListener('pointerdown',e=>{
      if(!s.running || e.button!==0) return;
      const lane=selectLane(e);
      if(lane<0 || lane>3) return;
      e.preventDefault();surface.setPointerCapture(e.pointerId);
      down(e.pointerId,lane);
    });
    for(const name of ['pointerup','pointercancel','lostpointercapture']) surface.addEventListener(name,e=>up(e.pointerId));
  }
  const pads=(spanish ? bandsEs : bands).map((band,lane)=>{
    const pad=api.action('{Key'+keys[lane]+'} · '+band,e=>{
      if(e.detail!==0) return;
      down('action'+lane,lane);up('action'+lane);
    });
    pad.disabled=true;pad.style.touchAction='none';pad.style.borderColor=colors[lane];pad.setAttribute('aria-pressed','false');
    bindPad(pad,()=>lane);return pad;
  });
  bindPad(canvas,e=>{
    const bounds=canvas.getBoundingClientRect();
    const x=(e.clientX-bounds.left)*width/bounds.width;
    const y=(e.clientY-bounds.top)*height/bounds.height;
    if(y<horizon) return -1;
    const span=laneX(1,y)-laneX(0,y);
    return Math.floor((x-laneX(-.5,y))/span);
  });
  const mute=api.action('Radio sound',()=>{radio?.setEnabled(!radio.enabled);labelSound();api.stage.focus({preventScroll:true});});
  const sliders=document.createElement('div');
  sliders.className='broadcast-mixer';
  for(const [id,text] of [['drive',say('Amp drive','Distorsión')],['sustain',say('Sustain','Sostenido')]]){
    const label=document.createElement('label'), name=document.createElement('span'), input=document.createElement('input');
    input.type='range';input.min='0';input.max='100';input.step='1';input.value=mixer[id];
    input.setAttribute('aria-label',text);
    name.textContent=text+' '+mixer[id]+'%';
    input.addEventListener('input',()=>{
      mixer[id]=Number(input.value);
      name.textContent=text+' '+mixer[id]+'%';
    });
    input.addEventListener('pointerup',()=>api.stage.focus({preventScroll:true}));
    label.append(name,input);sliders.append(label);
  }
  api.controls.append(sliders);
  function labelSound() {
    mute.textContent=radio?.enabled ? say('Mute radio','Silenciar radio') : say('Enable radio sound','Activar sonido de radio');
    mute.setAttribute('aria-pressed',String(Boolean(radio?.enabled)));mute.disabled=!radio;
  }
  api.onKey(e=>{
    const lane=['KeyA','KeyS','KeyD','KeyF'].indexOf(e.code);
    if(lane<0 || !s.running) return;
    e.preventDefault();
    if(!e.repeat) down(e.code,lane);
  });
  const clear=()=>{ for(const id of [...sources.keys()]) up(id); };
  api.onKeyUp(e=>up(e.code));
  api.onSuspend(clear);
  window.addEventListener('blur',clear);
  api.onCleanup(()=>window.removeEventListener('blur',clear));
  labelSound();hud();drawStation(ctx,s);
  api.setStatus(progression+'. {KeyA} / {KeyS} / {KeyD} / {KeyF} '+say('or touch. Strike joined notes together at the line.','o pantalla táctil. Toca las notas unidas a la vez al llegar a la línea.'));
  let lastBeat=-1, lastBar=-1, lastStep=-1;
  api.frame(dt=>{
    if(!s.running) return;
    advanceBroadcast(s,dt);
    const n=Math.floor(s.time/beat);
    if(n<4 && n!==lastBeat) radio?.tone(n===0?540:400,.06,.3,'sine');
    lastBeat=n;
    const elapsedBeat=(s.time-leadIn)/beat, step=Math.floor(elapsedBeat*12+1e-7);
    if(step>=0 && step<12*s.style.beats && step!==lastStep) {
      for(let i=Math.max(lastStep+1,0);i<=step;i++) {
        const part=accompaniment(s.style,i);
        if(part) radio?.playNotes(part.pitches,part.voice,part.duration,part.level,mixer,true);
      }
      lastStep=step;
    }
    const bar=Math.floor(elapsedBeat/s.style.meter);
    if(bar>=0 && bar<s.style.chords.length && bar!==lastBar) {
      lastBar=bar;
      const chord=s.style.chords[bar], next=s.style.chords[bar+1];
      api.setStatus(s.style.instrument+say(' · Bar ',' · Compás ')+(bar+1)+' / '+s.style.chords.length+' · '+chord.symbol+(next?' → '+next.symbol:say(' · cadence',' · cadencia')));
    }
    hud();drawStation(ctx,s);
    if(s.time>=s.end) {
      const outcome=reception(s);
      const ending={
        complete:say('The coast station answers your call.','La estación costera responde a tu llamada.'),
        partial:say('The coast station caught fragments of your message.','La estación costera recibió fragmentos de tu mensaje.'),
        failed:say('Static swallowed the broadcast.','La emisión se perdió entre interferencias.'),
      };
      api.finish(outcome,s.hits+say(' of ',' de ')+s.chart.length+say(' signals · ',' señales · ')+s.perfect+say(' perfect · Best combo ',' perfectas · Racha máxima ')+s.best+'. '+ending[outcome]);
    }
  });
}
