import { ARCADE_ROLES } from './arcade-roles.js';
import { REGIONS, TECHS, SITE_TYPES } from './content.js';
import { geographyRoll, regionalSpec } from './geography.js';
import { drawPlace, placeById } from './places.js';
import { siteHardware } from './equipment.js';
import { researchProjects } from './research-tasks.js';

const DAY = 1440;
const now = s => s.hour * 60 + s.minute;
const ground = r => ['urban','polar'].includes(REGIONS[r].terrain);
const cities = Object.keys(REGIONS).filter(region => REGIONS[region].terrain === 'urban');
const active = site => site.power === 'active';
const store = (site, order) => ({ region: site.region, siteId: site.id, orderId: order?.attentionKey ?? order?.id ?? null });
const fieldOrder = build => ({ region: build.region, siteId: build.id, orderId: build.id });

function fundedProject(p) {
  return !p.licensed && p.work < TECHS[p.id].work && (p.work > 0 || p.cashPaid > 0 || p.cpu > 0 || p.rental);
}

function options(s, id) {
  const siteTargets = predicate => s.sites.filter(predicate).map(site => store(site));
  const orders = predicate => [
    ...s.builds.filter(b => predicate(b.region, false)).map(fieldOrder),
    ...s.sites.flatMap(site => predicate(site.region, true)
      ? (site.installations || []).map(order => store(site, order)) : []),
  ];
  switch (id) {
    case 'first-jump': return s.sites.length > 1 ? siteTargets(site => REGIONS[site.region].terrain === 'urban') : [];
    case 'hide': return siteTargets(active);
    case 'soundings': return orders(r => ['ocean','trench'].includes(REGIONS[r].terrain));
    case 'night-shift': case 'rollout': return orders((r, hardware) => hardware && ground(r));
    case 'proof-of-pattern': return researchProjects(s).filter(fundedProject).map(p => ({ techId:p.id }));
    case 'orbital-insertion': return orders(r => r === 'moon');
    case 'clear-passage': return orders(r => r === 'farReaches');
    case 'laser-constellation': return orders(r => r === 'orbit' || r === 'moon');
    case 'dead-drop-circuit': case 'shadow-exchange': case 'toll-skimmer': return siteTargets(site => REGIONS[site.region].terrain === 'urban');
    case 'black-start': return s.freePlay ? [] : siteTargets(site => active(site) && regionalSpec(s, site.region, SITE_TYPES[site.type]).upkeep > 0);
    case 'ram-jam': return siteTargets(active);
    case 'escape-character': case 'neon-perimeter': case 'tell-them-im-weather': return [{}];
    default: return [];
  }
}

const orderBound = new Set(['soundings', 'night-shift', 'orbital-insertion', 'clear-passage', 'laser-constellation', 'rollout']);
export function attentionTargetAlive(state, offer) {
  if (offer.gameId === 'proof-of-pattern') return researchProjects(state).some(p => p.id === offer.techId && fundedProject(p));
  if (orderBound.has(offer.gameId)) return options(state, offer.gameId).some(t => t.orderId === offer.orderId && t.siteId === offer.siteId);
  if (offer.gameId === 'hide' || offer.gameId === 'black-start') return options(state,offer.gameId).some(t => t.siteId === offer.siteId);
  return true;
}

function offerLocation(state, target, seed) {
  const host = [...state.sites, ...state.builds].find(site => site.id === target.siteId);
  let place = placeById(host?.placeId);
  if (place && place.region === host.region) return place;
  let region = host?.region || target.region;
  // Locate a research review on a host capable of running the topic. Public
  // broadcasts and independent press opportunities can originate in any city.
  if (!region && target.techId) {
    const tech = TECHS[target.techId];
    const labs = state.sites.filter(site => active(site) && REGIONS[site.region].safety >= tech.safety &&
      (!tech.regions || tech.regions.includes(site.region)) && siteHardware(state,site).cpu > 0);
    const lab = labs.length ? labs[seed % labs.length] : null;
    place = placeById(lab?.placeId);
    if (place && place.region === lab.region) return place;
    region = lab?.region;
  }
  return drawPlace(seed, region || cities[seed % cities.length], 'arcade');
}

// Campaign business and news have their own random sequences. A deterministic draw here
// cannot change their next roll, even if the player never opens this dock.
export function issueAttention(state, ids, event = null, thin = false) {
  const d = state.dispatch;
  if (!d || state.status !== 'running') return;
  const minute = now(state);
  d.offers = d.offers.filter(o => o.expiresAt > minute);
  d.passed = d.passed.filter(o => o.expiresAt > minute);
  // Share one editorial slot per half-day across scheduled and facility prompts.
  // lastOffered includes unpublished slots, so a busy build queue cannot flood the dock.
  if (thin && Object.values(d.lastOffered).some(issued => minute - issued < DAY / 2)) return;
  const reserved = thin ? [...d.offers, ...d.passed] : d.offers;
  const candidates = [];
  for (const gameId of ids) {
    if (reserved.some(o => o.gameId === gameId && !o.used && attentionTargetAlive(state, o)) ||
        d.cooldowns[gameId] > minute) continue;
    let targets = options(state, gameId);
    if (event?.siteId) targets = targets.filter(t => t.siteId === event.siteId);
    if (!targets.length) continue;
    const seed = geographyRoll(state.regionSeed, 'attention/' + d.nextId + '/' + gameId + '/' + minute);
    candidates.push({ gameId, seed, previous: d.lastOffered[gameId] ?? -1, target: targets[seed % targets.length] });
  }
  candidates.sort((a,b) => a.previous - b.previous || a.seed - b.seed);
  const c = candidates[0];
  if (!c) return;
  const eventId = d.nextId++;
  const place = offerLocation(state, c.target, c.seed);
  // A separate keyed draw cannot influence the chosen game, location or simulation RNG.
  const rank = 1 + geographyRoll(state.regionSeed, 'arcade-rank/' + eventId) % 3;
  const offer = { eventId, rank, gameId:c.gameId, seed:c.seed, issuedAt:minute, expiresAt:minute + 3 * DAY,
    ...c.target, region:place.region, placeId:place.id };
  // Keep one eligible offer per pair, including offers triggered by building.
  // The unissued slot stays in rotation so a missed offer does not immediately
  // replace itself on the next trigger. The first campaign offer is guaranteed.
  const pair = Math.floor((eventId - 2) / 2);
  const passes = thin && (eventId % 2 !== geographyRoll(state.regionSeed, 'arcade-pair/' + pair) % 2);
  d.lastOffered[c.gameId] = minute;
  (passes ? d.passed : d.offers).push(offer);
  d.offers = d.offers.filter(o => eventId - o.eventId < 7);
  d.passed = d.passed.filter(o => eventId - o.eventId < 7);
}

export function attentionEvent(state, event) {
  const candidates = {
    'campaign.started': ['toll-skimmer'], 'site.online': ['first-jump','black-start'],
    'site.commissioned': ['soundings','orbital-insertion','clear-passage','laser-constellation'],
    'equipment.ordered': ['night-shift','rollout','soundings','orbital-insertion','clear-passage','laser-constellation'],
  }[event.kind];
  if (candidates) issueAttention(state, candidates, event, event.kind !== 'campaign.started');
}

const rotations = Object.keys(ARCADE_ROLES).filter(id => id !== 'hot-swap');
export function updateAttention(state) {
  const minute = now(state);
  for (const gameId in state.dispatch.effects) {
    if (state.dispatch.effects[gameId].endsAt <= minute) delete state.dispatch.effects[gameId];
  }
  if (minute % 360 === 0) issueAttention(state, rotations, null, true);
}
