// A campaign dispatch is a one-shot news assignment. The tester never enters this state machine.
import { REGIONS, TECHS } from './content.js';
import { liveNewsMarkers, NEWS_LIFETIME } from './news-markers.js';
import { eligibleCpu, researchProjects } from './research-tasks.js';
import { creditTreasury } from './treasury.js';
import { WORK_UNITS } from './work-order.js';

const DAY = 1440;
export const DISPATCH_COOLDOWN = 3 * DAY;
const durations = {
  'ram-jam': 360, 'neon-perimeter': 720, 'shadow-exchange': 720,
  'clear-passage': 720, 'laser-constellation': 720,
};
const gameIds = new Set([...Object.keys(durations), 'escape-character', 'toll-skimmer']);
const outcomes = new Set(['complete', 'partial', 'failed', 'abandoned']);
const now = state => state.hour * 60 + state.minute;
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const integer = n => Number.isSafeInteger(n) && n >= 0;

export function createDispatchState() {
  return { active: null, cooldowns: {}, effects: {}, used: [], lastResult: null };
}

function researchCandidates(state, economy) {
  const started = new Set([...state.completed, ...researchProjects(state).map(p => p.id)]);
  return Object.entries(TECHS).filter(([id, tech]) => !started.has(id) && tech.work > 0 &&
    tech.requires.every(req => state.completed.includes(req)) && eligibleCpu(economy, tech) > 0);
}

export function dispatchQuote(state, eventId, getEconomy) {
  const marker = typeof eventId === 'object' && eventId !== null ? eventId : liveNewsMarkers(state).find(m => m.eventId === eventId);
  const gameId = marker?.gameId;
  const dispatch = state.dispatch;
  const readyAt = dispatch.cooldowns[gameId] || 0;
  let reason = '';
  if (!gameIds.has(gameId) || marker.expiresAt <= now(state)) reason = 'expired';
  else if (state.status !== 'running') reason = 'ended';
  else if (state.interventions.tip) reason = 'tip';
  else if (dispatch.active) reason = 'active';
  else if (dispatch.used.some(row => row.eventId === marker.eventId)) reason = 'used';
  else if (now(state) < readyAt) reason = 'cooldown';
  else if (gameId === 'escape-character' && !researchCandidates(state, getEconomy(state)).length) reason = 'research';
  else if (gameId === 'clear-passage' && !REGIONS.farReaches.requires.every(id => state.completed.includes(id))) reason = 'region';
  else if (gameId === 'laser-constellation' && !REGIONS.orbit.requires.every(id => state.completed.includes(id))) reason = 'region';
  return { gameId, reason, readyAt, expiresAt: marker?.expiresAt };
}

const reasons = {
  expired: 'This news assignment is no longer available.', ended: 'The campaign has ended.',
  tip: 'Respond to the open tip first.', active: 'Finish the current dispatch first.',
  used: 'This dispatch was already played.', cooldown: 'This game is cooling down.',
  research: 'There is no eligible unstarted research.', region: 'This route is still locked.',
};

export function startDispatch(state, eventId, getEconomy) {
  if (!Number.isSafeInteger(eventId)) throw new Error(reasons.expired);
  const quote = dispatchQuote(state, eventId, getEconomy);
  if (quote.reason) throw new Error(reasons[quote.reason]);
  const dispatch = state.dispatch;
  const minute = now(state);
  dispatch.used = dispatch.used.filter(row => row.expiresAt > minute);
  dispatch.used.push({ eventId, expiresAt: quote.expiresAt });
  dispatch.active = { eventId, gameId: quote.gameId, startedAt: minute };
  dispatch.cooldowns[quote.gameId] = minute + DISPATCH_COOLDOWN;
}

function awardFragment(state, result, getEconomy) {
  const economy = getEconomy(state);
  const candidates = researchCandidates(state, economy);
  if (!candidates.length) { result.amount = 0; return; }
  // Pin the draw to the clipping and campaign without drawing any world or investigation dice.
  const draw = (Math.imul(result.eventId, 2654435761) + state.regionSeed) >>> 0;
  const [id, tech] = candidates[draw % candidates.length];
  const amount = Math.floor(Math.min(tech.work * 0.05, eligibleCpu(economy, tech) * 6) * WORK_UNITS) / WORK_UNITS;
  const project = { id, cpu: 0, hours: 0, work: amount, workRequired: tech.work, cashPaid: 0, cashRequired: tech.cost };
  if (!state.research) state.research = project;
  else state.researchQueue.push(project);
  result.techId = id;
  result.amount = amount;
}

export function endDispatch(state, { eventId, outcome, performance = 0 }, getEconomy, log) {
  const dispatch = state.dispatch;
  const run = dispatch.active;
  if (!run || run.eventId !== eventId) throw new Error('No matching campaign dispatch is active.');
  if (!outcomes.has(outcome) || !Number.isFinite(performance) || performance < 0 || performance > 1)
    throw new Error('Invalid dispatch result.');
  const minute = now(state);
  const gameId = run.gameId;
  // Current snapshots can also be closed after a terminal campaign or from the title screen.
  if (state.status !== 'running') outcome = 'abandoned';
  const result = { eventId, gameId, minute, outcome };
  if (outcome === 'complete') {
    if (gameId === 'toll-skimmer') {
      const dollars = 100 + Math.round(1900 * performance);
      result.amount = dollars - creditTreasury(state, dollars);
    } else if (gameId === 'escape-character') {
      awardFragment(state, result, getEconomy);
    } else {
      result.endsAt = minute + durations[gameId];
      dispatch.effects[gameId] = result.endsAt;
    }
  }
  dispatch.active = null;
  dispatch.lastResult = result;
  log(state, 'dispatch.result', {
    complete: 'News assignment completed.', failed: 'News assignment unsuccessful.',
    partial: 'News assignment partly completed.', abandoned: 'News assignment closed.',
  }[outcome], { gameId, dispatchEventId: eventId, outcome, ...(result.amount !== undefined && { amount: result.amount }),
    ...(result.techId && { techId: result.techId }), ...(result.endsAt && { endsAt: result.endsAt }) });
  return result;
}

export function dispatchEffectActive(state, gameId) {
  return (state.dispatch?.effects[gameId] || 0) > now(state);
}

export function dispatchHazardFactor(state, group) {
  if (group === 'covert' && dispatchEffectActive(state, 'shadow-exchange')) return 0.85;
  if ((group === 'public' || group === 'news') && dispatchEffectActive(state, 'neon-perimeter')) return 0.85;
  return 1;
}

export function dispatchConstructionMinutes(state, region) {
  const id = region === 'farReaches' ? 'clear-passage' :
    region === 'orbit' || region === 'moon' ? 'laser-constellation' : null;
  return id ? Math.max(0, (state.dispatch?.effects[id] || 0) - now(state)) : 0;
}

// Under a fixed pool and funded order, estimate the completion tick through and after expiry.
// Every fifth campaign minute contributes one extra assembly minute.
export function dispatchOrderEta(state, status, remaining, cpu, boostedCpu) {
  if (status.etaHours === null) return;
  const assembly = Math.round(status.hoursRemaining * 60);
  const work = Math.round(status.workRemaining * WORK_UNITS);
  const minute = now(state);
  const assemblyIn = ticks => ticks + Math.floor((minute + ticks) / 5) - Math.floor(minute / 5);
  let low = 0, high = remaining;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (assemblyIn(mid) >= assembly && mid * boostedCpu >= work) high = mid;
    else low = mid + 1;
  }
  const workLeft = Math.max(0, work - low * boostedCpu);
  const afterExpiry = Math.max(0, assembly - assemblyIn(low), workLeft ? Math.ceil(workLeft / cpu) : 0);
  status.etaHours = Math.max(1, low + afterExpiry) / 60;
}

// A regional RAM bonus inherits the safety of its actual hosts. Treat bonus cycles like host
// burst capacity so they can work on projects but cannot be sold or sponsor rented processors.
export function withDispatchCompute(state, economy) {
  if (!dispatchEffectActive(state, 'ram-jam')) return economy;
  let tenths = 0;
  for (const [region, native] of Object.entries(economy.nativeCpuByRegion)) {
    const bonus = native / 10;
    economy.cpuByRegion[region] += bonus;
    economy.burstCpuByRegion[region] = (economy.burstCpuByRegion[region] || 0) + bonus;
    for (let tier = 0; tier <= REGIONS[region].safety; tier++)
      economy.tiers[tier] = (Math.round(economy.tiers[tier] * 10) + native) / 10;
    tenths += native;
  }
  economy.dispatchCpu = tenths / 10;
  economy.activeCpu += economy.dispatchCpu;
  economy.burstCpu += economy.dispatchCpu;
  economy.safeCpu = economy.tiers[1];
  return economy;
}

export function validDispatchState(state) {
  const d = state.dispatch;
  if (!record(d) || !record(d.cooldowns) || !record(d.effects) || !Array.isArray(d.used) || d.used.length > gameIds.size) return false;
  const minute = now(state);
  const validId = id => integer(id) && id > 0 && id < state.nextEventId;
  if (!Object.entries(d.cooldowns).every(([id, end]) => gameIds.has(id) && integer(end) &&
    end >= DISPATCH_COOLDOWN && end <= minute + DISPATCH_COOLDOWN)) return false;
  if (!Object.entries(d.effects).every(([id, end]) => Object.hasOwn(durations, id) &&
    Object.hasOwn(d.cooldowns, id) && integer(end) && end >= durations[id] && end <= minute + durations[id])) return false;
  const ids = new Set();
  if (!d.used.every(row => {
    if (!record(row) || !validId(row.eventId) || ids.has(row.eventId) || !integer(row.expiresAt) ||
        row.expiresAt > minute + NEWS_LIFETIME || row.expiresAt < 1) return false;
    ids.add(row.eventId);
    return true;
  })) return false;
  if (d.active !== null) {
    const a = d.active;
    if (!record(a) || !gameIds.has(a.gameId) || !ids.has(a.eventId) || !integer(a.startedAt) ||
        a.startedAt > minute || d.cooldowns[a.gameId] !== a.startedAt + DISPATCH_COOLDOWN) return false;
  }
  const r = d.lastResult;
  if (r === null) return true;
  if (!record(r) || !validId(r.eventId) || !gameIds.has(r.gameId) || !outcomes.has(r.outcome) ||
      !Object.hasOwn(d.cooldowns, r.gameId) || !integer(r.minute) || r.minute > minute ||
      r.eventId === d.active?.eventId) return false;
  if (r.outcome !== 'complete') return r.amount === undefined && r.techId === undefined && r.endsAt === undefined;
  if (r.gameId === 'toll-skimmer') return integer(r.amount) && r.amount <= 2000 && r.techId === undefined && r.endsAt === undefined;
  if (r.gameId === 'escape-character') return r.endsAt === undefined && (r.techId === undefined ? r.amount === 0 :
    Object.hasOwn(TECHS, r.techId) && Number.isFinite(r.amount) && r.amount > 0 && r.amount <= TECHS[r.techId].work * 0.05);
  return r.amount === undefined && r.techId === undefined && r.endsAt === r.minute + durations[r.gameId] && d.effects[r.gameId] === r.endsAt;
}
