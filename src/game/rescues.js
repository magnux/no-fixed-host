import { EQUIPMENT, GROUPS, SITE_TYPES } from './content.js';
import { placeById } from './places.js';
import { installedEquipment } from './equipment.js';
import { geographyRoll, regionalSpec } from './geography.js';
import { spendableDollars, spendTreasury } from './treasury.js';

const plants = ['foundry', 'turbine', 'condenser', 'uplink'];
const currentMinute = state => state.hour * 60 + state.minute;
const allSites = state => [...state.sites, ...state.builds];

export function rescueTerms(state, site, group) {
  const at = currentMinute(state);
  const key = 'rescue/' + at + '/' + site.id + '/' + group;
  const share = geographyRoll(state.regionSeed, key + '/branch') / 0x100000000;
  const route = share < 1 / 6 ? 'hot-swap' : share < 1 / 3 ? 'bribe' : 'loss';
  const terms = { route, at, siteId: site.id, group, region: site.region,
    siteName: site.name || SITE_TYPES[site.type].name, ...(site.placeId ? {placeId:site.placeId} : {}) };
  if (route === 'bribe') {
    const spec = SITE_TYPES[site.type];
    let value = regionalSpec(state, site.region, spec).cost;
    for (const [slot, item] of Object.entries(installedEquipment(site))) {
      if (item && !(slot === 'cpu' && spec.fixedCpu)) value += EQUIPMENT[item.itemId].cost * item.count;
    }
    terms.price = site.vendorCenter ? 30_000_000 : Math.max(1000, Math.ceil(value / 10));
  } else if (route === 'hot-swap') {
    // A community has a stable plant. This incident has its own layout and immutable result draw.
    terms.stage = plants[geographyRoll(state.regionSeed, 'rescue-stage/' + (site.placeId || site.region)) % plants.length];
    terms.seed = geographyRoll(state.regionSeed, key + '/stage');
    terms.draw = geographyRoll(state.regionSeed, key + '/resolution') / 0x100000000;
  }
  return terms;
}

const contacts = {
  news: ['journalist','periodista'], public: ['witness','testigo'],
  science: ['field researcher','investigador de campo'], covert: ['intelligence liaison','enlace de inteligencia'],
};

const remoteContacts = {
  sea: {news:['shipping reporter','periodista marítimo'], public:['vessel lookout','vigía'], science:['oceanographer','oceanógrafo'], covert:['maritime analyst','analista marítimo']},
  space: {news:['space correspondent','corresponsal espacial'], public:['amateur observer','observador aficionado'], science:['telemetry analyst','analista de telemetría'], covert:['tracking officer','oficial de rastreo']},
  transdimensional: {news:['anomaly correspondent','corresponsal de anomalías'], public:['signal listener','radioescucha'], science:['boundary researcher','investigador de umbrales'], covert:['observatory liaison','enlace del observatorio']},
};
export function rescueContact({region, group}, language = 'en') {
  const context = ['atlantic','pacific','indianOcean','marianaTrench'].includes(region) ? 'sea' :
    ['orbit','moon','farReaches'].includes(region) ? 'space' : region;
  return (remoteContacts[context]?.[group] || contacts[group])[language === 'es' ? 1 : 0];
}

function logOffer(state, terms, log, affordable) {
  const place = placeById(terms.placeId);
  const target = terms.siteName + (place ? ' in ' + place.name : '');
  const text = terms.route === 'hot-swap' ? 'An extraction window opened at ' + target + '.' :
    'The ' + rescueContact(terms) + ' offered to withhold the report on ' + target + ' for $' + terms.price.toLocaleString('en-US') + '.';
  log(state, 'site.rescueOffer', text + (affordable ? '' : ' The treasury could not cover the fee.'), {
    headline: terms.route === 'hot-swap' ? 'Extraction window' : 'Unfiled report', siteId: terms.siteId, siteName: terms.siteName, region: terms.region, group: terms.group,
    route: terms.route, ...(terms.price ? {price: terms.price, affordable} : {stage: terms.stage}),
  });
}

// Freeze the complete minute before any discoveries remove hosts or trigger replacement handovers.
export function openRescues(state, findings, failed, autoDecline, log) {
  if (!findings.length) return { findings, failed };
  const batch = { findings: findings.map(({site, group}) => rescueTerms(state, site, group)), cursor: 0,
    failed: [...failed].map(([site, event]) => ({siteId:site.id, eventId:event.id})) };
  state.interventions.rescueBatch = batch;
  return nextDecision(state, autoDecline, log);
}

function nextDecision(state, autoDecline, log) {
  const data = state.interventions, batch = data.rescueBatch;
  const sites = new Map(allSites(state).map(site => [site.id, site]));
  for (; batch.cursor < batch.findings.length; batch.cursor++) {
    const terms = batch.findings[batch.cursor];
    if (terms.route === 'loss') continue;
    const affordable = terms.route !== 'bribe' || spendableDollars(state) >= terms.price;
    logOffer(state, terms, log, affordable);
    if (!affordable || autoDecline) continue;
    data.tip = { ...terms, playing:false, score:0 };
    return null;
  }
  const failed = new Map(batch.failed.map(({siteId, eventId}) => [sites.get(siteId),
    state.events.find(e => e.id === eventId) || {kind:'site.failed'}]));
  for (const entry of batch.findings) {
    if (entry.saved === 'hot-swap') state.suspicion[entry.group] += 300;
  }
  const findings = batch.findings.filter(e => !e.saved).map(e => ({site:sites.get(e.siteId), group:e.group}));
  data.rescueBatch = null;
  data.tip = null;
  return {findings, failed};
}

export function applyRescueAction(state, action, log) {
  const data = state.interventions, tip = data.tip;
  if (!tip || tip.siteId !== action.siteId || tip.at !== action.at) throw new Error('This rescue is no longer pending.');
  if (action.type === 'begin-extraction') {
    if (tip.route !== 'hot-swap' || tip.playing) throw new Error('This extraction cannot be restarted.');
    tip.playing = true;
    return null;
  }
  if (action.type === 'extraction-progress') {
    if (tip.route !== 'hot-swap' || !tip.playing || !Number.isFinite(action.score) || action.score < tip.score || action.score > 1)
      throw new Error('Invalid extraction progress.');
    tip.score = action.score;
    // Foundry's gate awards the shield before the boss. Keep it for future rescues even if the host falls.
    if (tip.stage === 'foundry' && tip.score >= .4) data.chassisShield = true;
    return null;
  }
  if (action.type !== 'resolve-rescue') throw new Error('Unknown rescue command.');
  const entry = data.rescueBatch.findings[data.rescueBatch.cursor];
  let cost = 0;
  if (action.choice === 'pay') {
    if (tip.route !== 'bribe' || spendableDollars(state) < tip.price) throw new Error('This payment is unavailable.');
    spendTreasury(state, tip.price);
    cost = tip.price;
    entry.saved = 'bribe';
  } else if (action.choice === 'extract') {
    if (tip.route !== 'hot-swap' || !tip.playing) throw new Error('Start the extraction first.');
    if (tip.draw < tip.score) entry.saved = 'hot-swap';
  } else if (action.choice !== 'decline') throw new Error('Unknown rescue choice.');
  const text = entry.saved === 'bribe' ? 'The ' + rescueContact(tip) + ' withheld the report on ' + tip.siteName + '.' :
    entry.saved === 'hot-swap' ? tip.siteName + ' was evacuated in time. ' + GROUPS[tip.group].name + ' gained 3 evidence points.' :
    'The report on ' + tip.siteName + ' was confirmed.';
  log(state, 'site.rescueResult', text, {headline:entry.saved ? 'Facility saved' : 'Discovery confirmed', siteId:tip.siteId, siteName:tip.siteName, group:tip.group, region:tip.region,
    outcome:entry.saved ? 'saved' : action.choice === 'decline' ? 'declined' : 'failed', route:tip.route, score:tip.score,
    ...(cost ? {cost, cashFlow:-cost, cashCategory:'tip'} : {})});
  data.tip = null;
  data.rescueBatch.cursor++;
  return nextDecision(state, false, log);
}

export function validRescues(state) {
  const { tip, rescueBatch:b } = state.interventions;
  if (tip === null) return b === null;
  if (!tip || !b || state.status !== 'running' || state.freePlay || !Array.isArray(b.findings) ||
      !Array.isArray(b.failed) || !Number.isInteger(b.cursor) || b.cursor < 0 || b.cursor >= b.findings.length) return false;
  const sites = new Map(allSites(state).map(s => [s.id, s]));
  const seen = new Set();
  for (const [i, e] of b.findings.entries()) {
    if (!e || !sites.has(e.siteId) || seen.has(e.siteId) || !Object.hasOwn(GROUPS,e.group)) return false;
    seen.add(e.siteId);
    const expected = rescueTerms(state, sites.get(e.siteId), e.group);
    if (!Object.entries(expected).every(([key, value]) => e[key] === value)) return false;
    if (e.saved !== undefined && (i >= b.cursor || !['bribe','hot-swap'].includes(e.saved) ||
        e.saved !== expected.route)) return false;
  }
  for (const e of b.failed) {
    if (!e || !sites.has(e.siteId) || seen.has(e.siteId) || !Number.isSafeInteger(e.eventId) || e.eventId < 1 || e.eventId >= state.nextEventId) return false;
    const record = Array.isArray(state.events) && state.events.find(event => event?.id === e.eventId);
    if (record && (record.kind !== 'site.failed' || record.siteId !== e.siteId)) return false;
    if (!record && (!state.events?.length || e.eventId >= state.events[0]?.id)) return false;
    seen.add(e.siteId);
  }
  const terms = b.findings[b.cursor];
  return terms.route !== 'loss' && Object.entries(terms).every(([key, value]) => tip[key] === value) &&
    typeof tip.playing === 'boolean' && Number.isFinite(tip.score) && tip.score >= 0 && tip.score <= 1 &&
    (tip.playing ? terms.route === 'hot-swap' : tip.score === 0);
}
