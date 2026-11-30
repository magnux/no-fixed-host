import { REGIONS, TECHS } from './content.js';
import { orderInterval } from './work-order.js';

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
export function newResearchProject(id) {
  const tech = TECHS[id];
  return { id, work: 0, hours: 0, cashRequired: tech.cost, cashPaid: 0, workRequired: tech.work };
}

export function trackResearch(state, project) {
  if (!state.research) state.research = project;
  else state.researchQueue.push(project);
}

// Allocation uses integer centi-CPU minutes end to end. Build an ordered row
// list once per unlock configuration. Clock ticks rotate peers at identical rank.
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

function consume(banks, field, amount) {
  let left = amount;
  for (const bank of banks) {
    const used = Math.min(left, bank[field]);
    left -= used;
    bank[field] -= used;
    if (!left) break;
  }
  return amount - left;
}

// Constraints describe shared supplies. Safety tiers are nested. The subsea
// field requirement is a separate set, so include its union with each tier to
// avoid promising the same native sponsor to a lunar and an ocean project.
function capacityGroups(rows, banks, nativeBudget) {
  const sets = new Map();
  function add(indices) {
    const key = indices.join(',');
    if (!sets.has(key)) sets.set(key, indices);
  }
  add(banks.map((_, i) => i));
  for (const row of rows) add(row.indices);
  const singles = [...sets.values()];
  for (const a of singles) for (const b of singles) {
    if (!a.every(i => b.includes(i)) && !b.every(i => a.includes(i)))
      add([...new Set([...a, ...b])].sort((i,j) => i-j));
  }
  return [...sets.values()].map(indices => {
    const native = indices.reduce((n,i) => n + banks[i].native, 0);
    const bonus = indices.reduce((n,i) => n + banks[i].bonus, 0);
    return { room: Math.min(native, nativeBudget) + bonus,
      members: rows.filter(row => row.indices.every(i => indices.includes(i))) };
  });
}

// Water-fill until a topic reaches its payable work or a shared supply fills.
// One rotated pass distributes indivisible centi-CPU leftovers fairly.
function share(rows, banks, nativeBudget) {
  const groups = capacityGroups(rows, banks, nativeBudget);
  for (const row of rows) row.groups = groups.filter(group => group.members.includes(row));
  let open = rows.filter(row => row.limit > 0 && row.groups.every(group => group.room > 0));
  while (open.length) {
    let block = Math.min(...open.map(row => row.limit - row.grant));
    for (const group of groups) {
      const count = open.reduce((total,row) => total + Number(row.groups.includes(group)), 0);
      if (count) block = Math.min(block, Math.floor(group.room / count));
    }
    for (const row of open) {
      const step = block || Number(row.groups.every(group => group.room > 0));
      row.grant += step;
      for (const group of row.groups) group.room -= step;
    }
    open = open.filter(row => row.grant < row.limit && row.groups.every(group => group.room > 0));
  }
}

export function emptyAllocation(economy, reservations) {
  return { tiers: economy.tiers, budget: 0, byProject: new Map(), nativeByProject: new Map(),
    rentedByProject: new Map(), reservations };
}

// Calls settle exactly once per working topic. Its return reports actual used
// native/bonus/external cycles after cash, sponsorship and field-time limits.
export function scheduleResearch(state, economy, allocation, availableCash, turn, settle) {
  const nativeLimit = cpuUnits(allocation.reservations.nativeResearch);
  let nativeBudget = nativeLimit;
  let cash = availableCash;
  if (!nativeBudget && !economy.burstCpu && !state.research) return;
  const projects = new Map(researchProjects(state).map(p => [p.id,p]));
  const banks = Object.entries(economy.nativeCpuByRegion).map(([id,n]) => ({
    id, tier: REGIONS[id].safety, native:cpuUnits(n), bonus:cpuUnits(economy.burstCpuByRegion[id] || 0),
  })).sort((a,b) => a.tier-b.tier);
  const tiers = new Map();
  for (const id of eligibleTopics(state)) {
    const tech = TECHS[id];
    if (!(eligibleCpu(economy, tech) > 0)) continue;
    const project = projects.get(id);
    if (project && project.work >= tech.work) {
      const p = settle(project, 0, 0, true);
      cash -= p.spent;
      continue;
    }
    if (!nativeLimit && !economy.burstCpu) continue;
    const rank = state.researchPriorities[id] || 0;
    if (!tiers.has(rank)) tiers.set(rank, []);
    tiers.get(rank).push(project ?? newResearchProject(id));
  }
  for (const rank of [...tiers.keys()].sort((a,b) => b-a)) {
    const cohort = tiers.get(rank);
    const rotation = turn % cohort.length;
    const count = nativeBudget + banks.reduce((n,b) => n + b.bonus,0);
    if (!count) break;
    const rows = [...cohort.slice(rotation), ...cohort.slice(0,rotation)].map(p => {
      const tech = TECHS[p.id];
      const limit = orderInterval(p, tech.work, tech.hours, count, cash, 1).used;
      const indices = [];
      for (let i=0; i<banks.length; i++) {
        if (banks[i].tier >= tech.safety && (!tech.regions || tech.regions.includes(banks[i].id))) indices.push(i);
      }
      return { p, indices, grant: 0, limit };
    });
    if (rows.length === 1) {
      const row = rows[0];
      const native = row.indices.reduce((n, i) => n + banks[i].native, 0);
      const bonus = row.indices.reduce((n, i) => n + banks[i].bonus, 0);
      row.grant = Math.min(row.limit, Math.min(nativeBudget, native) + bonus);
    } else {
      share(rows, banks, nativeBudget);
    }
    // Match constrained projects first. Prefer bonus cycles, keeping ordinary
    // chips for jobs and for the parts of a research portfolio that need them.
    for (const row of rows.sort((a,b) => a.indices.length-b.indices.length)) {
      if (!row.grant) continue;
      const eligible = row.indices.map(i => banks[i]);
      const availableBonus = eligible.reduce((n,b) => n+b.bonus,0);
      const availableNative = Math.min(nativeBudget, eligible.reduce((n,b) => n+b.native,0));
      const bonus = Math.min(row.grant, availableBonus);
      const native = Math.min(row.grant-bonus, availableNative);
      // A rental uses native chips as sponsors. Drawing bonus first keeps the
      // current job/research split intact even when a host is commercially boosted.
      const progress = settle(row.p, native, bonus, projects.has(row.p.id));
      cash -= progress.spent;
      consume(eligible, 'bonus', progress.bonus);
      consume(eligible, 'native', progress.native);
      nativeBudget -= progress.native;
      allocation.byProject.set(row.p.id,(progress.native + progress.bonus)/100);
      allocation.nativeByProject.set(row.p.id,progress.native/100);
      allocation.rentedByProject.set(row.p.id,progress.rented/100);
    }
  }
  allocation.budget = [...allocation.byProject.values()].reduce((n,v) => n + cpuUnits(v),0) / 100;
}
