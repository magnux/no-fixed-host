import { placesByRegion } from '../game/places.js';
import { REGIONS } from '../game/content.js';
import { catalogLabel } from './localization.js';
import { icon } from './icons.js';
import './space-maps.css';

// Coordinates on each local chart (percent from its top left). Orbit and deep-space
// tracks are schematic. The lunar chart places landmarks on the visible near side.
const sectors = {
  orbit: {
    'polar-orbit': [43, 16], 'equatorial-orbit': [72, 53], 'molniya-orbit': [74, 20],
    'dawn-dusk-orbit': [31, 31], 'geostationary-arc': [80, 68],
  },
  moon: {
    'mare-imbrium': [44, 26], 'tycho': [47, 74], 'shackleton': [50, 93],
    'oceanus-procellarum': [25, 40], 'mare-crisium': [78, 40], 'copernicus': [38, 45],
  },
  farReaches: {
    'kuiper-belt': [33, 59], 'oort-cloud': [85, 24], 'sedna': [72, 33],
    'heliopause': [50, 78], 'scattered-disc': [65, 60],
  },
  transdimensional: {
    'mirror-fold': [24, 39], 'null-meridian': [50, 18], 'klein-loop': [76, 39],
    'parallax-seam': [66, 75], 'echo-plane': [33, 74],
  },
};

export function spacePoint(place) {
  return sectors[place?.region]?.[place.id.split('/')[1]];
}

const artwork = {
  orbit: `<circle class="chart-body" cx="80" cy="64" r="24"/><g class="chart-contours"><ellipse cx="80" cy="64" rx="13" ry="24"/><ellipse cx="80" cy="64" rx="24" ry="8"/><path d="M56 64h48m-24-24v48"/></g>
    <g class="chart-orbits"><ellipse cx="80" cy="64" rx="62" ry="18" transform="rotate(12 80 64)"/><ellipse cx="80" cy="64" rx="18" ry="50" transform="rotate(-17 80 64)"/><ellipse cx="89" cy="55" rx="55" ry="22" transform="rotate(-35 89 55)"/></g>`,
  moon: `<circle class="chart-body" cx="80" cy="64" r="55"/><g class="chart-contours"><ellipse cx="80" cy="64" rx="28" ry="55"/><ellipse cx="80" cy="64" rx="55" ry="20"/><path d="M25 64h110m-55-55v110"/></g>
    <g class="chart-maria"><path d="M40 43q9-14 17-11l7 8-4 8-11 5-7 11-8-4zM62 30q2-9 13-9l9 5-3 10-13 3zM85 44l6-9 10 2 4 9-6 7-5-3-7 7-8-5z"/><ellipse cx="124" cy="48" rx="6" ry="8"/></g>
    <g class="chart-craters"><circle cx="61" cy="58" r="3"/><circle cx="76" cy="94" r="4"/><path d="m68 89 4 3m7 6 6 4m-10-4-1 6"/><ellipse cx="49" cy="83" rx="4" ry="3"/><ellipse cx="107" cy="75" rx="5" ry="4"/><circle cx="95" cy="99" r="2"/></g>`,
  farReaches: `<g class="chart-orbits"><path d="M13 85q42-61 108-46M14 93q43-75 117-61M15 103q44-87 128-78"/><ellipse cx="62" cy="68" rx="62" ry="23" transform="rotate(-26 62 68)"/><ellipse cx="39" cy="79" rx="22" ry="7" transform="rotate(-23 39 79)"/></g>
    <g class="chart-belt"><path d="M26 76q32-32 74-35M27 81q27-29 70-35M28 86q37-39 77-37"/><path d="M64 104q61-34 75-70"/></g><circle class="chart-sun" cx="39" cy="78" r="3"/>`,
  transdimensional: `<g class="chart-orbits"><path d="m19 51 61-36 61 36-61 36zm0 0v31l61 34 61-34V51m-61 36v29M80 15v31m-61 36 61-36 61 36"/><path d="m42 52 38-22 38 22-38 23zm0 0v25l38 22 38-22V52m-38 23v24"/></g>
    <g class="chart-fold"><path d="m27 48 53 31 52-31M80 21v16m0 51v24M36 87l44-26 44 26"/></g>`,
};

function landmarks(id) {
  return placesByRegion[id].map(place => {
    const [x,y] = spacePoint(place);
    return `<span class="space-place" data-place="${place.id}" title="${place.name}" style="left:${x}%;top:${y}%"></span>`;
  }).join('');
}

export function spaceStation(id, destination, glyph) {
  const name = catalogLabel(REGIONS[id].name);
  const title = `${name} · ${catalogLabel('Network map')}`;
  return `<div class="atlas-station" data-station="${id}">
    <button class="atlas-outpost space-launch" type="button" data-space-open="${id}" aria-haspopup="dialog" aria-label="${title}">
      <svg class="atlas-glyph" aria-hidden="true" viewBox="0 0 48 48">${glyph}</svg><span>${name}</span><small class="space-launch-count"></small><span class="space-launch-lock" hidden>${icon('lock')}</span>
    </button>
    <section class="space-sheet" aria-label="${title}"><header class="space-caption"><strong>${name}</strong><button class="space-close" type="button" aria-label="${catalogLabel('Close')}">×</button></header>
      <div class="space-surface"><div class="space-chart" data-space-chart="${id}"><svg class="space-art" aria-hidden="true" viewBox="0 0 160 128" preserveAspectRatio="none">${artwork[id]}</svg>${landmarks(id)}${destination(id)}</div></div>
    </section><dialog class="space-dialog" aria-label="${title}"></dialog>
  </div>`;
}

export function mountSpaceMaps(view) {
  view.field = view.layout.parentElement;
  sizeSpaceMaps(view);
  view.observer.observe(view.field);
  for (const chart of view.stations.values()) {
    const station = chart.closest('.atlas-station');
    const launch = station.querySelector('.space-launch');
    const sheet = station.querySelector('.space-sheet');
    const dialog = station.querySelector('.space-dialog');
    const close = sheet.querySelector('.space-close');
    launch.addEventListener('click', () => {
      dialog.append(sheet);
      dialog.showModal();
      close.focus();
    });
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target === dialog || event.target.closest('button[data-action]:not(:disabled)')) dialog.close();
    });
    dialog.addEventListener('close', () => {
      if (sheet.contains(view.hint)) view.chart.append(view.hint);
      station.insertBefore(sheet, dialog);
      if (sheet.contains(view.hovered)) view.hovered = null;
      if (sheet.contains(view.focused)) view.focused = null;
      if (!view.hovered && !view.focused) view.hint.hidden = true;
    });
    view.observer.observe(chart);
  }
}

// A 2:1 globe sometimes leaves gutters even at modest viewport sizes. On broad
// 21:9 desktops the side docks can consume much of that surplus: reserving a
// small rail still leaves more than a thousand pixels for Earth's geography.
export function sizeSpaceMaps(view) {
  const field = view.field;
  if (!field) return;
  const {clientWidth:width, clientHeight:height} = field;
  const wide = matchMedia('(min-width:65rem) and (min-height:37rem)').matches &&
    height > 0 && width >= 900 && (width - 2 * height >= 254 || (width >= 1480 && width / height >= 1.65));
  if (view.layout.hasAttribute('data-space-wide') === wide) return;
  view.layout.toggleAttribute('data-space-wide', wide);
  if (wide) view.layout.querySelector('.space-dialog[open]')?.close();
}

export function updateSpaceLaunchers(view) {
  for (const chart of view.stations.values()) {
    const station = chart.closest('.atlas-station');
    const hub = chart.querySelector('.space-map-hub');
    const launch = station.querySelector('.space-launch');
    if (launch.dataset.summary === hub.dataset.summary) continue;
    launch.dataset.summary = hub.dataset.summary;
    launch.dataset.status = hub.dataset.status;
    launch.dataset.trace = hub.dataset.trace;
    launch.querySelector('.space-launch-lock').hidden = !hub.disabled;
    const count = hub.querySelector('.atlas-count').textContent;
    launch.querySelector('.space-launch-count').textContent = count === '0' ? '' : count;
    const description = hub.getAttribute('aria-description') || '';
    launch.title = description;
    launch.setAttribute('aria-description', description);
    hub.closest('.space-sheet').dataset.locked = String(hub.disabled);
  }
}
