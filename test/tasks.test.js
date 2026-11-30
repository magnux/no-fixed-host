import assert from 'node:assert/strict';
import test from 'node:test';
import { TECHS } from '../src/game/content.js';
import { advanceMinutes, command, createGame, overview, previewWork, researchAllocation, researchCpuLimit, researchProjects, validateSave } from '../src/game/engine.js';
import { decodeCampaign, encodeCampaign } from '../src/persistence.js';

const rank = (state, id, priority) => command(state, {type:'research-priority', id, priority});
const split = (state, jobs) => command(state, {type:'allocate', jobs});
const grant = (state, id) => {
  if (state.completed.includes(id)) return;
  TECHS[id].requires.forEach(parent => grant(state, parent));
  state.completed.push(id);
};
const units = value => Math.round(value * 100);

test('only credited work opens a project; priorities, costs and shares survive a reload', () => {
  const s = createGame(17);
  const native = overview(s).nativeCpu;
  assert.equal(s.allocations.jobs, 100);
  rank(s, 'intrusion', 3);
  rank(s, 'stealth', -1);
  advanceMinutes(s);
  assert.equal(s.research, null);
  split(s, 30);
  const next = researchAllocation(s);
  assert.equal(units(next.reservations.jobs), Math.round(units(native)*.3));
  assert.equal(units(next.byProject.get('intrusion')), units(native) - units(next.reservations.jobs));
  advanceMinutes(s, 50);
  assert.deepEqual(researchProjects(s).map(p=>p.id), ['intrusion']);
  assert.ok(s.research.work > 0);
  const copy = decodeCampaign(encodeCampaign(s));
  assert.deepEqual(copy, s);
  advanceMinutes(copy,77);
  advanceMinutes(s,77);
  assert.deepEqual(copy,s);
  split(s,100);
  const work = s.research.work;
  advanceMinutes(s,60);
  assert.equal(s.research.work,work);
  const original = structuredClone(s);
  for (const value of [NaN, 1.7, Infinity, 1e12]) assert.throws(()=>rank(s,'intrusion',value));
  assert.throws(()=>rank(s,'apotheosis',3));
  assert.deepEqual(s, original);
  s.researchPriorities.intrusion = 1.5;
  assert.equal(validateSave(s),false);
});

test('ties share hundredths fairly; a temporarily deferred topic resumes after its peer finishes', () => {
  const s = createGame(21);
  split(s,98);
  assert.equal(units(researchAllocation(s).reservations.nativeResearch),1);
  const eligible = Object.keys(TECHS).filter(id => !TECHS[id].requires.length);
  advanceMinutes(s, eligible.length);
  const peers = researchProjects(s);
  assert.equal(peers.length,eligible.length);
  for (const p of peers) assert.equal(Math.round(p.work*6000),1);
  rank(s,'intrusion',4);
  rank(s,'stealth',3);
  const intrusion = peers.find(p => p.id === 'intrusion');
  intrusion.work = TECHS.intrusion.work - 1/6000;
  advanceMinutes(s,1);
  assert.ok(s.completed.includes('intrusion'));
  assert.equal(s.researchPriorities.intrusion, undefined);
  assert.deepEqual([...researchAllocation(s).byProject.keys()],['stealth']);
});

test('cash-blocked research releases ordinary and boost capacity to the next runnable rank', () => {
  const s = createGame();
  s.hour = 7 * 24;
  command(s,{type:'boost-site',id:'host-1',active:true});
  s.cash = 0;
  rank(s,'stealth',2);
  rank(s,'intrusion',1);
  const forecast = researchAllocation(s);
  assert.equal(forecast.byProject.get('intrusion'), overview(s).burstCpu);
  assert.equal(forecast.byProject.has('stealth'), false);
  assert.equal(forecast.nativeByProject.get('intrusion'),0);
  assert.equal(forecast.reservations.jobs,overview(s).nativeCpu);
  s.cash = 1;
  assert.ok(researchAllocation(s).byProject.get('stealth') > 0);
  advanceMinutes(s);
  assert.equal(s.research.id, 'stealth');
});

test('queued construction reserves only usable native work before the slider or bonuses', () => {
  const s = createGame();
  grant(s,'intrusion');
  command(s,{type:'build',region:'coast',siteType:'sharedTime'});
  s.hour = 7 * 24;
  command(s,{type:'boost-site',id:'host-1',active:true});
  split(s,100);
  const result = previewWork(s);
  assert.equal(result.orders.get(s.builds[0]).cpu,overview(s).nativeCpu);
  assert.equal(result.allocation.reservations.jobs,0);
  assert.equal(result.researchCpu,overview(s).burstCpu);
  assert.equal(result.allocation.reservations.idleSales,0);
  const work = s.builds[0].work;
  advanceMinutes(s);
  assert.equal(Math.round((s.builds[0].work-work)*6000),units(result.allocation.reservations.production));
});

test('ground bonuses cannot fund lunar experiments, rent a sponsor, or substitute for mandatory upkeep', () => {
  const s = createGame(2);
  TECHS.fusionPower.requires.forEach(id => grant(s,id));
  s.sites.push({id:'host-3',region:'coast',type:'relay',power:'active',startedAt:0});
  s.sites.push({id:'host-2',region:'moon',type:'capsule',power:'active',startedAt:0});
  s.hour = 7 * 24;
  command(s,{type:'boost-site',id:'host-1',active:true});
  const {reservations} = researchAllocation(s);
  assert.ok(reservations.maintenance>0);
  assert.equal(researchCpuLimit(s,'fusionPower'),0);
  rank(s,'fusionPower',100);
  assert.equal(researchAllocation(s).byProject.has('fusionPower'),false);
  split(s,0);
  assert.ok(researchAllocation(s).nativeByProject.get('fusionPower') > 0);
  command(s,{type:'power',id:'host-2',power:'sleep'});
  assert.equal(researchAllocation(s).byProject.has('fusionPower'),false);
  assert.equal(researchCpuLimit(s,'fusionPower'),0);
});

test('both one-percent endpoints on a half-CPU terminal deliver exactly over time and rotate two tied priorities', () => {
  for (const paidPercent of [1, 99]) {
    const state = createGame(15);
    assert.equal(overview(state).nativeCpu, 0.5);
    rank(state, 'intrusion', 2);
    rank(state, 'stealth', 2);
    split(state, paidPercent);
    const totals = { jobs: 0, research: 0 };
    for (let minute = 0; minute < 100; minute++) {
      const before = researchProjects(state).reduce((sum,p) => sum + Math.round(p.work*6000), 0);
      const allocation = researchAllocation(state);
      totals.jobs += units(allocation.reservations.jobs);
      totals.research += units(allocation.budget);
      assert.equal(units(allocation.reservations.jobs) + units(allocation.budget), 50);
      advanceMinutes(state);
      const after = researchProjects(state).reduce((sum,p) => sum + Math.round(p.work*6000), 0);
      assert.equal(after-before,units(allocation.budget));
    }
    assert.equal(totals.jobs, 50 * paidPercent);
    assert.equal(totals.research, 50 * (100-paidPercent));
    if (paidPercent===99) {
      for (const p of researchProjects(state)) assert.equal(Math.round(p.work*6000),25);
      assert.equal(researchProjects(state).length,2);
    }
    assert.ok(validateSave(state));
  }
});

test('new rows inherit the lowest visible rank including implicit zero, after selecting a license', () => {
  for (const values of [[7,4,5,8],[-2,-6,0,-3],[0,0,0,0]]) {
    const state = createGame(19);
    const rest = ['stealth','sociology','telepresence','stockManipulation'];
    rest.forEach((id,i) => rank(state,id,values[i]));
    rank(state,'intrusion',-20);
    command(state,{type:'license-research',id:'intrusion'});
    assert.ok(state.completed.includes('intrusion'));
    for (const child of ['personalIdentification','exploitDiscoveryRepair']) {
      assert.equal(state.researchPriorities[child] ?? 0,Math.min(...values));
    }
    const saved = decodeCampaign(encodeCampaign(state));
    assert.deepEqual(saved.researchPriorities,state.researchPriorities);
    rest.forEach((id,i) => assert.equal(saved.researchPriorities[id] ?? 0,values[i]));
  }
});

test('simultaneous research completions give every new topic the same inherited rank', async () => {
  const {newResearchProject,trackResearch} = await import('../src/game/research-tasks.js');
  const state = createGame(3);
  for (const id of ['sociology','telepresence','stockManipulation']) rank(state,id,5);
  for (const id of ['intrusion','stealth']) {
    rank(state,id,-4);
    const project = newResearchProject(id);
    project.work = TECHS[id].work;
    project.cashPaid = TECHS[id].cost;
    project.hours = TECHS[id].hours;
    trackResearch(state,project);
  }
  advanceMinutes(state);
  assert.deepEqual(state.completed.slice().sort(),['intrusion','stealth']);
  const opened = Object.entries(TECHS).filter(([,t]) => t.requires.length && t.requires.every(p=>state.completed.includes(p)));
  assert.ok(opened.length >= 2);
  for (const [id] of opened) assert.equal(state.researchPriorities[id],5);
});
