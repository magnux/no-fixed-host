// Conditional discovery and recovery calibration. Run with node scripts/rescue-playtest.mjs.
import assert from 'node:assert/strict';
import { advanceMinutes, command, createGame, overview, siteExposure, validateSave } from '../src/game/engine.js';
import { EQUIPMENT, REGIONS, SITE_TYPES, TECHS } from '../src/game/content.js';
import { drawPlace } from '../src/game/places.js';
import { creditTreasury } from '../src/game/treasury.js';

const samples = 2048;
const groupIds = ['news','science','covert','public'];
const urban = Object.keys(REGIONS).filter(id => REGIONS[id].terrain === 'urban');
const profiles = [
  ...urban.map(region => ['largeWarehouse',region]),
  ['covertBase','antarctic'], ['lab','atlantic'], ['lab','pacific'], ['lab','indianOcean'],
  ['capsule','marianaTrench'], ['lunarFacility','moon'], ['scientificOutpost','farReaches'],
  ['orbitalServer','orbit'], ['realityBubble','transdimensional'],
];

function mature(seed) {
  const s = createGame(seed);
  s.hour = 24 * 180;
  s.completed = Object.keys(TECHS).filter(id => id !== 'apotheosis');
  creditTreasury(s, 8_000_000_000);
  return s;
}

function host(s, type, region, count = 1, protect = false) {
  const serial = s.nextSiteId++;
  const site = {id:'host-' + serial, type, region, placeId:drawPlace(s.regionSeed,region,serial).id,
    power:'active', startedAt:0};
  if (!SITE_TYPES[type].fixedCpu) {
    site.equipment = {cpu:{itemId:'quantumComputer3', count}, network:null, security:null, reactor:null};
    if (protect) for (const slot of ['security','reactor']) {
      const best = Object.entries(EQUIPMENT).filter(([,item]) => item.slot === slot && item.regions.includes(region))
        .sort(([,a],[,b]) => b.quality-a.quality)[0];
      if (best) site.equipment[slot] = {itemId:best[0],count:1};
    }
  }
  s.sites.push(site);
  return site;
}

// Advance backwards from an RNG output of zero, once per positive detector visited.
// This forces only the target discovery. Rescue selection and resolution keep
// their production campaign seed, minute, place, site and investigator.
function forceFinding(state, site, group) {
  const active = groupIds.filter(id => siteExposure(state, site).rates[id] > 0);
  const index = active.indexOf(group);
  assert.notEqual(index,-1);
  let rng = 0;
  for (let n=0;n<=index;n++) rng = Math.imul(rng - 1013904223, 4276115653) >>> 0;
  state.rng = rng;
  state.sites = [site,...state.sites.filter(s => s !== site)];
}

function respond(state, policy) {
  let pauses = 0;
  while (state.interventions.tip) {
    const tip = state.interventions.tip;
    const base = {siteId:tip.siteId, at:tip.at};
    if (tip.route === 'hot-swap' && policy === 'engage') {
      command(state, {...base, type:'begin-extraction'});
      command(state, {...base, type:'extraction-progress', score:.75});
    }
    command(state, {...base, type:'resolve-rescue', choice:policy === 'decline' ? 'decline' :
      tip.route === 'bribe' ? 'pay' : 'extract'});
    pauses++;
  }
  return pauses;
}

const total = () => ({findings:0, opportunities:0, bribes:0, extractions:0, savedByBribe:0, savedByExtraction:0,
  lost:0, evidencePoints:0, manualInterruptions:0, feesPaid:0});
const policyResults = {decline:total(), engage:total()};
const perGroup = Object.fromEntries(groupIds.map(g => [g,total()]));
const stages = new Set();
const communities = new Set();
for (let seed=1;seed<=samples;seed++) {
  const state = mature(seed);
  const [type,region] = profiles[(seed-1) % profiles.length];
  // A staffed backup covers the highest bill even in the trench or a small reality bubble.
  host(state,'largeWarehouse','europe',12);
  const site = host(state,type,region);
  const eligible = groupIds.filter(g => siteExposure(state,site).rates[g] > 0);
  const group = eligible[Math.floor((seed-1) / profiles.length) % eligible.length];
  const id = site.id;
  communities.add(site.placeId);
  forceFinding(state,site,group);
  assert.ok(validateSave(state));
  for (const policy of ['decline','engage']) {
    const s = structuredClone(state);
    advanceMinutes(s);
    const offer = s.interventions.tip;
    if (offer) {
      assert.equal(offer.siteId,id);
      assert.equal(offer.group,group);
      if (offer.stage) stages.add(offer.stage);
    } else assert.equal(s.lastDiscovery.siteId,id);
    const interrupts = respond(s,policy), saved = s.sites.some(site => site.id === id);
    assert.ok(validateSave(s));
    assert.equal(s.status,'running');
    for (const counts of [policyResults[policy], ...(policy === 'engage' ? [perGroup[group]] : [])]) {
      counts.findings++;
      counts.opportunities += Number(Boolean(offer));
      counts.manualInterruptions += interrupts;
      counts.bribes += Number(offer?.route === 'bribe');
      counts.extractions += Number(offer?.route === 'hot-swap');
      counts.savedByBribe += Number(saved && offer?.route === 'bribe');
      counts.savedByExtraction += Number(saved && offer?.route === 'hot-swap');
      counts.lost += Number(!saved);
      counts.evidencePoints += s.suspicion[group]/100;
      if (offer?.route === 'bribe' && saved) counts.feesPaid += offer.price;
    }
  }
}

function standbyAndRetainer(seed, type, region) {
  const s = mature(seed);
  const primary = host(s,type,region,8);
  command(s, {type:'acquire-datacenter',region:'africaSouth',replacementRegion:'europeEast'});
  const standby = s.sites.at(-1);
  command(s, {type:'designate-standby',siteId:standby.id,primaryId:primary.id});
  const before = overview(s).activeCpu;
  forceFinding(s,primary,'science');
  advanceMinutes(s,1,{tipPolicy:'decline'});
  assert.equal(s.lastDiscovery.siteId,primary.id);
  assert.equal(standby.power,'active');
  assert.ok(standby.upkeepEscrow > 0);
  assert.equal(s.events.filter(e=>e.kind==='site.standbyActivated').length,1);
  const after = overview(s).activeCpu;
  forceFinding(s,standby,'news');
  advanceMinutes(s,1,{tipPolicy:'decline'});
  assert.equal(s.lastDiscovery.siteId,standby.id);
  const replacement = s.sites.find(site=>site.vendorReplacement);
  assert.equal(replacement.region,'europeEast');
  assert.ok(validateSave(s));
  return {region,primaryCpu:before,standbyCpu:after,retainedReplacementCpu:overview(s).activeCpu,
    replacementSite:replacement.region,status:s.status};
}

const measures = {secure:[],wide:[]};
for (let seed=1;seed<=256;seed++) {
  for (const size of Object.keys(measures)) {
    const s = mature(seed);
    if (size === 'secure') {
      host(s,'lunarFacility','moon',4,true);
      host(s,'scientificOutpost','farReaches',4,true);
    } else {
      for (let i=0;i<8;i++) host(s,'storageUnit',urban[(seed + i) % urban.length],1,true);
    }
    const rate = s.sites.reduce((acc,site) => acc + Object.values(siteExposure(s,site).rates).reduce((n,x)=>n+x,0),0);
    const economy = overview(s);
    measures[size].push([economy.activeCpu,economy.upkeepPerDay,-Math.expm1(-rate),-Math.expm1(-30*rate)]);
  }
}
const footprint = Object.fromEntries(Object.entries(measures).map(([key,table]) => [key,
  Object.fromEntries(['activeCpu','dailyUpkeep','dailyRisk','risk30Days'].map((name,i) => {
    const sorted = table.map(row=>row[i]).sort((a,b)=>a-b);
    const q = f => sorted[Math.floor((sorted.length-1)*f)];
    return [name,{p10:q(.1), median:q(.5),p90:q(.9)}];
  }))]));
console.log(JSON.stringify({samples,regions:profiles.length,communities:communities.size,stages:[...stages].sort(),
  policies:policyResults,perGroup,footprint,recovery:[standbyAndRetainer(91,'lunarFacility','moon'),
    standbyAndRetainer(144,'scientificOutpost','farReaches')]},null,2));
