import { columns, rows, moves, coord, ferryPosition, shutterOpen, hidePatrols, newHide, stepHide } from './hide-layout.js';
export { hidePatrols, newHide, stepHide } from './hide-layout.js';

const has = (cells, point) => cells.some(p => p[0]===point[0] && p[1]===point[1]);
const cell = 40;
const center = ([x, y]) => [x * cell + cell / 2, y * cell + cell / 2];
const placed = (point, art, attrs = '') => '<g ' + attrs + ' transform="translate(' + center(point).join(' ') + ')">' + art + '</g>';
function terrain(streets) { return streets.map((row,y) => [...row].map((c,x) => placed([x,y], c === '.'
  ? '<rect x="-19" y="-19" width="38" height="38" rx="3" fill="#152b36" stroke="#294452"/><path d="M-17 -12v-4h4 M13 16h4v-4" fill="none" stroke="#39545b"/><circle r="1" fill="#54727c"/>'
  : '<rect x="-19" y="-19" width="38" height="38" rx="3" fill="#0c1722" stroke="#325365"/><path d="M-15 -12h30 M-15 -7h30 M-15 -2h30 M-15 3h30" stroke="#344951" stroke-width="2"/><rect x="-13" y="9" width="4" height="2" fill="#a8975b"/>')).join('')).join(''); }
const axes = Array.from({length:columns},(_,i)=>String.fromCharCode(65+i)).map((s,i) => `<text x="${cell*(i+.5)}" y="-5">${s}</text>`).join('') +
  Array.from({length:rows},(_,i) => `<text x="-8" y="${cell*(i+.6)}">${i+1}</text>`).join('');
function patrolArt(patrol) {
  const rot = Math.atan2(patrol.heading[1], patrol.heading[0]) * 180 / Math.PI;
  if (patrol.id === 'echo') return placed(patrol.pos, `<path d="m-11 8 3-12h16l3 12-11 5z" fill="#435065" stroke="#cac0e5" stroke-width="2"/><ellipse cy="-4" rx="8" ry="5" fill="#171f30" stroke="#dbb7ee"/><path d="M0 -3v-8m-4 3q4-4 8 0m-12-3q8-7 16 0" fill="none" stroke="#f6c2ee" stroke-width="2"/><circle cy="-12" r="2" fill="#fff0b4"/>`);
  if (patrol.id === 'prism') return placed(patrol.pos, `<path d="M-12 8 0-13 12 8 0 14z" fill="#324859" stroke="#9cdfed" stroke-width="2"/><path d="M0-12v15l12 5M0 3l-12 5" fill="none" stroke="#85bbce"/><g transform="rotate(${rot})"><path d="m1-4 11 4-11 4z" fill="#ffd49e"/><circle r="3" fill="#fff0ce"/></g>`);
  if (patrol.id === 'rail') return placed(patrol.pos, `<g transform="rotate(${rot})"><path d="M-15 -8h20l10 8 -10 8h-20z" fill="#273c50" stroke="#b5d5ee" stroke-width="2"/><path d="M-12 -12h15m-15 24h15" stroke="#708ba6" stroke-width="4"/><path d="M-3 -6l7 6 -7 6" fill="none" stroke="#ffb879" stroke-width="3"/><circle cx="8" r="2" fill="#fff2bd"/></g>`);
  if (patrol.id === 'cross') return placed(patrol.pos, `<circle r="13" fill="#332b46" stroke="#c699d2" stroke-width="2"/><g transform="rotate(${rot})"><path d="M0 -8v8h13 M0 0v13" fill="none" stroke="#e0a8cd" stroke-width="4"/><circle r="4" fill="${patrol.lit.length>1?'#ffc17e':'#655e70'}"/></g>`);
  if (patrol.id === 'skimmer') return placed(patrol.pos, `<g transform="rotate(${rot})"><ellipse rx="14" ry="9" fill="#091620" opacity=".6"/>
    <g class="hide-hover"><path d="M-7 -5l-5 -8h9l5 5 M-7 5l-5 8h9l5 -5" fill="#6095a8" stroke="#bed6d9"/>
    <path d="M-14 -2h6v4h-6l-3 -2z" fill="#ffc58c"/><path d="M-9 -6l10 -3 10 5 3 4 -5 5 -10 3 -8 -4z" fill="#34485e" stroke="#a6c0c9"/>
    <path d="M1 -5l8 2v6l-8 2z" fill="#301e2b" stroke="#ffb385"/><circle cx="6" r="2.6" fill="#fff0b6"/></g></g>`);
  return placed(patrol.pos, `<g><path d="M-13 -12h7v6h-7z M6 -12h7v6H6z M-13 6h7v6h-7z M6 6h7v6H6z" fill="#728ba8"/>
    <circle r="12" fill="#202b41" stroke="#98a0bc" stroke-width="2"/><g transform="rotate(${rot})"><path d="M-8 0l4 -7h8l6 5 4 2 -4 2 -6 5h-8z" fill="#58495c" stroke="#ebb599"/>
    <path d="M1 -4l7 2v4l-7 2z" fill="#ff985d"/><circle cx="6" r="2" fill="#fff7cb"/></g></g>`);
}
function optics(state, patrols) {
  const live = patrols.flatMap(p => p.lit);
  const forecast = state.outcome ? [] : hidePatrols(state, state.beat + 1).flatMap(p => p.lit);
  const tiles = [];
  const seen = new Set();
  for (const point of [...live, ...forecast]) {
    const key = coord(point);
    if (seen.has(key)) continue;
    seen.add(key);
    const lit = has(live, point), next = has(forecast, point);
    tiles.push(placed(point, `${lit ? '<rect x="-18" y="-18" width="36" height="36" rx="3" fill="url(#hide-optics)" stroke="#fa9477"/>' : ''}
      ${next && !lit ? '<path d="M-14 -7v-7h7 M7 -14h7v7 M14 7v7H7 M-7 14h-7V7" fill="none" stroke="#ffc889" stroke-width="2" stroke-dasharray="4 2"/>' : ''}`, `data-cell="${key}" ${lit ? 'data-live' : ''} ${next ? 'data-next' : ''}`));
  }
  for (const p of patrols) {
    if (p.lit.length < 2 || p.id === 'cross' || p.id === 'echo') continue;
    const a = center(p.pos), b = center(p.lit.at(-1));
    const half = p.id === 'skimmer' ? 12 : 5;
    const nx = p.heading[1] * half, ny = -p.heading[0] * half;
    tiles.push(`<path d="M${a} L${b[0]+nx},${b[1]+ny} L${b[0]-nx},${b[1]-ny}Z" fill="#ffac7c" opacity=".48"/>`);
  }
  return tiles.join('');
}
function machinery(layout, beat, spanish) {
  const pos = ferryPosition(layout,beat), next = ferryPosition(layout,beat+1);
  const channel = placed([9,layout.ferry.y], '<rect x="-20" y="-19" width="40" height="38" fill="#071624"/><path d="M-20 -9h40m-40 18h40" stroke="#60b6c8" stroke-dasharray="3 4"/>');
  const direction = Math.sign(next[0]-pos[0]);
  const chevron = direction ? `<path transform="scale(${direction} 1)" d="m-2 -3 4 3-4 3" fill="none" stroke="#d3fffb" stroke-width="2"/>` : '<path d="M-3 -3v6m6-6v6" stroke="#bcebdd" stroke-width="2"/>';
  const ferry = placed(pos, `<title>${spanish?'Plataforma a':'Shuttle to'} ${coord(next)}</title><rect x="-17" y="-13" width="34" height="26" rx="5" fill="#225664" stroke="#8bd4d8" stroke-width="2"/><path d="M-12 -9H12m-24 18H12" stroke="#8ad4c4" stroke-dasharray="3 2"/>${chevron}`, 'data-ferry="'+coord(pos)+'"');
  const doors = layout.shutters.map(door => {
    const open = shutterOpen(door,beat), nextOpen = shutterOpen(door,beat+1);
    const color = open && nextOpen ? '#92dbb1' : '#f7be76';
    const panels = open ? '<path d="M-17 -12v-5h34v5M-17 12v5h34v-5"/>' : '<path d="M-17 -16h34v14h-34z M-17 3h34v13h-34z"/><path d="m-8 -7 4 4 4-4m-1 16 4-4 4 4" fill="none"/>';
    const label = spanish ? (open ? 'Abierta' : 'Cerrada') : (open ? 'Shutter open' : 'Shutter closed');
    return placed(door.point,`<title>${label} · ${coord(door.point)}</title><g fill="#283a43" stroke="${color}" stroke-width="2">${panels}</g><circle cx="-14" cy="-14" r="2" fill="${color}"/>`, 'data-shutter="'+(open?'open':'closed')+'"');
  });
  return channel + doors.join('') + ferry;
}

function boxedRobot(state, sinceMove) {
  const raised = sinceMove >= 0 && sinceMove < 1340;
  return placed(state.pos, `<g><ellipse cy="12" rx="14" ry="3" fill="#051520" opacity=".8"/>
    <path d="M-8 7l-3 5h6l2-4m8-1 3 5h6l-4-6" fill="#64898e" stroke="#b1d5ca" stroke-width="1.5"/>
    <rect x="-10" y="-5" width="20" height="15" rx="5" fill="#4a747e" stroke="#a8d1c5" stroke-width="1.5"/>
    <rect x="-7" y="-2" width="14" height="7" rx="2" fill="#142d39"/><path d="M-5 1h3m4 0h3" stroke="#a3ffe6" stroke-width="2"/>
    <g class="hide-box${raised?' lifted':''}" style="animation-delay:-${raised?Math.floor(sinceMove):0}ms">
      <path d="m-14-6 10-6 18 2-7 6z" fill="#d6b17c" stroke="#443936" stroke-linejoin="round"/>
      <path d="m-14-6 21 2v14l-21-3z" fill="#b08b5e" stroke="#463a31"/><path d="m7-4 7-6v15l-7 5z" fill="#8f714c" stroke="#463a31"/>
      <path d="m-6-10 3-1 17 2-3 2z" fill="#ebcb97"/><path d="M-9-1l7 1v3l-7-1z" fill="#263337"/>
      <path d="M-8 0h1m2 0h1" stroke="#9ef7d4" stroke-width="1.3"/><path d="m0 4 4 .5m-4 1.6 3 .3" stroke="#72583d"/>
    </g></g>${state.outcome==='caught'?'<circle r="17" fill="none" stroke="#fff4ba" stroke-width="2"/>':''}`, 'data-player="'+coord(state.pos)+'"');
}

export function hideBoard(state, small=false, backdrop=terrain(state.layout.streets), spanish=false, sinceMove=Infinity) {
  const {hosts,key} = state.layout;
  const viewCols=small ? 10 : columns, offset=Math.min(columns-viewCols,Math.max(0,state.pos[0]-3));
  const w=viewCols*cell+16, h=rows*cell+26;
  const keyArt=state.key?'':placed(key,'<rect transform="rotate(45)" x="-10" y="-10" width="20" height="20" rx="3" fill="#654e25" stroke="#ffe09b" stroke-width="2"/><circle cx="-3" cy="-2" r="4" fill="none" stroke="#fff0bb" stroke-width="2"/><path d="M0 1l6 6 3 -3" fill="none" stroke="#fff0bb" stroke-width="2"/>');

  const patrols = hidePatrols(state);
  const hostArt = hosts.map((h, i) => {
    const color = state.target === i || state.target === null ? '#f3d38a' : '#839099';
    return placed(h.point, `<path d="M-12 -7l12 -7 12 7v14l-12 7 -12 -7z" fill="#283337" stroke="${color}" stroke-width="2"/><text y="5" fill="${color}" text-anchor="middle" font-size="14">${h.mark}</text>`);
  }).join('');
  const agent = boxedRobot(state, sinceMove);
  const doorStates = state.layout.shutters.map(door => coord(door.point)+' '+(shutterOpen(door,state.beat)
    ? (spanish?'abierta':'open') : (spanish?'cerrada':'closed'))).join(', ');
  const shuttle = coord(ferryPosition(state.layout,state.beat))+' → '+coord(ferryPosition(state.layout,state.beat+1));
  const field = [...new Set(patrols.flatMap(p => p.lit.map(coord)))].join(', ');
  const next = [...new Set(hidePatrols(state, state.beat + 1).flatMap(p => p.lit.map(coord)))].join(', ');
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${spanish?'Señal en':'Signal at'} ${coord(state.pos)}. ${spanish?'Iluminado':'Lit now'}: ${field}. ${spanish?'Próximo barrido':'Next sweep'}: ${next}. ${spanish?'Compuertas':'Shutters'}: ${doorStates}. ${spanish?'Plataforma':'Shuttle'}: ${shuttle}." style="display:block;width:100%;max-width:630px;max-height:48vh;height:auto;margin:auto" xmlns="http://www.w3.org/2000/svg" font-family="ui-monospace,monospace">
    <defs><pattern id="hide-optics" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="#623f46" opacity=".82"/><path d="M-1 1l2 -2 M0 7l7 -7 M6 8l2 -2" stroke="#e88673" opacity=".55"/></pattern></defs>
    <style>@media(prefers-reduced-motion:no-preference){.hide-hover{animation:hide-hover 1.1s ease-in-out infinite alternate}.hide-box.lifted{animation:hide-box-lift 1340ms ease-in-out both;}@keyframes hide-hover{to{transform:translateX(1.2px)}}@keyframes hide-box-lift{0%{transform:var(--hide-box-start,none)}100%{transform:translateY(0)}9%,74.6%{transform:translateY(-8px) rotate(-4deg)}92%{transform:translateY(1px) rotate(1deg)}}}</style>
    <rect width="${w}" height="${h}" rx="8" fill="#0d1925"/><g transform="translate(${12-offset*cell} 17)"><g fill="#a7bbc2" text-anchor="middle" font-size="8">${axes}</g>${backdrop}${machinery(state.layout,state.beat,spanish)}${hostArt}${optics(state, patrols)}${keyArt}${patrols.map(patrolArt).join('')}${agent}</g></svg>`;
}


export default function mount(api) {
  let state = newHide(api.random), checkpoint=0, movedAt = -Infinity;
  const es=(api.language || '').startsWith('es');
  const say=(en,sp)=>es?sp:en;
  const {hosts,key}=state.layout;
  const backdrop=terrain(state.layout.streets);
  api.scoreFrom(() => checkpoint / 3);
  const hostButtons = hosts.map((h,i) => api.action(h.mark+' · '+(es?h.es:h.name),()=>choose(i)));
  const moveButtons = moves.map(m=>api.action(es?m.es:m.name,()=>advance(m)));
  let compact=api.stage.clientWidth<360;
  function paint() { api.stage.innerHTML=hideBoard(state,compact,backdrop,es,performance.now()-movedAt); }
  const resize=new ResizeObserver(entries=>{
    const small=entries[0].contentRect.width<360;
    if (small!==compact) { compact=small; paint(); }
  });
  resize.observe(api.stage); api.onCleanup(()=>resize.disconnect());
  function draw(message) {
    paint();
    hostButtons.forEach(b=>{ b.disabled=state.target!==null; });
    moveButtons.forEach(b=>{ b.disabled=state.target===null || Boolean(state.outcome); });
    const destination=state.target===null ? say('Choose a host','Elige un servidor') :
      (es?hosts[state.target].es:hosts[state.target].name)+' '+coord(hosts[state.target].point);
    const remaining=state.target===null ? '' : ' · '+(state.budgets[state.target]-state.turn)+' '+say('moves','pasos');
    api.setHud(state.layout.district[Number(es)]+' · '+destination+' · '+say('Key','Llave')+' '+(state.key?'✓':coord(key))+remaining);
    api.setStatus(message);
  }
  function choose(index) {
    if (state.target!==null) return;
    state={...state,target:index};
    api.sfx?.('target'); api.stage.focus({preventScroll:true});
    draw(say('Fetch the gold key. Shutters turn amber before closing. Board the cyan shuttle and wait to ride.','Busca la llave dorada. Las compuertas cambian a ámbar antes de cerrarse. Sube a la plataforma cian y espera para cruzar.'));
  }
  function advance(move) {
    if (state.outcome || state.target===null) return;
    const prev=state, next=stepHide(state,move.dx,move.dy);
    if (next===state) { api.setStatus(say('Passage blocked. Wait for a green shutter or the shuttle, or take another aisle.','Paso bloqueado. Espera la luz verde o la plataforma, o toma otro pasillo.')); return; }
    if (prev.pos[0] !== next.pos[0] || prev.pos[1] !== next.pos[1]) {
      const currentPose = getComputedStyle(api.stage.querySelector('.hide-box')).transform;
      api.stage.style.setProperty('--hide-box-start', currentPose);
      movedAt = performance.now();
    }
    state=next;
    if (state.outcome!=='caught') checkpoint=Math.max(checkpoint,state.outcome==='complete'?3:state.key?2:state.pos[0]>=4?1:0);
    const pickup=state.key && !prev.key;
    if (!state.outcome) api.sfx?.(pickup?'target':move.name==='Wait'?'wait':'step');
    draw(pickup?say('Access key secured. Reach the marked host.','Llave recogida. Ve al servidor marcado.'):
      say('Avoid hatched tiles and the dashed next sweep. Prisms scan diagonally. Echo rings spread from the antenna.','Evita las casillas rayadas y el próximo barrido punteado. Los prismas miran en diagonal. Las ondas se expanden desde la antena.'));
    if (state.outcome==='complete') api.finish('complete',say('Hidden at ','Señal oculta en ')+coord(state.pos)+' · '+state.turn+' '+say('moves','pasos'));
    if (state.outcome==='caught') api.finish('failed',state.culprit+' · '+coord(state.pos)+' · '+say('Detecting field frozen.','Campo de detección congelado.'));
    if (state.outcome==='expired') api.finish('failed',say('The search window closed.','Se cerró la ventana de búsqueda.'));
  }
  api.onKey(event=>{
    if (event.key==='1' || event.key==='2') { event.preventDefault(); if (!event.repeat) choose(Number(event.key)-1); return; }
    const move=moves.find(m=>m.key===event.key || m.letter===event.key.toLowerCase());
    if (move) { event.preventDefault(); if (!event.repeat) advance(move); }
  });
  draw(say('Choose a host. Find the gold key, then cross three guarded halls. {KeyW}{KeyA}{KeyS}{KeyD} moves. {KeyH} waits.',
    'Elige un servidor. Busca la llave dorada y cruza las tres salas vigiladas. {KeyW}{KeyA}{KeyS}{KeyD} mueve la señal. {KeyH} espera.'));
}
