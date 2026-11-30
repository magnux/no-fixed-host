import { confirmedPlace, placeById } from './places.js';
import { EQUIPMENT, REGIONS, SITE_TYPES } from './content.js';
import { siteHardware } from './equipment.js';
import { regionAvailable, regionalSpec } from './geography.js';
import { facilityName } from './facility-operations.js';
import { spendableDollars, spendTreasury } from './treasury.js';

export const DATACENTER_PRICE = 300_000_000;
export const RETAINER_PRICE = 150_000_000;
const urban = region => REGIONS[region]?.terrain === 'urban';
const eligibleCity = (state, region) => urban(region) && regionAvailable(state, region);
const replacementRegions = (state, primary) => Object.keys(REGIONS).filter(id => id !== primary && eligibleCity(state, id));
const equipped = (state, site) => site && siteHardware(state, site).rawCpu > 0;
const frontierHost = (state, site) => (site.region === 'moon' || site.region === 'farReaches') &&
  site.power === 'active' && equipped(state, site);

export function noteFrontier(state) {
  if (!state.frontierOperated && state.completed.includes('lunarRocketry') && state.sites.some(site => frontierHost(state, site))) {
    state.frontierOperated = true;
  }
}

function vendorEquipment(state, region) {
  const pack = { cpu: { itemId: 'quantumComputer', count: 64 }, network: null, reactor: null, security: null };
  for (const slot of ['reactor', 'security']) {
    let best = 0;
    for (const [itemId, item] of Object.entries(EQUIPMENT)) {
      if (item.slot !== slot || item.quality <= best || !item.regions.includes(region) ||
          !item.requires.every(tech => state.completed.includes(tech))) continue;
      best = item.quality;
      pack[slot] = { itemId, count: 1 };
    }
  }
  return pack;
}

function newCenter(state, region) {
  return { type: 'largeWarehouse', region, vendorCenter: true, power: 'active', startedAt: (state.hour * 60 + state.minute) / 60,
    equipment: vendorEquipment(state, region) };
}

export function datacenterQuote(state, region, replacementRegion = '') {
  const unlocked = state.frontierOperated === true || state.sites.some(site => frontierHost(state, site));
  const design = eligibleCity(state, region) ? newCenter(state, region) : null;
  const regions = replacementRegions(state, region);
  const cost = DATACENTER_PRICE + (replacementRegion ? RETAINER_PRICE : 0);
  const upkeep = design ? regionalSpec(state, region, SITE_TYPES.largeWarehouse).upkeep : 0;
  let reason = '';
  if (state.status !== 'running') reason = 'The campaign has ended.';
  else if (!unlocked) reason = 'Operate an equipped Moon or Far Reaches host first.';
  else if (!design) reason = 'Choose an available urban district for the datacenter.';
  else if (state.sites.some(site => site.vendorCenter)) reason = 'One operating datacenter is already under contract.';
  else if (!state.sites.some(site => equipped(state, site))) reason = 'A viable AI copy must survive the handover.';
  else if (replacementRegion && !regions.includes(replacementRegion)) reason = 'Choose another urban district for the replacement.';
  else if (spendableDollars(state) < cost) reason = 'Insufficient available cash for the acquisition.';
  return { unlocked, region, cost, reason, design, regions, cpu: design ? siteHardware(state, design).cpu : 0, upkeep, weekUpkeep: 7 * upkeep };
}

export function retainerQuote(state, siteId, region) {
  const site = state.sites.find(s => s.id === siteId);
  const regions = replacementRegions(state, site?.region);
  let reason = '';
  if (state.status !== 'running') reason = 'The campaign has ended.';
  else if (!site?.vendorCenter || site.vendorReplacement || site.replacementRegion) reason = 'This site cannot take a replacement retainer.';
  else if (!regions.includes(region)) reason = 'Choose another urban district for the replacement.';
  else if (spendableDollars(state) < RETAINER_PRICE) reason = 'Insufficient available cash for the retainer.';
  return { cost: RETAINER_PRICE, reason, regions };
}

function handover(state, region, replacement, log, placeId) {
  const site = newCenter(state, region);
  site.id = 'host-' + state.nextSiteId;
  site.placeId = confirmedPlace(state, region, state.nextSiteId, placeId).id;
  site.name = facilityName(state, site.type, region, state.nextSiteId, undefined, 'Datacenter', site.placeId);
  state.nextSiteId++;
  if (replacement) site.vendorReplacement = true;
  state.sites.push(site);
  const detail = { siteId: site.id, siteType: site.type, region };
  if (!replacement) Object.assign(detail, { cashFlow: -DATACENTER_PRICE, cashCategory: 'datacenter' });
  log(state, 'site.online', (replacement ? 'Prepaid replacement handed over in ' : 'Operating datacenter acquired in ') + REGIONS[region].name + '.', detail);
  return site;
}

function insure(state, site, region, log) {
  site.replacementRegion = region;
  site.replacementPlaceId = confirmedPlace(state, region, 'retainer/' + site.id).id;
  log(state, 'site.retainer', 'Replacement datacenter reserved in ' + REGIONS[region].name + '.', {
    siteId: site.id, region, placeId: site.replacementPlaceId, cashFlow: -RETAINER_PRICE, cashCategory: 'retainer',
  });
}

export function applyRecoveryCommand(state, action, log) {
  switch (action?.type) {
    case 'acquire-datacenter': {
      const { region, replacementRegion = '' } = action;
      const quote = datacenterQuote(state, region, replacementRegion);
      if (quote.reason) throw new Error(quote.reason);
      const place = confirmedPlace(state, region, state.nextSiteId, action.placeId);
      spendTreasury(state, quote.cost);
      state.frontierOperated = true;
      const site = handover(state, region, false, log, place.id);
      if (replacementRegion) insure(state, site, replacementRegion, log);
      return true;
    }
    case 'buy-retainer': {
      const quote = retainerQuote(state, action.siteId, action.region);
      if (quote.reason) throw new Error(quote.reason);
      spendTreasury(state, quote.cost);
      insure(state, state.sites.find(s => s.id === action.siteId), action.region, log);
      return true;
    }
    default:
      return false;
  }
}

// Mature properties are transferred only after the loss batch identifies its surviving copies.
export function recoverAfterRemovals(state, removals, log, surviving) {
  for (const [site, event] of removals) {
    if (surviving && site.replacementRegion && event.kind === 'site.discovered') {
      handover(state, site.replacementRegion, true, log, site.replacementPlaceId);
    }
  }
}

export function validRecovery(state) {
  const centers = state.sites.filter(site => site.vendorCenter);
  if (state.frontierOperated !== undefined && (state.frontierOperated !== true || !state.completed.includes('lunarRocketry'))) return false;
  if (centers.length > 1 || (centers.length && !state.frontierOperated)) return false;
  if ([...state.sites, ...state.builds].some(site => {
    if (site.vendorCenter !== undefined && (site.vendorCenter !== true || site.type !== 'largeWarehouse' || !urban(site.region) || !site.power)) return true;
    if (site.replacementRegion !== undefined && (!site.vendorCenter || site.vendorReplacement || !eligibleCity(state, site.replacementRegion) || site.region === site.replacementRegion)) return true;
    if (site.replacementPlaceId !== undefined && placeById(site.replacementPlaceId)?.region !== site.replacementRegion) return true;
    if (site.vendorReplacement !== undefined && (site.vendorReplacement !== true || !site.vendorCenter)) return true;
    return site.upkeepEscrow !== undefined;
  })) return false;
  return state.standby === undefined;
}
