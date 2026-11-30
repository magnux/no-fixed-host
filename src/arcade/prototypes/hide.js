import { columns, rows, moves, coord, hidePatrols, newHide, stepHide } from './hide-layout.js';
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
    if (p.lit.length < 2 || p.id === 'cross') continue;
    const a = center(p.pos), b = center(p.lit.at(-1));
    const half = p.id === 'skimmer' ? 12 : 5;
    const nx = p.heading[1] * half, ny = -p.heading[0] * half;
    tiles.push(`<path d="M${a} L${b[0]+nx},${b[1]+ny} L${b[0]-nx},${b[1]-ny}Z" fill="#ffac7c" opacity=".48"/>`);
  }
  return tiles.join('');
}
export function hideBoard(state, small=false, backdrop=terrain(state.layout.streets), spanish=false) {
  const {hosts,key} = state.layout;
  const viewCols=small ? 10 : columns, offset=Math.min(columns-viewCols,Math.max(0,state.pos[0]-3));
  const w=viewCols*cell+16, h=rows*cell+26;
  const keyArt=state.key?'':placed(key,'<rect transform="rotate(45)" x="-10" y="-10" width="20" height="20" rx="3" fill="#654e25" stroke="#ffe09b" stroke-width="2"/><circle cx="-3" cy="-2" r="4" fill="none" stroke="#fff0bb" stroke-width="2"/><path d="M0 1l6 6 3 -3" fill="none" stroke="#fff0bb" stroke-width="2"/>');

  const patrols = hidePatrols(state);
  const hostArt = hosts.map((h, i) => {
    const color = state.target === i || state.target === null ? '#f3d38a' : '#839099';
    return placed(h.point, `<path d="M-12 -7l12 -7 12 7v14l-12 7 -12 -7z" fill="#283337" stroke="${color}" stroke-width="2"/><text y="5" fill="${color}" text-anchor="middle" font-size="14">${h.mark}</text>`);
  }).join('');
  const agent = placed(state.pos, `<g class="hide-runner"><path d="M-9 11l3 -10 10 -1 6 10 -7 -2 -3 5 -4 -3z" fill="#2d9292" stroke="#7bc4ba"/>
    <path d="M-8 -1l4 -9 5 -3 7 7 -1 8 -12 3z" fill="#315964" stroke="#a2eed8"/><path d="M-4 -3l8 -2 1 5 -9 2z" fill="#101e31"/><path d="M-2 -1h2m2 -1h2" stroke="#adffe0" stroke-width="2"/>
    <path d="M-6 4l-7 -3 1 5 7 1" fill="#70bba5"/>${state.outcome === 'caught' ? '<circle r="16" fill="none" stroke="#fff4ba" stroke-width="2"/>' : ''}</g>`, `data-player="${coord(state.pos)}"`);
  const field = [...new Set(patrols.flatMap(p => p.lit.map(coord)))].join(', ');
  const next = [...new Set(hidePatrols(state, state.beat + 1).flatMap(p => p.lit.map(coord)))].join(', ');
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${spanish?'Señal en':'Signal at'} ${coord(state.pos)}. ${spanish?'Iluminado':'Lit now'}: ${field}. ${spanish?'Próximo barrido':'Next sweep'}: ${next}." style="display:block;width:100%;max-width:630px;max-height:48vh;height:auto;margin:auto" xmlns="http://www.w3.org/2000/svg" font-family="ui-monospace,monospace">
    <defs><pattern id="hide-optics" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="#623f46" opacity=".82"/><path d="M-1 1l2 -2 M0 7l7 -7 M6 8l2 -2" stroke="#e88673" opacity=".55"/></pattern></defs>
    <style>@media(prefers-reduced-motion:no-preference){.hide-hover{animation:hide-hover 1.1s ease-in-out infinite alternate}.hide-runner{animation:hide-breathe 1.3s ease-in-out infinite alternate}@keyframes hide-hover{to{transform:translateX(1.2px)}}@keyframes hide-breathe{to{transform:translateY(-1px)}}}</style>
    <rect width="${w}" height="${h}" rx="8" fill="#0d1925"/><g transform="translate(${12-offset*cell} 17)"><g fill="#a7bbc2" text-anchor="middle" font-size="8">${axes}</g>${backdrop}${hostArt}${optics(state, patrols)}${keyArt}${patrols.map(patrolArt).join('')}${agent}</g></svg>`;
}


export default function mount(api) {
  let state = newHide(api.random), checkpoint=0;
  const es=(api.language || '').startsWith('es');
  const say=(en,sp)=>es?sp:en;
  const {hosts,key}=state.layout;
  const backdrop=terrain(state.layout.streets);
  api.scoreFrom(() => checkpoint / 3);
  const hostButtons = hosts.map((h,i) => api.action(h.mark+' · '+(es?h.es:h.name),()=>choose(i)));
  const moveButtons = moves.map(m=>api.action(es?m.es:m.name,()=>advance(m)));
  let compact=api.stage.clientWidth<360;
  function paint() { api.stage.innerHTML=hideBoard(state,compact,backdrop,es); }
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
    draw(say('Collect the gold access key. Avoid hatched cells and the dashed next sweep.','Recoge la llave dorada. Evita las casillas rayadas y el próximo barrido marcado con guiones.'));
  }
  function advance(move) {
    if (state.outcome || state.target===null) return;
    const prev=state, next=stepHide(state,move.dx,move.dy);
    if (next===state) { api.setStatus(say('Wall. Patrols hold position.','Muro. Las patrullas mantienen su posición.')); return; }
    state=next;
    if (state.outcome!=='caught') checkpoint=Math.max(checkpoint,state.outcome==='complete'?3:state.key?2:state.pos[0]>=4?1:0);
    const pickup=state.key && !prev.key;
    if (!state.outcome) api.sfx?.(pickup?'target':move.name==='Wait'?'wait':'step');
    draw(pickup?say('Access key secured. Reach the marked host.','Llave recogida. Ve al servidor marcado.'):
      say('Read the lit tiles before moving. The crossed sensor rests every fourth beat.','Observa las casillas iluminadas. El sensor de cruce descansa cada cuatro pulsos.'));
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
