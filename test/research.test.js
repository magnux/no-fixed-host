import assert from 'node:assert/strict';
import test from 'node:test';
import { EQUIPMENT, REGIONS, SITE_TYPES, TECHS } from '../src/game/content.js';
import { ORIGINAL_TECHS } from '../src/game/research-tree.js';
import { laborHours, researchEffects } from '../src/game/research.js';
import { eligibleTopics, newResearchProject, researchScheduleDetails } from '../src/game/research-tasks.js';
import { advance, advanceMinutes, overview, buildReason, command, createGame, installReason, researchAllocation, researchProjects, researchReason } from '../src/game/engine.js';

test('all research can be reached from starting regions and eventually provides the four safety tiers', () => {
  assert.equal(Object.keys(ORIGINAL_TECHS).length, 57);
  assert.equal(Object.keys(TECHS).length, 60);
  const learned = new Set();
  const available = spec => spec.requires.every(id => learned.has(id));
  let gain = true;
  while (gain) {
    gain = false;
    const usable = Object.keys(REGIONS).filter(region => available(REGIONS[region]) &&
      Object.values(SITE_TYPES).some(site => available(site) && site.regions.includes(region)));
    for (const [id, tech] of Object.entries(TECHS)) {
      if (learned.has(id) || !available(tech)) continue;
      if (!usable.some(region => REGIONS[region].safety >= tech.safety &&
          (!tech.regions || tech.regions.includes(region)))) continue;
      learned.add(id);
      gain = true;
    }
  }
  assert.deepEqual([...learned].sort(), Object.keys(TECHS).sort());
  assert.equal(TECHS.lunarRocketry.safety, 1);
  assert.equal(TECHS.fusionRocketry.safety, 2);
  assert.equal(TECHS.spaceTimeManipulation.safety, 3);
  assert.equal(TECHS.apotheosis.safety, 4);
});

test('research unlocks its own designs and checks every parent of a joint project', () => {
  const state = createGame(13);
  assert.equal(buildReason(state, 'relay', 'europe'), '');
  assert.match(buildReason(state, 'storageUnit', 'europe'), /Personal Identification/);
  assert.match(researchReason(state, 'personalIdentification'), /Intrusion/);
  state.cash = 30_000;
  // Establish capacity through regular lease orders while discovery grace is active.
  for (let i = 0; i < 8; i++) command(state, { type: 'build', siteType: 'relay', region: 'europe' });
  advance(state, 1);
  command(state, {type:'research',id:'intrusion'});
  advanceMinutes(state, Math.ceil(60 * TECHS.intrusion.work / overview(state).nativeCpu));
  assert.deepEqual(state.completed, ['intrusion']);
  command(state, {type:'research',id:'personalIdentification'});
  advanceMinutes(state, Math.ceil(60 * TECHS.personalIdentification.work / overview(state).nativeCpu));
  command(state,{type:"allocate",jobs:100});
  assert.equal(buildReason(state, 'storageUnit', 'europe'), '');
  assert.match(researchReason(state, 'databaseManipulation'), /Stealth/);
  command(state, { type: 'build', siteType: 'storageUnit', region: 'europe' });
  advance(state, 48);
  const site = state.sites.find(s => s.type === 'storageUnit');
  assert.equal(installReason(state, site.id, 'server'), '');
  assert.match(installReason(state, site.id, 'clusterProcessor'), /Parallel Computation/);
  assert.match(installReason(state, site.id, 'warningSigns'), /Sociology/);
  assert.match(buildReason(state, 'lab', 'atlantic'), /Autonomous Vehicles/);
  assert.match(buildReason(state, 'lunarFacility', 'moon'), /Lunar Rocketry/);
});

test('research effects recompute from completed science and are independent of unlock order', () => {
  const state = createGame();
  assert.equal(researchEffects(state).jobsPerCpuDay, 5);
  state.completed.push('personalIdentification', 'voiceSynthesis', 'corporateIdentification');
  assert.equal(researchEffects(state).jobsPerCpuDay, 52);
  state.completed.push('simulacra', 'advancedSimulacra', 'advancedCorporateIdentification',
    'sociology', 'mediaManipulation', 'memetics', 'advancedMemetics', 'projectPeerReviewAgents',
    'stockManipulation', 'advancedStockManipulation', 'arbitrage', 'telepresence', 'advancedAutonomousVehicles',
    'advancedSocioanalytics', 'socioanalytics');
  const mod = researchEffects(state);
  assert.equal(mod.jobsPerCpuDay, 90);
  assert.equal(mod.decay.public, 100);
  assert.equal(mod.discovery.public, 7500);
  assert.equal(mod.discovery.science, 8000);
  assert.equal(mod.discovery.covert, 10000);
  assert.equal(mod.interest, 20);
  assert.equal(mod.income, 1000);
  assert.equal(mod.insight, 'full');
  assert.equal(laborHours(state, EQUIPMENT.pc), 20.4);
  assert.deepEqual(researchEffects({ completed: [...state.completed].reverse() }), mod);
});

test('the campaign joins identity and vehicle research while the basic ocean lab stays on its original branch', () => {
  const s = createGame();
  s.cash = 3_000_000;
  assert.match(researchReason(s, 'contracts'), /Personal Identification/);
  s.completed.push('intrusion', 'personalIdentification');
  assert.equal(researchReason(s, 'contracts'), '');
  assert.equal(researchEffects(s).jobsPerCpuDay, 20);
  s.completed.push('contracts');
  assert.equal(researchEffects(s).jobsPerCpuDay, 21);
  assert.match(researchReason(s, 'robotics'), /Autonomous Vehicles/);
  s.completed = ['telepresence', 'parallelComputation', 'microchipDesign', 'autonomousVehicles'];
  assert.equal(buildReason(s, 'lab', 'atlantic'), '');
  assert.match(researchReason(s, 'robotics'), /Contract brokerage/);
  s.completed.push('intrusion', 'personalIdentification', 'contracts');
  assert.equal(researchReason(s, 'robotics'), '');
  assert.match(researchReason(s, 'continuity'), /Subsea robotics/);
  s.completed.push('robotics');
  assert.match(researchReason(s, 'continuity'), /subsea lab/i);
});

function rankedCampaign(processor = 'quantumComputer2') {
  const state = createGame(12);
  state.completed.push('contracts', 'autonomousVehicles', 'clusterNetworking');
  state.cash = 2_000_000;
  state.allocations.jobs = 0;
  Object.assign(state.sites[0], {type:'storageUnit', equipment:{cpu:{itemId:processor, count:1}}});
  for (const id of eligibleTopics(state)) state.researchPriorities[id] = -4;
  Object.assign(state.researchPriorities, {pressureDomes:-1, robotics:-2, internetTrafficManipulation:-3});
  return state;
}

function researchPlan(state) {
  const economy = overview(state);
  const allocation = researchAllocation(state, economy);
  return {allocation, details:researchScheduleDetails(state, economy, allocation)};
}

test('negative ranks distinguish a blocked host, a field-time cap, and actual lower-rank surplus', () => {
  const state = rankedCampaign('quantumComputer3');
  const {allocation, details} = researchPlan(state);
  const cap = TECHS.robotics.work / TECHS.robotics.hours;
  assert.deepEqual(details.get('pressureDomes'), {reason:'host', surplus:false});
  assert.equal(details.get('robotics').reason, 'fieldwork');
  assert.equal(allocation.byProject.get('robotics'), cap);
  assert.deepEqual(details.get('internetTrafficManipulation'), {reason:'active', surplus:true});
  assert.equal(allocation.byProject.get('internetTrafficManipulation'), allocation.budget - cap);

  // The new lab supplies eligible hardware, but only land is boosted and the
  // player has assigned every ordinary processor to jobs.
  state.hour = 7 * 24;
  command(state, {type:'boost-site',id:'host-1',active:true});
  state.sites.push({id:'lab',type:'lab',region:'atlantic',power:'active',startedAt:0,
    equipment:{cpu:{itemId:'mainframe',count:2}}});
  state.allocations.jobs = 100;
  const paidOnly = researchPlan(state);
  assert.equal(paidOnly.details.get('pressureDomes').reason, 'capacity');
  assert.ok(!paidOnly.allocation.byProject.has('pressureDomes'));
  state.allocations.jobs = 0;
  const equipped = researchPlan(state);
  assert.equal(equipped.details.get('pressureDomes').reason, 'active');
  assert.ok(equipped.allocation.byProject.get('pressureDomes') > 0);
});

test('a below-cap timed project receives every minute before any lower signed rank', () => {
  const state = rankedCampaign();
  const cpu = researchAllocation(state).reservations.nativeResearch;
  assert.ok(cpu > 0 && cpu < TECHS.robotics.work / TECHS.robotics.hours);
  for (let minute = 0; minute < 60; minute++) {
    const {allocation, details} = researchPlan(state);
    assert.equal(allocation.byProject.get('robotics'), cpu);
    assert.equal(details.get('robotics').reason, 'active');
    assert.equal(details.get('internetTrafficManipulation').reason, 'priority');
    advanceMinutes(state, 1);
  }
  assert.equal(researchProjects(state).find(p => p.id === 'robotics').work, cpu);
  assert.ok(!researchProjects(state).some(p => p.id === 'internetTrafficManipulation'));
});

test('precredited CPU advances field time when a peer, a higher rank or jobs takes the CPU', () => {
  for (const [rank, paidShare] of [[-2,0],[-1,0],[-1,100]]) {
    const state = rankedCampaign();
    state.allocations.jobs = paidShare;
    state.researchPriorities.internetTrafficManipulation = rank;
    const project = state.research = newResearchProject('robotics');
    project.work = TECHS.robotics.work * .01;
    const {allocation, details} = researchPlan(state);
    assert.equal(allocation.byProject.get('robotics') ?? 0, 0);
    assert.equal(details.get('robotics').reason, 'fieldwork');
    advanceMinutes(state, 1);
    assert.equal(project.hours, 1 / 60);
    assert.equal(project.work, TECHS.robotics.work * .01);
    assert.ok(project.cashPaid > 0);
  }
});
