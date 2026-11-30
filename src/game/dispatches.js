// Only campaign opportunities can change the simulation. Tester rounds have no commands.
import { placeById } from './places.js';
import { ARCADE_ROLES, rewardScore } from './arcade-roles.js';
import { attentionTargetAlive } from './attention.js';
import { REGIONS, TECHS } from './content.js';
import { eligibleCpu, eligibleTopics, newResearchProject, researchProjects, trackResearch } from './research-tasks.js';
import { creditTreasury } from './treasury.js';
import { WORK_UNITS } from './work-order.js';

const DAY = 1440;
export const DISPATCH_COOLDOWN = 3 * DAY;
const outcomes = new Set(['complete', 'partial', 'failed', 'abandoned']);
const now = state => state.hour * 60 + state.minute;
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const integer = n => Number.isSafeInteger(n) && n >= 0;
const positive = n => integer(n) && n > 0;
const validRank = n => Number.isInteger(n) && n >= 1 && n <= 3;
const validScore = n => Number.isFinite(n) && n >= 0 && n <= 1;
const ordinaryGame = id => Object.hasOwn(ARCADE_ROLES,id) && id !== 'hot-swap';

export function createDispatchState() {
  return { nextId:1, offers:[], passed:[], lastOffered:{}, recentEscape:[], active:null, cooldowns:{}, effects:{}, fragment:null, lastResult:null };
}

export function dispatchQuote(state, id) {
  const d = state.dispatch;
  const offer = d.offers.find(o => o.eventId === (id?.eventId ?? id));
  const gameId = offer?.gameId;
  const readyAt = d.cooldowns[gameId] || 0;
  let reason = '';
  if (!offer || offer.expiresAt <= now(state)) reason = 'expired';
  else if (state.status !== 'running') reason = 'ended';
  else if (state.interventions.tip) reason = 'tip';
  else if (d.active) reason = 'active';
  else if (offer.used) reason = 'used';
  else if (now(state) < readyAt) reason = 'cooldown';
  else if (!attentionTargetAlive(state, offer)) reason = 'target';
  return { gameId, reason, readyAt, expiresAt:offer?.expiresAt };
}

export function startDispatch(state, eventId, getEconomy) {
  if (!positive(eventId) || dispatchQuote(state,eventId).reason) throw new Error('This arcade opportunity is unavailable.');
  const d = state.dispatch;
  const offer = d.offers.find(o => o.eventId === eventId);
  offer.used = true;
  d.active = { ...offer, startedAt:now(state), score:0 };
  if (offer.gameId === 'escape-character') {
    const target = archiveTarget(state, getEconomy(state), researchProjects(state), offer.seed);
    if (target) d.active.techId = target;
    const available = escapeStages.filter(id => !d.recentEscape.includes(id));
    d.active.variant = available[offer.seed % available.length];
    d.recentEscape = [...d.recentEscape,d.active.variant].slice(-3);
  }
  d.cooldowns[offer.gameId] = now(state) + DISPATCH_COOLDOWN;
}

function archiveTarget(state, economy, projects, seed, preferred) {
  const available = eligibleTopics(state).filter(id => TECHS[id].work > 0 && eligibleCpu(economy, TECHS[id]) > 0);
  const current = new Map(projects.map(project => [project.id, project]));
  const untouched = available.filter(id => !current.has(id));
  if (untouched.length) return untouched.includes(preferred) ? preferred : untouched[seed % untouched.length];
  // Compare fractions: 3 CPU-h on a later topic may represent less progress
  // than 1 CPU-h on an early one. Catalog order breaks exact ties.
  let least;
  let lowest = 1;
  for (const id of available) {
    const project = current.get(id);
    const progress = project.work / TECHS[id].work;
    if (!project.licensed && progress < lowest) {
      least = id;
      lowest = progress;
    }
  }
  return least;
}

function creditProject(state, result, earned, getEconomy, bankAllowed) {
  const economy = getEconomy(state);
  const projects = researchProjects(state);
  const archive = result.gameId === 'escape-character';
  const role = ARCADE_ROLES[result.gameId];
  const id = archive ? archiveTarget(state, economy, projects, result.seed, result.techId) : result.techId;
  let project = projects.find(p => p.id === id);
  const tech = TECHS[id];
  result.amount = 0;
  if (archive) delete result.techId;
  if (tech && !project?.licensed && eligibleCpu(economy, tech) && (archive || project)) {
    const remaining = tech.work - (project?.work ?? 0);
    const maximum = Math.min(tech.work * role.researchShare, eligibleCpu(economy,tech) * role.productionHours);
    const remainingFraction = archive ? remaining / tech.work : 1;
    const units = Math.min(Math.floor(remaining * WORK_UNITS + 1e-8), Math.floor(maximum * earned * remainingFraction * WORK_UNITS + 1e-8));
    if (units > 0) {
      if (!project) {
        project = newResearchProject(id);
        trackResearch(state, project);
      }
      project.work = (Math.round(project.work * WORK_UNITS) + units) / WORK_UNITS;
      result.techId = id;
      result.amount = units / WORK_UNITS;
      return;
    }
  }
  if (archive && bankAllowed && earned > 0) {
    const previous = state.dispatch.fragment;
    if (!previous || previous.score < earned) state.dispatch.fragment = { seed:result.seed, score:earned };
    else result.keptFragment = true;
    result.banked = true;
  }
}

export function redeemAttentionFragment(state, getEconomy, log) {
  if (!state.dispatch.fragment) return;
  const claim = { ...state.dispatch.fragment, gameId:'escape-character' };
  creditProject(state,claim,claim.score,getEconomy,false);
  if (claim.amount) {
    state.dispatch.fragment = null;
    log(state,'research.fragment','A banked archive fragment supplied ' + claim.amount.toFixed(2) + ' CPU-h to ' + TECHS[claim.techId].name + '.',{techId:claim.techId,amount:claim.amount});
  }
}

export function checkpointDispatch(state, {eventId,performance}) {
  const active = state.dispatch.active;
  if (!active || active.eventId !== eventId || !validScore(performance)) throw new Error('Invalid arcade checkpoint.');
  active.score = performance;
}

export function endDispatch(state, { eventId, outcome, performance }, getEconomy, log) {
  const d = state.dispatch;
  const run = d.active;
  if (performance === undefined) performance = run?.score || 0;
  if (!run || run.eventId !== eventId || !outcomes.has(outcome) || !validScore(performance)) throw new Error('Invalid arcade result.');
  const minute = now(state), id = run.gameId;
  const score = state.status === 'running' ? performance : 0;
  const earned = rewardScore(score,run.rank);
  const result = {eventId,gameId:id,minute,outcome,score,rank:run.rank,seed:run.seed,region:run.region,placeId:run.placeId};
  if (score > 0) {
    const role = ARCADE_ROLES[id];
    if (role.cashCap) {
      const dollars = Math.round(earned * role.cashCap);
      result.amount = dollars - creditTreasury(state,dollars);
    } else if (role.researchShare) {
      if (run.techId) result.techId = run.techId;
      creditProject(state,result,earned,getEconomy,true);
    } else if (earned > 0 && (['first-jump','clear-passage','laser-constellation'].includes(id) || attentionTargetAlive(state,run))) {
      result.endsAt = minute + role.hours * 60;
      // A broadcast or press story has a city of origin but its reward is global.
      d.effects[id] = { score:earned, endsAt:result.endsAt, region:run.siteId ? run.region : null, siteId:run.siteId || null, orderId:run.orderId || null };
    }
  }
  d.active = null;
  d.lastResult = result;
  const { minute: settledAt, eventId: dispatchEventId, ...detail } = result;
  log(state,'dispatch.result','Attention Arcade result.',{ ...detail, dispatchEventId });
  return result;
}

const strength = (state,id) => {
  const effect = state.dispatch?.effects[id];
  return effect?.endsAt > now(state) ? effect.score * ARCADE_ROLES[id].rate : 0;
};
export function dispatchHazardFactor(state,group,siteId) {
  const local = state.dispatch?.effects.hide?.siteId === siteId ? strength(state,'hide') : 0;
  const groupGame = {covert:'shadow-exchange', news:'neon-perimeter', public:'tell-them-im-weather'}[group];
  return 1 - Math.max(local, strength(state,groupGame));
}

// Leased relays have no assembly timer. The handover instead pays a single local
// procurement installment, capped by both the offer and the actual unpaid price.
export function applyRelayHandover(state, build) {
  const effect = state.dispatch?.effects['first-jump'];
  if (build.type !== 'relay' || build.region !== effect?.region || !strength(state,'first-jump')) return;
  const credit = Math.min(build.cashRequired - build.cashPaid, Math.round(build.cashRequired * strength(state,'first-jump')));
  build.cashPaid += credit;
  delete state.dispatch.effects['first-jump'];
  return credit;
}

// The grid keeps this percentage of the target's actual power bill off the treasury.
// A rebate covers the target’s bills and cannot be withdrawn as cash.
export function gridDiscount(state, site) {
  const effect = state.dispatch?.effects['black-start'];
  if (effect?.siteId !== site.id) return 0;
  return strength(state,'black-start');
}

export function dispatchOrderBenefits(state, region, order) {
  const bonuses = [];
  for (const [id, effect] of Object.entries(state.dispatch.effects)) {
    if (effect.endsAt <= now(state)) continue;
    const space = (id === 'clear-passage' && region === 'farReaches') ||
      (id === 'laser-constellation' && (region === 'orbit' || region === 'moon'));
    const target = effect.orderId && effect.orderId === (order.attentionKey || order.id) &&
      ['soundings','night-shift','orbital-insertion','rollout'].includes(id);
    if (space || target) bonuses.push({endsAt:effect.endsAt, assembly:ARCADE_ROLES[id].rate * effect.score,
      cpu:space ? ARCADE_ROLES[id].rate * effect.score : 0});
  }
  return bonuses;
}

// All orders keep whole assembly minutes. Fractional bonuses deterministically award an
// extra minute when the accumulator crosses an integer; parallel bonuses use the strongest.
export function bonusUnits(start, ticks, fraction) {
  return Math.floor((start + ticks) * fraction + 1e-9) - Math.floor(start * fraction + 1e-9);
}

export function dispatchOrderEta(state, status, bonuses, cpu) {
  if (status.etaHours === null) return;
  let remaining = Math.round(status.hoursRemaining * 60);
  let work = Math.round(status.workRemaining * WORK_UNITS);
  const start = now(state);
  let current = start;
  const expiries = [...new Set(bonuses.map(b => b.endsAt))].sort((a,b) => a - b);
  for (const until of expiries) {
    const active = bonuses.filter(b => b.endsAt > current);
    const rate = Math.max(...active.map(b => b.assembly));
    const extraCpu = cpu * Math.max(...active.map(b => b.cpu));
    const length = until - current;
    const assembly = ticks => ticks + bonusUnits(current, ticks, rate);
    const production = ticks => cpu * ticks + bonusUnits(current, ticks, extraCpu);
    if (assembly(length) >= remaining && production(length) >= work) {
      let lo = 0, hi = length;
      while (lo < hi) {
        const ticks = Math.floor((lo + hi) / 2);
        if (assembly(ticks) >= remaining && production(ticks) >= work) hi = ticks;
        else lo = ticks + 1;
      }
      status.etaHours = Math.max(1, current - start + lo) / 60;
      return;
    }
    remaining = Math.max(0, remaining - assembly(length));
    work = Math.max(0, work - production(length));
    current = until;
  }
  const ordinaryMinutes = Math.max(remaining, work ? Math.ceil(work / cpu) : 0);
  status.etaHours = Math.max(1, current - start + ordinaryMinutes) / 60;
}

export function withDispatchCompute(state,economy) {
  const rate = strength(state,'ram-jam');
  if (!rate) return economy;
  let cents=0;
  for (const [region,native] of Object.entries(economy.nativeCpuByRegion)) {
    const units = Math.round(native * rate * 100);
    const bonus = units/100;
    economy.cpuByRegion[region] += bonus;
    economy.burstCpuByRegion[region] = (economy.burstCpuByRegion[region] || 0) + bonus;
    for (let tier=0;tier<=REGIONS[region].safety;tier++) economy.tiers[tier]=(Math.round(economy.tiers[tier]*100)+units)/100;
    cents += units;
  }
  economy.dispatchCpu = cents/100;
  economy.activeCpu += economy.dispatchCpu;
  economy.burstCpu += economy.dispatchCpu;
  economy.safeCpu = economy.tiers[1];
  return economy;
}

const escapeStages = ['factory','office','depot','orbit'];
const hasSeed = value => integer(value.seed) && value.seed <= 0xffffffff;

function validOffer(offer, nextId, minute) {
  return record(offer) && ordinaryGame(offer.gameId) && hasSeed(offer) && validRank(offer.rank) &&
    positive(offer.eventId) && offer.eventId < nextId && integer(offer.issuedAt) && offer.issuedAt <= minute &&
    offer.expiresAt === offer.issuedAt + 3 * DAY && (offer.used === undefined || offer.used === true) &&
    (Object.hasOwn(REGIONS,offer.region) && placeById(offer.placeId)?.region === offer.region) &&
    (offer.techId === undefined || Object.hasOwn(TECHS,offer.techId)) &&
    (offer.siteId === undefined || typeof offer.siteId === 'string') &&
    (offer.orderId == null || typeof offer.orderId === 'string');
}

function validActive(active, dispatch, minute) {
  if (!validOffer(active,dispatch.nextId,minute) || !active.used || !validScore(active.score)) return false;
  const original = dispatch.offers.find(offer => offer.eventId === active.eventId);
  if (original && (!original.used || original.rank !== active.rank || original.gameId !== active.gameId)) return false;
  if (active.gameId === 'escape-character' && !escapeStages.includes(active.variant)) return false;
  return integer(active.startedAt) && active.issuedAt <= active.startedAt && active.startedAt < active.expiresAt &&
    active.startedAt <= minute && dispatch.cooldowns[active.gameId] === active.startedAt + DISPATCH_COOLDOWN;
}

function validEffect(id, effect, minute) {
  if (!ordinaryGame(id) || !record(effect) || !validScore(effect.score) || effect.score === 0) return false;
  const duration = ARCADE_ROLES[id].hours * 60;
  return duration > 0 && integer(effect.endsAt) && effect.endsAt <= minute + duration &&
    (effect.region === null || Object.hasOwn(REGIONS,effect.region)) &&
    (effect.siteId === null || typeof effect.siteId === 'string') &&
    (effect.orderId === null || typeof effect.orderId === 'string');
}

export function validDispatchState(state) {
  const d = state.dispatch, minute = now(state);
  if (!record(d) || !positive(d.nextId) || !Array.isArray(d.offers) || !Array.isArray(d.passed) || d.offers.length + d.passed.length > 7 ||
      !record(d.cooldowns) || !record(d.effects) || !record(d.lastOffered)) return false;
  if (!Array.isArray(d.recentEscape) || d.recentEscape.length > 3 ||
      new Set(d.recentEscape).size !== d.recentEscape.length || !d.recentEscape.every(id => escapeStages.includes(id))) return false;
  const rotation = [...d.offers, ...d.passed];
  if (!rotation.every(o => validOffer(o,d.nextId,minute)) || d.passed.some(o => o.used || o.eventId === d.active?.eventId) ||
      new Set(rotation.map(o => o.eventId)).size !== rotation.length) return false;
  if (!Object.entries(d.lastOffered).every(([id,at]) => ordinaryGame(id) && integer(at) && at <= minute)) return false;
  if (!Object.entries(d.cooldowns).every(([id,at]) => ordinaryGame(id) && integer(at) &&
      at >= DISPATCH_COOLDOWN && at <= minute + DISPATCH_COOLDOWN)) return false;
  if (d.active !== null && !validActive(d.active,d,minute)) return false;
  if (!Object.entries(d.effects).every(([id,e]) => validEffect(id,e,minute))) return false;
  if (d.fragment !== null && !(record(d.fragment) && hasSeed(d.fragment) && validScore(d.fragment.score) && d.fragment.score > 0)) return false;
  const r = d.lastResult;
  return r === null || (record(r) && ordinaryGame(r.gameId) && validRank(r.rank) && positive(r.eventId) && r.eventId < d.nextId &&
    Object.hasOwn(REGIONS,r.region) && placeById(r.placeId)?.region === r.region &&
    r.eventId !== d.active?.eventId && hasSeed(r) && outcomes.has(r.outcome) && validScore(r.score) &&
    integer(r.minute) && r.minute <= minute && (r.amount === undefined || (Number.isFinite(r.amount) && r.amount >= 0)) &&
    (r.techId === undefined || Object.hasOwn(TECHS,r.techId)) &&
    (r.endsAt === undefined || r.endsAt === r.minute + ARCADE_ROLES[r.gameId].hours * 60));
}
