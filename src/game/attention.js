import { ARCADE_ROLES } from './arcade-roles.js';
import { REGIONS, TECHS, SITE_TYPES } from './content.js';
import { geographyRoll, regionalSpec } from './geography.js';
import { researchProjects } from './research-tasks.js';

const DAY = 1440;
const now = s => s.hour * 60 + s.minute;
const ground = r => ['urban','polar'].includes(REGIONS[r].terrain);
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
    case 'black-start': return s.freePlay ? [] : siteTargets(site => active(site) && !site.upkeepEscrow && regionalSpec(s, site.region, SITE_TYPES[site.type]).upkeep > 0);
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

// Campaign business and news have their own random sequences. A deterministic draw here
// cannot change their next roll, even if the player never opens this dock.
export function issueAttention(state, ids, event = null) {
  const d = state.dispatch;
  if (!d || state.status !== 'running') return;
  const minute = now(state);
  d.offers = d.offers.filter(o => o.expiresAt > minute);
  const candidates = [];
  for (const gameId of ids) {
    if (d.offers.some(o => o.gameId === gameId && !o.used && attentionTargetAlive(state, o)) ||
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
  const offer = { eventId:d.nextId++, gameId:c.gameId, seed:c.seed, issuedAt:minute, expiresAt:minute + 3 * DAY, ...c.target };
  d.lastOffered[c.gameId] = minute;
  d.offers.push(offer);
  if (d.offers.length > 7) d.offers.shift();
}

export function attentionEvent(state, event) {
  const candidates = {
    'campaign.started': ['toll-skimmer'], 'site.online': ['first-jump','black-start'],
    'site.commissioned': ['soundings','orbital-insertion','clear-passage','laser-constellation'],
    'equipment.ordered': ['night-shift','rollout','soundings','orbital-insertion','clear-passage','laser-constellation'],
  }[event.kind];
  if (candidates) issueAttention(state, candidates, event);
}

const rotations = Object.keys(ARCADE_ROLES).filter(id => id !== 'hot-swap');
export function updateAttention(state) {
  const minute = now(state);
  for (const gameId in state.dispatch.effects) {
    if (state.dispatch.effects[gameId].endsAt <= minute) delete state.dispatch.effects[gameId];
  }
  if (minute % 360 === 0) issueAttention(state, rotations);
}
