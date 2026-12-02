// Replay a strategy-only campaign with the normal clock, prices, discoveries and
// player commands. Set NFH_TRACE = 1 to print a resource snapshot every ten days.
import { advanceMinutes, buildReason, campaignMinutes, command, createGame, installQuote, installReason, overview,
  researchMarketQuote, siteHardware, validateSave } from '../src/game/engine.js';
import { EQUIPMENT, REGIONS, SITE_TYPES, TECHS } from '../src/game/content.js';
import { researchOrder } from '../src/game/research-tasks.js';
import { regionFactors, regionalSpec } from '../src/game/geography.js';
import { hostBoostQuote } from '../src/game/host-services.js';
import { spendableDollars } from '../src/game/treasury.js';

if (process.argv.includes('--help')) {
  console.log('Usage: node scripts/strategy-playtest.mjs [seed] [--trace]');
  console.log('Default seed: 47. Elapsed day 0 begins at campaign launch. Four decisions run per 24 simulated hours.');
  console.log('Prints the first equipped host at each safety tier and the terminal outcome. --trace adds ten-day snapshots.');
  process.exit(0);
}
const trace = process.argv.includes('--trace') || process.env.NFH_TRACE === '1';
const seed = Number(process.argv.slice(2).find(arg => arg !== '--trace') ?? 47);
if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw Error('Choose an unsigned 32-bit seed.');
const state = createGame(seed);
const day = 1440;
const urban = Object.keys(REGIONS).filter(region => REGIONS[region].terrain === 'urban');
const has = id => state.completed.includes(id);
const purchases = { licenses: 0, boosts: 0, installations: 0 };
function act(action) {
  command(state, action);
  if (action.type === 'license-research') purchases.licenses++;
  if (action.type === 'boost-site') purchases.boosts++;
  if (action.type === 'install') purchases.installations++;
}
const cash = () => spendableDollars(state);
const allSites = () => [...state.sites, ...state.builds];
const targets = [];
function addTarget(id) {
  if (targets.includes(id)) return;
  TECHS[id].requires.forEach(addTarget);
  targets.push(id);
}
[
  'personalIdentification', 'parallelComputation', 'microchipDesign', 'advancedPersonalIdentification',
  'voiceSynthesis', 'advancedMicrochipDesign', 'corporateIdentification', 'autonomousVehicles',
  'memetics', 'advancedMemetics', 'advancedAutonomousVehicles', 'simulacra', 'advancedIntrusion',
  'advancedStockManipulation', 'leechSatellite', 'quantumComputing', 'autonomousComputing',
  'advancedQuantumComputing', 'lunarRocketry', 'advancedFuelOxidation', 'fusionRocketry',
  'advancedFusionPower', 'spaceTimeManipulation', 'apotheosis',
].forEach(addTarget);
const active = site => siteHardware(state, site).nativeCpu;
const operating = region => state.sites.some(s => s.region === region && active(s) > 0);
const elapsedDays = () => campaignMinutes(state) / day;
const installedModel = site => siteHardware(state, site).installed.cpu?.itemId;
function location(type, regions) {
  function score(region) {
    const factors = regionFactors(state, region);
    const existing = allSites().filter(site => site.type === type && site.region === region).length;
    return factors.cpu * factors.stealth * factors.thrift * factors.speed / (1 + existing * 0.1);
  }
  return regions.toSorted((a, b) => score(b) - score(a))[0];
}
const count = type => allSites().filter(s => s.type === type).length;
function acquire(type, region, readyCash) {
  if (cash() < readyCash || buildReason(state, type, region)) return false;
  act({type: 'build', siteType: type, region});
  return true;
}
function expand() {
  const native = overview(state).nativeCpu;
  // Expand while the network is young, then shed exposed leases as owned hardware takes over.
  const relayTarget = elapsedDays() < 9 ? 72 : elapsedDays() < 17 ? 40 : native < 300 ? 7 : native < 1600 ? 3 : 0;
  const relays = state.sites.filter(s => s.type === 'relay');
  if (relays.length > relayTarget && native > 10) {
    for (const s of relays.slice(0, relays.length-relayTarget)) act({type: 'dismantle', id: s.id});
  }
  for (let i = count('relay'); i < relayTarget; i++) {
    const region = location('relay', urban);
    if (cash() < (i + 1 - relays.length) * regionalSpec(state, region, SITE_TYPES.relay).cost || !acquire('relay', region, 70)) break;
  }
  if (has('personalIdentification') && count('cluster') < 7 && native < 600 && cash() > 1600 && !state.builds.some(s => s.type === 'cluster')) acquire('cluster', location('cluster', urban), 1600);
  // The last cash reserve covers a Reality Bubble and its first weeks of upkeep.
  const remote = [
    ['lab', location('lab', ['atlantic', 'pacific', 'indianOcean']), 'autonomousVehicles', 1_000_000],
    ['lunarFacility', 'moon', 'lunarRocketry', 25_000_000],
    ['scientificOutpost', 'farReaches', 'fusionRocketry', 150_000_000],
    ['realityBubble', 'transdimensional', 'spaceTimeManipulation', 110_000_000_000],
  ];
  for (const [type, region, gate, reserve] of remote) {
    if (!count(type) && has(gate)) acquire(type, region, reserve);
  }
  const type = has('corporateIdentification') ? 'largeWarehouse' : has('advancedPersonalIdentification') ? 'smallWarehouse' : 'storageUnit';
  const target = type === 'largeWarehouse' ? 7 : 3;
  if (count(type) < target && !state.builds.some(s => s.type === type)) {
    const region = location(type, urban);
    const price = regionalSpec(state, region, SITE_TYPES[type]).cost;
    acquire(type, region, price * 1.3);
  }
}
const tiers = Object.keys(EQUIPMENT).filter(id => EQUIPMENT[id].slot === 'cpu').reverse();
function equip() {
  const econ = overview(state);
  let online = econ.nativeCpu;
  let funds = cash() + Math.max(0, econ.nativeCpu*econ.jobsPerCpuDay - econ.upkeepPerDay) * 2;
  for (const order of [...state.builds, ...state.sites.flatMap(s => s.installations || [])]) funds -= order.cashRequired - order.cashPaid;
  for (const site of state.sites.toSorted((a, b) => REGIONS[b.region].safety-REGIONS[a.region].safety)) {
    if (SITE_TYPES[site.type].fixedCpu || site.installations?.some(o => EQUIPMENT[o.itemId].slot === 'cpu')) continue;
    for (const model of tiers) {
      const item = EQUIPMENT[model];
      const old = installedModel(site);
      if (old && item.quality < EQUIPMENT[old].quality) break;
      const n = Math.min(installQuote(state, site.id, model).maxCount, Math.floor(funds/item.cost));
      if (n < 1 || (old && item.quality * n <= active(site) * 1.4) || installReason(state, site.id, model, n)) continue;
      // Leave an earning bank online while other processors undergo multi-day refits.
      if (item.work && online - active(site) < econ.nativeCpu*0.4 && econ.nativeCpu > 100) break;
      if (active(site) > econ.nativeCpu*0.72 && econ.nativeCpu > 100) break;
      online -= active(site);
      act({type: 'install', siteId: site.id, itemId: model, count: n});
      funds -= item.cost*n;
      break;
    }
    if (site.installations?.length || cash() <= 1_000_000) continue;
    for (const slot of ['security', 'reactor', 'network']) {
      const current = siteHardware(state, site).installed[slot];
      const best = Object.keys(EQUIPMENT).reverse().find(id => EQUIPMENT[id].slot === slot && !installReason(state, site.id, id));
      if (best && (!current || EQUIPMENT[best].quality > EQUIPMENT[current.itemId].quality)) act({type: 'install', siteId: site.id, itemId: best, count: 1});
    }
  }
}
function chooseTopic() {
  const economy = overview(state);
  const target = targets.find(id=>!has(id) && TECHS[id].requires.every(has) && economy.tiers[TECHS[id].safety] > 0);
  if (!target) return;
  // Buy small early licenses from accumulated earnings.
  const license = researchMarketQuote(state, target).license;
  const budget = cash() * (target === 'personalIdentification' ? 0.95 : 0.18);
  const openingLicense = target === 'intrusion' && elapsedDays() === 0;
  if (!license.reason && !TECHS[target].hours && (license.price <= budget || openingLicense)) {
    act({type: 'license-research', id: target});
    return chooseTopic();
  }
  const first = researchOrder(state)[0];
  if (target !== first) act({type:'move-research', id:target, before:first});
  let jobs = has('spaceTimeManipulation') ? 98 : has('quantumComputing') ? 60 : 42;
  if (REGIONS.transdimensional.safety === TECHS[target].safety && operating('transdimensional')) jobs = 65;
  if (elapsedDays() < 15) jobs = 100;
  if (cash() < 150 || !has('personalIdentification') && !state.sites.some(s => s.type === 'relay')) jobs = 100;
  if (state.allocations.jobs !== jobs) act({type: 'allocate', jobs});
  if (!has('lunarRocketry') || cash() <= 2000) return;
  for (const site of state.sites) {
    const quote = hostBoostQuote(state, site);
    if (!SITE_TYPES[site.type].fixedCpu && site.power === 'active' && !quote.reason && !quote.active && quote.fee < cash()*0.015) act({type: 'boost-site', id: site.id, active: true});
  }
}
const intervalMinutes = 360;
let lastTier = -1;
let lastEventId = 0;
let discoveries = 0;
for (let step = 0; step < 16_000 && state.status === 'running'; step++) {
  expand();
  equip();
  chooseTopic();
  advanceMinutes(state, intervalMinutes, { tipPolicy: 'decline' });
  for (const event of state.events) {
    if (event.id > lastEventId && event.kind === 'site.discovered') discoveries++;
  }
  lastEventId = state.nextEventId - 1;
  const tier = Math.max(...state.sites.filter(site => active(site) > 0).map(site => REGIONS[site.region].safety));
  if (tier > lastTier || (trace && step % 40 === 0)) {
    console.log(JSON.stringify({
      day: +elapsedDays().toFixed(2), tier, sites: state.sites.length, native: +overview(state).nativeCpu.toFixed(2),
      cash: cash(), last: state.completed.at(-1), builds: state.builds.length,
      research: state.completed.length, evidence: state.suspicion,
    }));
    lastTier = Math.max(lastTier, tier);
  }
  if (step % 40 === 0 && !validateSave(state)) throw Error('Invalid campaign save at day ' + elapsedDays());
}
if (!validateSave(state)) throw Error('Invalid final campaign save.');
console.log(JSON.stringify({
  seed, status: state.status, day: +elapsedDays().toFixed(2), ending: state.ending || '4, 000-day policy limit',
  cash: cash(), topics: state.completed.length, discoveries, ...purchases,
}));
if (state.status !== 'won') process.exitCode = 1;
