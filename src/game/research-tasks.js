import { REGIONS, TECHS } from './content.js';
import { researchInterval } from './work-order.js';

export const cpuUnits = cpu => Math.round(cpu * 100);
export function researchProjects(state) {
  return state.research ? [state.research, ...(state.researchQueue || [])] : [];
}
export const validPriority = rank => Number.isSafeInteger(rank) && Math.abs(rank) <= 1_000_000;

export function eligibleCpu(economy, tech) {
  if (!tech.regions) return economy.tiers[tech.safety];
  return tech.regions.reduce((total, id) =>
    total + (REGIONS[id].safety >= tech.safety ? economy.cpuByRegion[id] || 0 : 0), 0);
}
// Hardware must be in a suitable region, and its cycles must be available to
// research. In particular a boost on land cannot sponsor remote research.
export function eligibleResearchCpu(economy, tech, allocation) {
  const native = eligibleCpu({tiers:economy.nativeTiers, cpuByRegion:economy.nativeCpuByRegion}, tech);
  return (Math.min(cpuUnits(native), cpuUnits(allocation.reservations.nativeResearch)) +
    cpuUnits(eligibleCpu(economy, tech) - native)) / 100;
}

export function newResearchProject(id) {
  const tech = TECHS[id];
  return { id, work: 0, hours: 0, cashRequired: tech.cost, cashPaid: 0, workRequired: tech.work };
}

export function trackResearch(state, project) {
  if (!state.research) state.research = project;
  else state.researchQueue.push(project);
}

// Allocation uses integer centi-CPU minutes end to end. Build an ordered row
// list once per unlock configuration. Its catalog order also breaks legacy rank ties.
const cachedTopics = new WeakMap();
export function eligibleTopics(state) {
  const key = state.completed.join('|');
  const hit = cachedTopics.get(state);
  if (hit?.key === key) return hit.ids;
  const known = new Set(state.completed);
  const ids = Object.keys(TECHS).filter(id => !known.has(id) && TECHS[id].requires.every(parent => known.has(parent)));
  cachedTopics.set(state, { key, ids });
  return ids;
}

// Keep signed legacy priorities readable; the catalog is stable across languages.
export function researchOrder(state) {
  const ranks = state.researchPriorities;
  return [...eligibleTopics(state)].sort((a, b) => (ranks[b] ?? 0) - (ranks[a] ?? 0));
}

export function storeResearchOrder(state, ids) {
  state.researchPriorities = Object.fromEntries(ids.map((id, i) => [id, ids.length - i]));
}

export function moveResearch(state, id, before) {
  const order = researchOrder(state);
  if (!order.includes(id) || (before !== null && !order.includes(before))) throw new Error('The topic is unavailable.');
  if (id === before) return;
  order.splice(order.indexOf(id), 1);
  order.splice(before === null ? order.length : order.indexOf(before), 0, id);
  storeResearchOrder(state, order);
}

export function emptyAllocation(economy, reservations, preview = false) {
  return { tiers: economy.tiers, budget: 0, byProject: new Map(), nativeByProject: new Map(),
    rentedByProject: new Map(), cashAtTurn: preview ? new Map() : null, reservations };
}

// The first payable project with suitable hardware gets the research CPU for
// this minute. Previously paid fieldwork can advance its clock without CPU.
export function scheduleResearch(state, economy, allocation, availableCash, settle) {
  const nativeLimit = cpuUnits(allocation.reservations.nativeResearch);
  if (!nativeLimit && !economy.burstCpu && !state.research) return;
  const projects = new Map(researchProjects(state).map(project => [project.id, project]));
  const nativeEconomy = { tiers: economy.nativeTiers, cpuByRegion: economy.nativeCpuByRegion };
  let cash = availableCash;
  for (const id of researchOrder(state)) {
    const tech = TECHS[id];
    const total = cpuUnits(eligibleCpu(economy, tech));
    if (!total) continue;
    const tracked = projects.get(id);
    allocation.cashAtTurn?.set(id, cash);
    if (!tracked && (allocation.budget || (!nativeLimit && !economy.burstCpu))) continue;
    const project = tracked ?? newResearchProject(id);
    let native = 0, bonus = 0;
    if (!allocation.budget && project.work < tech.work) {
      const owned = cpuUnits(eligibleCpu(nativeEconomy, tech));
      const availableBonus = total - owned;
      const available = Math.min(nativeLimit, owned) + availableBonus;
      // Only chips actually needed by the project may sponsor a paid rental.
      const grant = researchInterval(project, tech, available, cash).used;
      bonus = Math.min(grant, availableBonus);
      native = grant - bonus;
    }
    if (!native && !bonus && !tracked) continue;
    const progress = settle(project, native, bonus, Boolean(tracked));
    cash -= progress.spent;
    if (!progress.native && !progress.bonus) continue;
    allocation.budget = (progress.native + progress.bonus) / 100;
    allocation.byProject.set(id, allocation.budget);
    allocation.nativeByProject.set(id, progress.native / 100);
    allocation.rentedByProject.set(id, progress.rented / 100);
  }
}

// Explain the same minute that the dispatcher previewed. Use the wallet at
// each topic's turn, after earlier orders, and include external CPU actually used.
export function researchScheduleDetails(state, economy, allocation) {
  const ids = eligibleTopics(state);
  const projects = new Map(researchProjects(state).map(project => [project.id, project]));
  const result = new Map();
  for (const id of ids) {
    const tech = TECHS[id];
    const project = projects.get(id) ?? newResearchProject(id);
    const used = cpuUnits((allocation.byProject.get(id) ?? 0) + (allocation.rentedByProject.get(id) ?? 0));
    const cash = allocation.cashAtTurn?.get(id);
    let reason = 'priority';
    if (!eligibleCpu(economy, tech)) reason = 'host';
    else if (cash !== undefined && tech.hours && project.hours < tech.hours) {
      const field = researchInterval(project, tech, Infinity, Infinity, 1);
      const payable = researchInterval(project, tech, used, cash, 1);
      if (used === field.used && payable.hours === field.hours && field.hours > project.hours &&
          (field.work < tech.work || !used)) reason = 'fieldwork';
    }
    if (reason === 'priority') {
      if (used) reason = 'active';
      else if (!eligibleResearchCpu(economy, tech, allocation)) reason = 'capacity';
      else if (cash !== undefined && project.cashPaid < tech.cost &&
          !researchInterval(project, tech, Infinity, cash, 1).used) reason = 'funds';
    }
    result.set(id, {reason});
  }
  return result;
}
