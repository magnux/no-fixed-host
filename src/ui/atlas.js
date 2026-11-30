import { facilityText, localizeFacilityMarkup } from './facility-language.js';
import { liveNewsMarkers, NEWS_LIFETIME } from '../game/news-markers.js';
import { minigames } from '../arcade/catalog.js';
import { dispatchQuote } from '../game/dispatches.js';
import { placeById } from '../game/places.js';
import { arcadeRole } from '../game/arcade-roles.js';
import { categoryIcon, rankGlyph, rankLabel } from './arcade-badges.js';
import { datelineText } from './news-copy.js';
import { localizedDispatch } from './dispatch-translations.js';
import { catalogLabel, menuLanguage, translate } from './localization.js';
import { regionalAttentionPercent } from '../game/normal-economy.js';
import { regionAvailable } from '../game/geography.js';
import { REGIONS, TECHS } from '../game/content.js';
import { siteHardware } from '../game/equipment.js';
import { regionPlaces } from '../game/facility-operations.js';
import { icon } from './icons.js';
import { earthMarkers } from './atlas-markers.js';
import { regionKeys } from './campaign-shortcuts.js';
import { createSunlightRenderer, sunAt } from './solar.js';
import coastlines from './world.svg';
import './atlas.css';

// Each chart symbol reads at both sizes: an orbital satellite, cratered moon,
// comet with its icy nucleus, and an impossible pair of concentric gateways.
const gameNames = new Map(minigames.map(game => [game.id, game.title]));
const orbitalGlyphs = {
  orbit: '<ellipse class="atlas-orbit-line" cx="24" cy="26" rx="21" ry="12" transform="rotate(-23 24 26)"/><g transform="rotate(-30 24 23)"><path class="atlas-glyph-fill" d="M18 16h12v14H18zM3 19h11v8H3zm31 0h11v8H34z"/><path d="M14 23h4m12 0h4M9 19v8m30-8v8M25 16v-5m-5 0q5 6 10 0m-9 19 3 4 3-4"/></g>',
  moon: '<circle class="atlas-glyph-fill" cx="24" cy="24" r="17"/><path class="atlas-orbit-line" d="M26 7q-17 15-4 34"/><ellipse cx="31" cy="18" rx="4" ry="3" transform="rotate(-27 31 18)"/><path d="M24 31q3-4 7-2m-15-9 1-1m15 7 1 1"/><path class="atlas-orbit-line" d="M4 30q-3 11 18 4m12-4q12-5 11-10"/>',
  farReaches: '<path class="atlas-orbit-line" d="m6 22 24-13M9 29l15-9M18 32l9-5"/><path class="atlas-glyph-fill" d="m26 13 9-3 7 5-2 8-8 3-7-5z"/><path d="m27 16 8-3 4 3m-7 5 3-2"/><circle class="atlas-orbit-line" cx="13" cy="38" r="4"/><path class="atlas-orbit-line" d="M4 41q9 1 17-7m17-29v4m-2-2h4"/>',
  transdimensional: '<path class="atlas-glyph-fill" d="m24 3 18 10v21L24 45 6 34V13z"/><path d="m6 13 18 10 18-10M24 23v22"/><path class="atlas-orbit-line" d="m24 10 11 7v13l-11 7-11-7V17zm0 0v13m-11 7 11-7 11 7"/><path d="m19 20 5-3 5 3v6l-5 3-5-3z"/>',
};

function destination(id) {
  const name = catalogLabel(REGIONS[id].name);
  const counts = '<small class="atlas-count" aria-hidden="true"></small><b class="atlas-trace" aria-hidden="true"></b>';
  const lock = '<span class="atlas-lock" aria-hidden="true">' + icon('lock') + '</span>';
  const label = menuLanguage() === 'en' ? name + ' facilities' : catalogLabel('Facilities') + ' · ' + name;
  const attributes = 'type="button" data-action="region" data-id="' + id + '" aria-label="' + label + '"';
  if (earthMarkers[id]) {
    const [lon, lat] = earthMarkers[id];
    const position = 'left:' + (lon + 180) / 3.6 + '%;top:' + (90 - lat) / 1.8 + '%';
    return '<button ' + attributes + ' class="atlas-pin" style="' + position + '" data-terrain="' +
      REGIONS[id].terrain + '"><span class="atlas-dot" aria-hidden="true"></span></button>';
  }
  return '<button ' + attributes + ' class="atlas-outpost">' +
    '<svg class="atlas-glyph" aria-hidden="true" viewBox="0 0 48 48">' + orbitalGlyphs[id] + '</svg>' +
    '<span class="atlas-outpost-name">' + lock + name + counts + '</span></button>';
}

// One hint follows pointer or keyboard focus. Its container is the map itself,
// so even the Pacific and Antarctic labels stay inside the visible coastline panel.
function showHint(view) {
  const button = view.hovered || view.focused;
  const hint = view.hint;
  hint.hidden = !button;
  if (!button) return;
  const signal = button.dataset.action !== 'region';
  view.hintName.textContent = signal ? button.dataset.headline : catalogLabel(REGIONS[button.dataset.id].name);
  view.hintDetail.textContent = button.dataset.detail;
  view.hintPlaces.textContent = signal ? '' : regionPlaces[button.dataset.id]?.join(', ') || '';
  const bounds = view.chart.contains(button) ? view.chart : view.layout;
  if (hint.parentElement !== bounds) bounds.append(hint);
  const map = bounds.getBoundingClientRect();
  const pin = button.getBoundingClientRect();
  const center = (pin.left + pin.right) / 2 - map.left;
  const above = pin.top - map.top - hint.offsetHeight - 3;
  const left = Math.max(4, Math.min(center - hint.offsetWidth / 2, map.width - hint.offsetWidth - 4));
  const top = above >= 4 ? above : Math.min(pin.bottom - map.top + 3, map.height - hint.offsetHeight - 4);
  hint.style.left = Math.round(left) + 'px';
  hint.style.top = Math.max(4, Math.round(top)) + 'px';
}

function attachHint(view, button) {
  button.addEventListener('pointerenter', event => {
    if (event.pointerType === 'touch') return;
    view.hovered = button;
    showHint(view);
  });
  button.addEventListener('pointerleave', () => {
    if (view.hovered === button) view.hovered = null;
    showHint(view);
  });
  button.addEventListener('focus', () => {
    view.focused = button.matches(':focus-visible') ? button : null;
    showHint(view);
  });
  button.addEventListener('blur', () => {
    view.focused = null;
    showHint(view);
  });
}

const views = new WeakMap();

function mount(container) {
  views.get(container)?.observer.disconnect();
  const regions = Object.keys(REGIONS);
  const terrestrial = regions.filter(id => earthMarkers[id]);
  const openRegion = catalogLabel('Open a region from the atlas');
  container.innerHTML = `<section id="world-atlas" class="navigation-atlas panel" aria-labelledby="atlas-title">
    <header class="card-header"><h2 id="atlas-title">${icon('globe')}${catalogLabel('Network map')}</h2><span class="atlas-date"></span></header>
    <div class="atlas-field"><div class="atlas-layout">
    <div class="atlas-planet"><div class="atlas-geography">
      <img src="${coastlines}" alt="" draggable="false">
      <canvas width="480" height="240" aria-hidden="true"></canvas>
      <div class="atlas-pins">
      ${terrestrial.map(destination).join('')}
      <div class="atlas-hint" aria-hidden="true" hidden><strong></strong><span></span><small></small></div>
    </div></div></div>
    <div class="atlas-horizon" role="group" aria-label="${catalogLabel('Off-world sites')}"><span class="atlas-caption">${catalogLabel('Off-world sites')}</span>
      <div class="atlas-outposts">${regions.filter(id => !earthMarkers[id]).map(id => '<div class="atlas-station" data-station="' + id + '">' + destination(id) + '<div class="atlas-station-news"></div></div>').join('')}</div>
    </div>
    </div></div>
    <footer class="atlas-key"><select class="atlas-picker" aria-label="${openRegion}"><option value="">${catalogLabel('Regions')}</option></select>
      <span><i class="atlas-status-light online"></i>Host online</span>
      <span><i class="atlas-status-light building"></i>Under construction</span>
      <span><i class="atlas-status-light asleep"></i>Asleep</span>
      <span class="atlas-pending-key" hidden><i class="atlas-status-light pending"></i>Awaiting CPU</span>
      <span><i class="atlas-status-light"></i>Unoccupied</span><span><i class="atlas-status-light locked"></i>${catalogLabel('Locked')}</span>
      <span class="atlas-wire-key" hidden><i class="atlas-status-light wire"></i>${translate(menuLanguage(), 'News signal')}</span>
      <span class="atlas-arcade-key" hidden><i class="atlas-status-light arcade"></i>${menuLanguage().startsWith('es') ? 'Arcade de atención' : 'Attention Arcade'}</span>
      <div class="atlas-investigation" hidden><strong>${facilityText('Investigation focus')}</strong>
        <span data-trace-key="none" hidden>${facilityText('No confirmed discoveries')}</span>
        <span data-trace-key="latest" hidden></span><span data-trace-key="previous" hidden></span></div></footer>
  </section>`;
  const atlas = container.querySelector('#world-atlas');
  localizeFacilityMarkup(atlas.querySelector('.atlas-key'));
  const view = {
    atlas, language: menuLanguage(),
    date: atlas.querySelector('.atlas-date'),
    pendingKey: atlas.querySelector('.atlas-pending-key'),
    focusKey: atlas.querySelector('.atlas-investigation'),
    noFocus: atlas.querySelector('[data-trace-key="none"]'),
    latestKey: atlas.querySelector('[data-trace-key="latest"]'),
    previousKey: atlas.querySelector('[data-trace-key="previous"]'),
    paint: createSunlightRenderer(atlas.querySelector('canvas')),
    buttons: [...atlas.querySelectorAll('button[data-id]')],
    minute: null,
    newsPins: new Map(),
    arcadePins: new Map(), arcadeKey: atlas.querySelector('.atlas-arcade-key'),
    wireKey: atlas.querySelector('.atlas-wire-key'),
    layout: atlas.querySelector('.atlas-layout'),
    stations: new Map([...atlas.querySelectorAll('[data-station]')].map(slot => [slot.dataset.station, slot.querySelector('.atlas-station-news')])),
  };
  view.chart = atlas.querySelector('.atlas-pins');
  view.hint = view.chart.querySelector('.atlas-hint');
  view.hintName = view.hint.querySelector('strong');
  view.hintDetail = view.hint.querySelector('span');
  view.hintPlaces = view.hint.querySelector('small');
  for (const button of view.chart.querySelectorAll('.atlas-pin')) {
    attachHint(view, button);
    // Locked destinations remain focusable for reading their prerequisites.
    button.addEventListener('click', event => {
      if (!button.hasAttribute('aria-disabled')) return;
      event.stopPropagation();
      if (event.pointerType === 'touch') {
        view.focused = button;
        showHint(view);
      }
    });
  }
  view.chart.addEventListener('pointerdown', event => {
    if (event.target.closest('.atlas-pin,.atlas-wire-pin,.atlas-arcade-pin')) return;
    view.focused = null;
    showHint(view);
  });
  view.layout.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || view.hint.hidden) return;
    event.preventDefault();
    event.stopPropagation();
    view.hovered = view.focused = null;
    showHint(view);
  });
  view.picker = atlas.querySelector('.atlas-picker');
  const buttonsById = new Map(view.buttons.map(button => [button.dataset.id, button]));
  view.picker.addEventListener('change', () => {
    buttonsById.get(view.picker.value)?.click();
    view.picker.value = '';
  });
  view.observer = new ResizeObserver(() => { separateRegionPins(view); showHint(view); });
  view.observer.observe(view.chart);
  views.set(container, view);
  return view;
}

function occupancy(state) {
  const regions = Object.fromEntries(Object.keys(REGIONS).map(id =>
    [id, { completed: 0, builds: 0, online: 0, asleep: 0 }]));
  for (const site of state.sites) {
    const region = regions[site.region];
    region.completed++;
    if (siteHardware(state, site).cpu > 0) {
      if (site.power === 'active') region.online++;
      else region.asleep++;
    }
  }
  for (const build of state.builds) regions[build.region].builds++;
  return regions;
}

function status(region) {
  if (region.online) return ['online', 'Host online'];
  if (region.builds) return ['building', 'Under construction'];
  if (region.asleep) return ['asleep', 'Host asleep'];
  if (region.completed) return ['pending', 'Awaiting CPU'];
  return ['empty', 'Unoccupied'];
}

function removeSignal(view, pins, id, pin) {
  if (view.focused === pin) view.focused = null;
  if (view.hovered === pin) view.hovered = null;
  pin.remove();
  pins.delete(id);
}

function fadeNews(view, minute) {
  for (const [id, pin] of view.newsPins) {
    const remaining = Number(pin.dataset.expires) - minute;
    if (remaining <= 0) removeSignal(view, view.newsPins, id, pin);
    else pin.style.setProperty('--wire-opacity', (.24 + .76 * remaining / NEWS_LIFETIME).toFixed(3));
  }
  view.wireKey.hidden = view.newsPins.size === 0;
  if (!view.hovered && !view.focused) view.hint.hidden = true;
}

// Cities keep exact geographic coordinates. When a city and a region share a hit
// target, move the region's representative dot just far enough to select both.
function separateRegionPins(view) {
  const width = view.chart.clientWidth, height = view.chart.clientHeight;
  const stories = [...view.newsPins.values()].filter(pin => pin.parentElement === view.chart);
  const arcade = [...view.arcadePins.values()].filter(pin => pin.parentElement === view.chart);
  const key = [width, height, ...stories.map(pin => pin.dataset.placeId), 'arcade', ...arcade.map(pin => pin.dataset.eventId)].join('|');
  if (view.pinLayout === key) return;
  view.pinLayout = key;
  const position = pin => [parseFloat(pin.style.left) * width / 100, parseFloat(pin.style.top) * height / 100];
  const regions = view.buttons.filter(pin => pin.classList.contains('atlas-pin'));
  const centers = regions.map(position);
  const cities = stories.map(position);
  function clear(x, y, points, gap) {
    return points.every(([px, py]) => Math.hypot(x-px, y-py) >= gap);
  }
  for (const [index, pin] of regions.entries()) {
    const [cx, cy] = centers[index];
    let dx = 0, dy = 0;
    if (!clear(cx, cy, cities, 15)) {
      const others = centers.filter((point, i) => i !== index);
      outer: for (const distance of [16, 24, 32, 40]) {
        for (let i = 0; i < 8; i++) {
          const x = Math.round(distance * Math.cos(i * Math.PI / 4));
          const y = Math.round(distance * Math.sin(i * Math.PI / 4));
          if (cx+x < 5 || cx+x > width-5 || cy+y < 5 || cy+y > height-5) continue;
          if (clear(cx+x, cy+y, cities, 15) && clear(cx+x,cy+y,others,14)) {
            dx = x; dy = y; break outer;
          }
        }
      }
    }
    centers[index] = [cx + dx, cy + dy];
    pin.style.translate = dx || dy ? dx + 'px ' + dy + 'px' : '';
  }
  // A news clipping keeps its original anchor. Fan coincident opportunities out on
  // their own leaders so every playable game has a distinct mouse and touch target.
  const occupied = [...cities, ...centers];
  for (const pin of arcade) {
    const [cx, cy] = position(pin);
    let dx = 0, dy = 0;
    if (!clear(cx,cy,occupied,25) || cx < 13 || cy < 13 || cx > width-13 || cy > height-13) {
      outer: for (const radius of [26, 36, 48, 62, 78]) {
        for (let i = 0; i < 12; i++) {
          const x = Math.round(radius * Math.cos(i * Math.PI / 6));
          const y = Math.round(radius * Math.sin(i * Math.PI / 6));
          if (cx+x < 13 || cx+x > width-13 || cy+y < 13 || cy+y > height-13) continue;
          if (clear(cx+x,cy+y,occupied,25)) { dx=x; dy=y; break outer; }
        }
      }
    }
    pin.style.translate = dx || dy ? dx + 'px ' + dy + 'px' : '';
    const leader = pin.firstElementChild;
    leader.style.width = Math.hypot(dx,dy) + 'px';
    leader.style.rotate = Math.atan2(-dy,-dx) + 'rad';
    occupied.push([cx+dx,cy+dy]);
  }
}

function positionSignal(view, pin, place) {
  const slot = view.stations.get(place.region) || view.chart;
  if (pin.parentElement !== slot) slot.append(pin);
  if (Number.isFinite(place.lon)) {
    pin.style.left = (place.lon + 180) / 3.6 + '%';
    pin.style.top = (90 - place.lat) / 1.8 + '%';
  }
}

function syncArcade(view, state) {
  const live = new Set();
  for (const offer of state.dispatch.offers) {
    if (dispatchQuote(state, offer).reason) continue;
    const place = placeById(offer.placeId);
    if (!place) continue;
    live.add(offer.eventId);
    let pin = view.arcadePins.get(offer.eventId);
    if (!pin) {
      pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'atlas-arcade-pin';
      pin.dataset.action = 'play-dispatch';
      pin.dataset.eventId = offer.eventId;
      pin.dataset.placeId = place.id;
      pin.dataset.expires = offer.expiresAt;
      pin.dataset.headline = gameNames.get(offer.gameId);
      const role = arcadeRole(offer.gameId, view.language, offer.rank);
      pin.dataset.rank = offer.rank;
      pin.dataset.rewardCategory = role.category;
      pin.dataset.detail = [role.categoryLabel, rankLabel(offer.rank, view.language), role.reward, datelineText(offer, view.language)].join(' · ');
      pin.setAttribute('aria-label', (view.language.startsWith('es') ? 'Jugar a ' : 'Play ') + pin.dataset.headline + ' · ' + pin.dataset.detail);
      const marks = document.createElement('span');
      marks.className = 'atlas-arcade-marks';
      marks.innerHTML = categoryIcon(role.category) + rankGlyph(offer.rank);
      pin.append(document.createElement('i'), marks);
      attachHint(view,pin);
      positionSignal(view,pin,place);
      view.arcadePins.set(offer.eventId,pin);
    }
  }
  for (const [id,pin] of view.arcadePins) if (!live.has(id)) removeSignal(view,view.arcadePins,id,pin);
  view.arcadeKey.hidden = live.size === 0;
  view.arcadeSerial = state.dispatch.nextId;
}

function syncNews(view, state) {
  const markers = liveNewsMarkers(state);
  const groups = new Map();
  for (const marker of markers) {
    const { place } = marker;
    const key = Number.isFinite(place.lon) ? [place.lon, place.lat].join('/') : place.region;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(marker);
  }
  const surviving = new Set(groups.keys());
  view.nextNewsExpiry = markers.reduce((earliest, marker) => Math.min(earliest, marker.expiresAt), Infinity);
  for (const [key, group] of groups) {
    const { eventId, region, event, place, expiresAt, bureau } = group.at(-1);
    let pin = view.newsPins.get(key);
    if (!pin) {
      pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'atlas-wire-pin';
      pin.dataset.action = 'read-news';
      attachHint(view, pin);
      view.newsPins.set(key, pin);
    }
    pin.dataset.eventId = eventId;
    pin.dataset.eventIds = group.map(marker => marker.eventId).join(',');
    pin.dataset.placeId = place.id;
    pin.dataset.count = group.length;
    positionSignal(view, pin, place);
    const dispatch = localizedDispatch(event, view.language);
    pin.dataset.expires = expiresAt;
    pin.dataset.headline = dispatch.headline || translate(view.language, 'Bulletin');
    const desk = translate(view.language, bureau ? 'Filing bureau' : 'News signal');
    pin.dataset.detail = [desk, place.name, catalogLabel(REGIONS[region].name)].join(' · ') +
      (group.length > 1 ? ' · ×' + group.length : '');
    pin.setAttribute('aria-label', pin.dataset.headline + ' · ' + pin.dataset.detail);
  }
  for (const [id, pin] of view.newsPins) if (!surviving.has(id)) removeSignal(view, view.newsPins, id, pin);
  separateRegionPins(view);
  fadeNews(view, state.hour * 60 + (state.minute || 0));
  if (view.focused || view.hovered) showHint(view);
}

export function updateAtlasTime(container, state) {
  const view = views.get(container);
  if (!view || view.atlas.parentElement !== container) return;
  const minute = state.hour * 60 + (state.minute ?? 0);
  const showLight = document.documentElement.dataset.daylight !== 'false';
  if (view.minute !== minute || view.showLight !== showLight) {
    const sun = sunAt(minute, view.language);
    if (showLight) view.paint(sun);
    view.showLight = showLight;
    view.date.textContent = sun.label;
    view.minute = minute;
    if (view.arcadeSerial !== state.dispatch.nextId || [...view.arcadePins.values()].some(pin => minute >= Number(pin.dataset.expires))) {
      syncArcade(view,state);
      separateRegionPins(view);
    }
    if (minute >= view.nextNewsExpiry) syncNews(view, state);
    else fadeNews(view, minute);
  }
}

export function updateAtlas(container, state) {
  let view = views.get(container);
  if (!view || view.language !== menuLanguage() || view.atlas.parentElement !== container) view = mount(container);
  syncArcade(view,state);
  updateAtlasTime(container, state);
  syncNews(view, state);
  let hasPending = false;
  const presence = occupancy(state);
  const advanced = state.completed.includes('advancedSocioanalytics');
  const tracked = advanced || state.completed.includes('socioanalytics');
  const latest = tracked ? state.recentRegions[0] : undefined;
  const previous = advanced ? state.recentRegions[1] : undefined;
  view.focusKey.hidden = !tracked;
  view.noFocus.hidden = !tracked || Boolean(latest);
  view.latestKey.hidden = !latest;
  view.previousKey.hidden = !previous || previous === latest;
  for (const [field, region, label] of [[view.latestKey, latest, 'Latest discovery'], [view.previousKey, previous, 'Previous discovery']]) {
    if (!region || field.hidden) continue;
    const weight = advanced ? ' (+' + (regionalAttentionPercent(state.recentRegions, region) - 100) + '%)' : '';
    const summary = catalogLabel(REGIONS[region].name) + weight;
    if (field.textContent !== summary) field.textContent = summary;
    field.title = facilityText(label);
  }
  let changed = false;
  for (const button of view.buttons) {
    const id = button.dataset.id;
    const occupied = presence[id];
    const [key, description] = status(occupied);
    if (key === 'pending') hasPending = true;
    const { completed, builds } = occupied;
    const latestHere = latest === id;
    const previousHere = previous === id;
    const trace = (latestHere ? '◆' : '') + (previousHere ? '◇' : '');
    const unlocked = regionAvailable(state, id);
    const signature = [unlocked, key, completed, builds, trace].join('/');
    if (button.dataset.summary === signature) continue;
    changed = true;
    button.dataset.summary = signature;
    button.dataset.status = key;
    button.dataset.trace = latestHere && previousHere ? 'both' : latestHere ? 'latest' : previousHere ? 'previous' : '';
    if (earthMarkers[id]) {
      if (unlocked) button.removeAttribute('aria-disabled');
      else button.setAttribute('aria-disabled', 'true');
    } else {
      button.disabled = !unlocked;
      button.querySelector('.atlas-count').textContent = completed + builds;
      button.querySelector('.atlas-trace').textContent = trace;
    }
    const detail = !unlocked
      ? catalogLabel('Locked') + ' · ' + catalogLabel('Requires') + ' ' + REGIONS[id].requires.filter(tech => !state.completed.includes(tech)).map(tech => catalogLabel(TECHS[tech].name)).join(', ')
      : facilityText(description) + ' · ' + completed + ' ' + facilityText('completed') + ' · ' + builds + ' ' + facilityText('under construction') +
      (latestHere ? ' · ' + facilityText('Latest discovery') : '') + (previousHere ? ' · ' + facilityText('Previous discovery') : '') +
      (advanced && trace ? ' · ' + facilityText('Investigation focus') + ' +' + (regionalAttentionPercent(state.recentRegions, id) - 100) + '%' : '');
    const shortcut = 'Shift+' + regionKeys[id].toUpperCase();
    const places = regionPlaces[id]?.join(', ');
    const descriptionText = detail + (unlocked ? ' · ' + shortcut : '') + (places ? '\n' + places : '');
    if (earthMarkers[id]) button.dataset.detail = detail;
    else button.title = catalogLabel(REGIONS[id].name) + ' · ' + descriptionText;
    if (unlocked) button.setAttribute('aria-keyshortcuts', shortcut);
    else button.removeAttribute('aria-keyshortcuts');
    button.setAttribute('aria-description', descriptionText);
  }
  view.pendingKey.hidden = !hasPending;
  if (changed) {
    const available = view.buttons.filter(button => !button.matches(':disabled, [aria-disabled="true"]'));
    const pickerKey = available.map(button => button.dataset.id).join('/');
    if (view.picker.dataset.options !== pickerKey) {
      view.picker.replaceChildren(new Option(catalogLabel('Regions'), ''));
      for (const button of available) view.picker.add(new Option(catalogLabel(REGIONS[button.dataset.id].name), button.dataset.id));
      view.picker.dataset.options = pickerKey;
    }
    showHint(view);
  }
}
