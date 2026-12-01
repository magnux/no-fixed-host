import { geographyRoll } from '../game/geography.js';
import { earthMarkers } from './atlas-markers.js';

const orbitalDistance = { orbit: 1, moon: 2, farReaches: 3, transdimensional: 4 };
const unit = (seed, key) => (geographyRoll(seed, 'atlas/' + key) + .5) / 0x100000000;

function gaussian(seed, key) {
  return Math.sqrt(-2 * Math.log(unit(seed, key + '/r'))) * Math.cos(2 * Math.PI * unit(seed, key + '/a'));
}

function distance(a, b) {
  const x = earthMarkers[a], y = earthMarkers[b];
  if (!x || !y) return 85 * Math.abs((orbitalDistance[a] || 0) - (orbitalDistance[b] || 0));
  const longitude = Math.abs(x[0] - y[0]);
  return Math.hypot(Math.min(longitude, 360 - longitude) * Math.cos((x[1] + y[1]) * Math.PI / 360), x[1] - y[1]);
}

// Connect every occupied hub with a short geographic backbone. A normally sampled
// target degree adds local mesh and a few long shortcuts without a complete graph.
export function regionalLinks(ids, seed) {
  const regions = [...new Set(ids)].sort();
  const links = [], used = new Set(), pairs = [];
  const degree = new Map(regions.map(id => [id, 0]));
  const component = new Map(regions.map(id => [id, id]));
  function join(pair) {
    used.add(pair.key);
    links.push([pair.a, pair.b]);
    degree.set(pair.a, degree.get(pair.a) + 1);
    degree.set(pair.b, degree.get(pair.b) + 1);
  }
  for (const [i, a] of regions.entries()) {
    for (const b of regions.slice(i+1)) {
      const key = a + '/' + b;
      pairs.push({a, b, key, distance: distance(a,b) * Math.exp(.22 * gaussian(seed,key))});
    }
  }
  pairs.sort((a,b) => a.distance - b.distance || a.key.localeCompare(b.key));
  for (const pair of pairs) {
    const ca = component.get(pair.a), cb = component.get(pair.b);
    if (ca === cb) continue;
    join(pair);
    for (const id of regions) if (component.get(id) === cb) component.set(id, ca);
  }
  const cap = regions.length - 1 + Math.floor(regions.length / 2);
  if (regions.length >= 5) {
    const far = pairs.slice(Math.floor(pairs.length * .65)).filter(pair => !used.has(pair.key));
    if (far.length) join(far[Math.floor(unit(seed, 'shortcut/' + regions.join('/')) * far.length)]);
  }
  const target = id => Math.max(2, Math.min(5, Math.round(3 + .8 * gaussian(seed, 'degree/' + id))));
  for (const pair of pairs) {
    if (links.length >= cap) break;
    if (!used.has(pair.key) && degree.get(pair.a) < target(pair.a) && degree.get(pair.b) < target(pair.b)) join(pair);
  }
  return links;
}

export function backboneTier(completed) {
  if (completed.includes('quantumEntanglement')) return 'optical';
  if (completed.includes('internetTrafficManipulation')) return 'backbone';
  if (completed.includes('clusterNetworking')) return 'switched';
  return 'basic';
}

export const networkCable = {
  highSpeedInternet: 'broadband', interconnectionSwitch: 'switched',
  networkBackbone: 'backbone', quantumEntanglement: 'optical',
};
