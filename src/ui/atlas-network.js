import { EQUIPMENT, REGIONS, SITE_TYPES } from '../game/content.js';
import { equipmentRank, siteHardware } from '../game/equipment.js';
import { drawPlace, placeById } from '../game/places.js';
import { catalogLabel, menuLanguage } from './localization.js';
import { facilityText } from './facility-language.js';
import { earthMarkers } from './atlas-markers.js';
import { backboneTier, networkCable, regionalLinks } from './atlas-topology.js';
import './atlas-network.css';

const ns = 'http://www.w3.org/2000/svg';
const linkNames = { basic:'Standard link', broadband:'High-speed internet access', switched:'Facility interconnection switch', backbone:'Network backbone', optical:'Coherent optical transceiver' };
const cores = ['','<circle r="2"/>','<path d="M-2-2h4v4h-4z"/>','<path d="m0-3 3 3-3 3-3-3z"/>','<path d="m0-3 3 5h-6z"/>','<path d="m0-3 3 2v3L0 4l-3-2v-3z"/>'];
const securityMarks = {
  perimeterFencing:'<circle r="5.8"/>',
  warningSigns:'<circle r="5.8"/><path class="posts" d="M-5.8 0h.1M5.8 0h.1"/>',
  armedGuards:'<circle r="5.8"/><path class="posts" d="M0-5.8h.1M0 5.8h.1M-5.8 0h.1M5.8 0h.1"/>',
  hypnosisField:'<circle r="5.3"/><circle r="7.5"/>',
  passiveCamouflage:'<circle r="5.8" stroke-dasharray="3 2"/>',
  heatsink:'<path d="M-6-4v8m12-8v8"/>', groundSourceHeatsink:'<path d="M-5-4v8m10-8v8m-12-6v4m14-4v4"/>',
};
const coreNames = ['', 'dot', 'square', 'diamond', 'triangle', 'hexagon'];
const coreNamesEs = ['', 'punto', 'cuadrado', 'rombo', 'triángulo', 'hexágono'];

export function backboneLabel(tier) {
  return tier === 'basic' ? (menuLanguage() === 'es' ? 'Enlace básico' : 'Standard link') : catalogLabel(linkNames[tier]);
}

function hardwareGlyph(rank, security, reactor) {
  return '<svg viewBox="-10 -10 20 20" aria-hidden="true"><g class="host-rim">' + (securityMarks[security] || '') +
    (reactor ? '<path class="power-mark" d="M-2 7.5h4"/>' : '') + '</g><g class="host-core">' +
    (cores[rank] || '<path class="empty-core" d="m-2.5 0 2.5-2.5L2.5 0 0 2.5z"/>') + '</g></svg>';
}

export function syncHostPins(view, state, placePin, hint) {
  view.hostPins ??= new Map();
  const surviving = new Set();
  for (const [records, building] of [[state.sites,false], [state.builds,true]]) {
    for (const site of records) {
      // Older unnamed placements can be recovered from the original regional draw.
      const place = placeById(site.placeId) || drawPlace(state.regionSeed, site.region, +site.id.split('-').at(-1));
      const hw = building ? null : siteHardware(state,site);
      const installed = hw?.installed;
      const cpu = installed?.cpu?.itemId, reactor = installed?.reactor?.itemId, security = installed?.security?.itemId;
      const link = hw?.offlineSlots.includes('network') ? null : installed?.network?.itemId;
      const cable = networkCable[link] || 'basic';
      const status = building ? 'building' : site.power === 'sleep' ? 'asleep' : hw.cpu ? 'online' : 'pending';
      const signature = [site.name, place.id, status, cpu, installed?.cpu?.count, reactor, security, cable].join('/');
      let pin = view.hostPins.get(site.id);
      if (!pin) {
        pin = document.createElement('button');
        pin.type = 'button';
        pin.className = 'atlas-host-pin';
        view.hostPins.set(site.id, pin);
        hint(view, pin);
      }
      surviving.add(site.id);
      if (pin.dataset.signature === signature) continue;
      pin.dataset.signature = signature;
      pin.dataset.action = building ? 'build-pin' : 'host';
      pin.dataset.id = site.id;
      pin.dataset.placeId = place.id;
      pin.dataset.region = site.region;
      pin.dataset.status = status;
      pin.dataset.cable = cable;
      const rank = equipmentRank(cpu);
      pin.innerHTML = hardwareGlyph(rank, security, reactor);
      const statusText = {building:'Under construction',asleep:'Host asleep',online:'Host online',pending:'Awaiting CPU'}[status];
      const detail = [place.name, catalogLabel(REGIONS[site.region].name), facilityText(statusText)];
      const spanish = view.language === 'es';
      if (cpu) detail.push((spanish ? coreNamesEs : coreNames)[rank] + ': ' + catalogLabel(EQUIPMENT[cpu].name) + ' ×' + installed.cpu.count);
      if (security) detail.push((spanish ? 'borde: ' : 'rim: ') + catalogLabel(EQUIPMENT[security].name));
      if (reactor) detail.push((spanish ? 'barra: ' : 'bar: ') + catalogLabel(EQUIPMENT[reactor].name));
      detail.push(backboneLabel(cable));
      pin.dataset.headline = site.name || catalogLabel(SITE_TYPES[site.type].name);
      pin.dataset.detail = detail.join(' · ');
      pin.setAttribute('aria-label', pin.dataset.headline + ' · ' + pin.dataset.detail);
      placePin(view, pin, place);
    }
  }
  for (const [id,pin] of view.hostPins) if (!surviving.has(id)) {
    if (view.focused === pin) view.focused = null;
    if (view.hovered === pin) view.hovered = null;
    pin.remove();
    view.hostPins.delete(id);
  }
  const active = [...new Set([...view.hostPins.values()].filter(p => p.dataset.status === 'online').map(p => p.dataset.region))].sort();
  const key = state.regionSeed + '/' + active.join('/');
  if (view.topologyKey !== key) {
    view.topologyKey = key;
    view.trunks = regionalLinks(active,state.regionSeed);
  }
  view.backbone = backboneTier(state.completed);
}

function localCenter(pin, width, height) {
  const left = parseFloat(pin.style.left || '50') * width / 100;
  const top = parseFloat(pin.style.top || '50') * height / 100;
  return [left,top];
}

function movePin(pin, origin, center) {
  const dx = center[0] - origin[0], dy = center[1] - origin[1];
  pin.style.translate = dx || dy ? dx + 'px ' + dy + 'px' : '';
  if (pin.classList.contains('atlas-arcade-pin')) {
    const leader = pin.firstElementChild;
    leader.style.width = Math.hypot(dx,dy) + 'px';
    leader.style.rotate = Math.atan2(-dy,-dx) + 'rad';
  }
}

function nearby(origin, taken, width, height, radius) {
  const clear = ([x,y]) => x >= radius && y >= radius && x <= width-radius && y <= height-radius &&
    taken.every(([px,py,r]) => Math.hypot(x-px,y-py) >= radius+r);
  if (clear(origin)) return origin;
  for (let ring = 1; ring <= 7; ring++) for (let i=0; i<12; i++) {
    const angle = i*Math.PI/6, distance = ring*(radius+5);
    const point = [origin[0]+Math.round(distance*Math.cos(angle)),origin[1]+Math.round(distance*Math.sin(angle))];
    if (clear(point)) return point;
  }
  return origin;
}

function layer(parent, className) {
  let svg = parent.querySelector(':scope > .' + className);
  if (!svg) {
    svg = document.createElementNS(ns,'svg');
    svg.setAttribute('class', className);
    svg.setAttribute('aria-hidden','true');
    parent.append(svg);
  }
  return svg;
}

function cable(svg, a, b, tier, status, wrapWidth) {
  const path = document.createElementNS(ns,'path');
  const [x,y] = a; const [tx,ty] = b;
  let d = 'M'+x+' '+y+' L'+tx+' '+ty;
  if (wrapWidth && Math.abs(x-tx) > wrapWidth/2) {
    const shift = tx > x ? -wrapWidth : wrapWidth;
    d = 'M'+x+' '+y+' L'+(tx+shift)+' '+ty+' M'+(x-shift)+' '+y+' L'+tx+' '+ty;
  }
  path.setAttribute('d', d);
  path.setAttribute('class','network-cable cable-' + tier + ' wire-' + status);
  svg.append(path);
}

export function layoutNetwork(view) {
  if (!view.hostPins) return;
  const hosts = [...view.hostPins.values()], news = [...view.newsPins.values()], arcade = [...view.arcadePins.values()];
  const charts = [view.chart, ...view.stations.values()];
  const dims = charts.map(c => [c.clientWidth,c.clientHeight]);
  const key = [view.topologyKey,view.backbone,view.layout.clientWidth,view.layout.clientHeight,...dims.flat(),
    ...hosts.map(p => p.dataset.id + p.dataset.signature),...news.map(p=>p.dataset.placeId),...arcade.map(p=>p.dataset.eventId)].join('|');
  if (key === view.pinLayout) return;
  view.pinLayout = key;
  const centers = new Map(), hubs = new Map(), hubButtons = new Map();
  for (const [index,chart] of charts.entries()) {
    const [width,height] = dims[index];
    if (!width || !height) continue;
    const occupied = [];
    const select = items => items.filter(p => p.parentElement === chart);
    const localHosts = select(hosts), groups = new Map();
    for (const pin of localHosts) {
      if (!groups.has(pin.dataset.placeId)) groups.set(pin.dataset.placeId, []);
      groups.get(pin.dataset.placeId).push(pin);
    }
    function place(pin, center, radius) {
      const original = localCenter(pin,width,height);
      const positioned = nearby(center,occupied,width,height,radius);
      movePin(pin,original,positioned);
      occupied.push([...positioned,radius]);
      centers.set(pin,positioned);
    }
    for (const group of groups.values()) {
      group.forEach((pin,i) => {
        const [x,y] = localCenter(pin,width,height);
        place(pin,[x + (i % 3 - (Math.min(3,group.length)-1)/2)*15, y+Math.floor(i/3)*15],7);
      });
    }
    // Preserve a city's filing coordinates unless occupied by a host.
    for (const pin of select(news)) place(pin,localCenter(pin,width,height),8);
    for (const pin of select(view.buttons)) {
      place(pin,localCenter(pin,width,height),10);
      hubs.set(pin.dataset.id,centers.get(pin));
      hubButtons.set(pin.dataset.id,pin);
    }
    for (const pin of select(arcade)) place(pin,localCenter(pin,width,height),14);
    const svg = layer(chart,'atlas-local-links');
    svg.replaceChildren();
    for (const pin of localHosts) {
      const hub = hubs.get(pin.dataset.region);
      if (hub) cable(svg,centers.get(pin),hub,pin.dataset.cable,pin.dataset.status, chart === view.chart ? width : 0);
    }
    if (chart === view.chart) {
      for (const [a,b] of view.trunks) if (earthMarkers[a] && earthMarkers[b]) cable(svg,hubs.get(a),hubs.get(b),view.backbone,'trunk',width);
    }
  }
  // Trunks across charts follow the visible launcher in compact view, including when its local dialog is open.
  const svg = layer(view.layout,'atlas-space-trunks');
  svg.replaceChildren();
  const frame = view.layout.getBoundingClientRect();
  function screenCenter(id) {
    let element = hubButtons.get(id);
    if (!element || element.closest('dialog')) element = view.layout.querySelector('[data-space-open="'+id+'"]');
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    return rect.width && rect.height ? [rect.x + rect.width/2-frame.x,rect.y+rect.height/2-frame.y] : null;
  }
  for (const [a,b] of view.trunks) if (!earthMarkers[a] || !earthMarkers[b]) {
    const from = screenCenter(a), to = screenCenter(b);
    if (from && to) cable(svg,from,to,view.backbone,'trunk');
  }
}
