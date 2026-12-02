import assert from 'node:assert/strict';
import test from 'node:test';
import { advanceMinutes, campaignMinutes, command, createGame, overview, researchAllocation, researchMarketQuote, researchCpuLimit, siteExposure, validateSave } from '../src/game/engine.js';
import { regionFactors } from '../src/game/geography.js';
import { contractorQuote, hostBoostQuote, WEEK } from '../src/game/host-services.js';
import { projectResources } from '../src/game/reports.js';
import { TECHS } from '../src/game/content.js';
import { REGIONS } from '../src/game/content.js';

function network() {
  const state = createGame(47);
  state.cash = 20_000;
  state.completed = ['intrusion','personalIdentification'];
  const region = Object.keys(REGIONS).find(r => {
    const f = regionFactors(state, r);
    return REGIONS[r].terrain === 'urban' && f.cpu === 1 && f.speed === 1 && f.thrift === 1 && f.stealth === 1;
  });
  return { state, region };
}
const power = (state, active) => command(state, { type: 'boost-site', id: 'host-2', active });

test('each host charges its first week from handover and keeps its own clock through later activations', () => {
  const { state, region } = network();
  const first = state.sites[0];
  const quote = site => hostBoostQuote(state, site);
  assert.equal(quote(first).recharge, 0);
  assert.equal(quote(first).nextMinute, WEEK);
  assert.throws(() => command(state, {type:'boost-site', id:first.id, active:true}), /cooling down/);

  state.hour = 7 * 24;
  command(state, {type:'build', siteType:'cluster', region});
  advanceMinutes(state, 24 * 60);
  const second = state.sites[1];
  assert.equal(second.onlineAt, campaignMinutes(state));
  assert.equal(quote(second).nextMinute, second.onlineAt + WEEK);
  assert.equal(quote(second).recharge, 0);
  command(state, {type:'boost-site', id:first.id, active:true});
  const firstDeadline = quote(first).nextMinute;
  assert.equal(quote(second).nextMinute, second.onlineAt + WEEK);
  state.hour += 84;
  assert.equal(quote(second).recharge, .5);
  state.hour += 84;
  assert.equal(quote(second).recharge, 1);
  command(state, {type:'boost-site', id:second.id, active:true});
  command(state, {type:'boost-site', id:second.id, active:false});
  assert.equal(quote(first).nextMinute, firstDeadline);
  command(state, {type:'dismantle', id:second.id});
  command(state, {type:'build', siteType:'relay', region});
  advanceMinutes(state);
  const rebuilt = state.sites[1];
  assert.notEqual(rebuilt.id, second.id);
  assert.equal(quote(rebuilt).recharge, 0);
  assert.ok(validateSave(state));
});

test('host boost doubles this bank for seven days, with an absolute cooldown even across sleep, early termination or reload', () => {
  const { state, region } = network();
  command(state, { type: 'build', siteType: 'relay', region });
  advanceMinutes(state);
  const site = state.sites[1];
  state.hour = 24 * 25; // expose the mature host
  const start = campaignMinutes(state);
  const baseline = siteExposure(state, site);
  const balance = state.cash;
  power(state, true);
  assert.equal(state.cash, balance - 70);
  assert.equal(state.statistics.commercial.boost.paid, 70);
  assert.equal(overview(state).burstCpu, 5);
  assert.equal(siteExposure(state, site).rates.public, 2 * baseline.rates.public);
  assert.equal(hostBoostQuote(state, site).endMinute, start + WEEK);
  command(state, { type: 'power', id: site.id, power: 'sleep' });
  assert.equal(overview(state).burstCpu, 0);
  assert.equal(siteExposure(state, site).rates.public, baseline.rates.public / 4);
  const copy = structuredClone(state);
  command(copy, { type: 'power', id: site.id, power: 'active' });
  copy.hour += 7 * 24;
  assert.equal(hostBoostQuote(copy, copy.sites[1]).active, false);
  assert.equal(overview(copy).burstCpu, 0);
  assert.throws(() => power(copy, true), /cooling down/);
  power(state, false);
  assert.equal(hostBoostQuote(state, site).nextMinute, start + WEEK * 2);
  assert.ok(validateSave(state));
  assert.throws(() => power(state, true), /cooling down/);
  copy.hour += 7 * 24;
  power(copy, true);
  assert.equal(overview(copy).burstCpu, 5);
});

test('boosts keep their ordinary job income at the paid endpoint and never sell idle bonus', () => {
  for (const eligible of [true,false]) {
    const {state} = network();
    if (!eligible) state.completed=Object.keys(TECHS).filter(id=>id!=='apotheosis');
    state.hour = 7 * 24;
    const base = projectResources(state);
    command(state,{type:'boost-site',id:'host-1',active:true});
    const report = projectResources(state);
    assert.equal(report.cpu.burst,24*overview(state).nativeCpu);
    assert.equal(report.cpu.unusedBurst,eligible ? 0 : report.cpu.burst);
    assert.equal(report.cpu.research,eligible ? report.cpu.burst : 0);
    assert.equal(report.cpu.jobs,base.cpu.jobs);
    assert.equal(report.planCash.jobs,base.planCash.jobs);
    assert.equal(report.cash.jobs,base.cash.jobs);
  }
});

test('boosts inherit a ground host’s safety, and an external rental requires real native sponsorship', () => {
  const {state,region} = network();
  state.completed=Object.keys(TECHS).filter(id=> !['fusionPower','apotheosis','sociology'].includes(id));
  command(state,{type:'build',siteType:'relay',region});
  advanceMinutes(state);
  state.sites.push({id:'host-3',type:'capsule',region:'moon',power:'active',startedAt:0});
  state.nextSiteId++;
  state.hour = 7 * 24;
  command(state,{type:'boost-site',id:'host-2',active:true});
  assert.equal(researchCpuLimit(state,'fusionPower'),0);
  assert.equal(researchMarketQuote(state,'sociology').rental.capacity,0);
  assert.ok(researchAllocation(state).byProject.get('sociology')>0);
  command(state,{type:'allocate',jobs:0});
  command(state,{type:'research-priority',id:'fusionPower',priority:1});
  const a=researchAllocation(state);
  assert.ok(a.nativeByProject.get('fusionPower')>0);
  assert.equal(a.nativeByProject.get('fusionPower'),a.byProject.get('fusionPower'));
  assert.equal(researchMarketQuote(state,'sociology').rental.capacity,0, 'a topic waiting behind Fusion has no sponsor');
  command(state,{type:'move-research',id:'sociology',before:'fusionPower'});
  const quote = researchMarketQuote(state,'sociology');
  assert.ok(quote.rental.capacity > 0, 'native compute on the focused topic can sponsor the rental');
  command(state,{type:'rent-research',id:'sociology',maxPrice:quote.rental.deposit});
  advanceMinutes(state);
  assert.ok(state.research.rental.deliveredUnits > 0);
});

test('hiring mid-build preserves sunk cash, CPU, and work; surcharge pays with remaining labor and trail waits for grace', () => {
  const { state, region } = network();
  command(state, { type: 'build', siteType: 'cluster', region });
  advanceMinutes(state, 12 * 60);
  const build = state.builds[0];
  assert.equal(build.cashPaid, 525);
  const q = contractorQuote(state, 'cluster', region, build);
  assert.equal(q.surcharge, 132);
  assert.equal(q.etaHours, 12);
  assert.equal(q.contractEtaHours, 6);
  command(state, { type: 'hire-contractors', id: build.id });
  assert.equal(build.cashPaid, 525);
  assert.equal(build.cashRequired, 1182);
  assert.ok(validateSave(state));
  assert.throws(() => command(state, { type: 'hire-contractors', id: build.id }), /already assigned/);
  advanceMinutes(state, 6 * 60 - 1);
  assert.equal(state.builds.length, 1);
  advanceMinutes(state);
  assert.equal(state.builds.length, 0);
  const site = state.sites[1];
  assert.equal(state.statistics.commercial.contractor.paid, 132);
  assert.equal(site.laborHours, 24);
  assert.equal(site.crewTrailEnd, null);
  state.hour = 23 * 24;
  advanceMinutes(state, 1);
  assert.equal(site.crewTrailEnd, campaignMinutes(state) + WEEK);
  const ordinary = { ...site, crewTrailEnd: undefined };
  assert.ok(Math.abs(siteExposure(state, site).rates.public - siteExposure(state, ordinary).rates.public * 1.2) < 1e-10);
  state.hour += 7 * 24;
  assert.deepEqual(siteExposure(state, site), siteExposure(state, ordinary));
  assert.ok(validateSave(state));
});

test('new ground crews charge regional cash, respect funding and eligibility, and reject remote and zero-labor purchases atomically', () => {
  const { state, region } = network();
  const next = state.nextSiteId;
  assert.throws(() => command(state, { type: 'build', siteType: 'relay', region, contractors: true }), /assembly/);
  assert.equal(state.nextSiteId, next);
  assert.equal(state.builds.length, 0);
  assert.match(contractorQuote(state, 'lunarFacility', 'moon').reason, /ground/);
  state.cash = 100;
  assert.equal(contractorQuote(state, 'storageUnit', region).contractEtaHours, null);
  command(state, { type: 'build', siteType: 'storageUnit', region, contractors: true });
  assert.equal(state.builds[0].cashRequired, 3938);
  advanceMinutes(state, 12 * 60);
  assert.equal(state.builds.length, 1);
  assert.ok(state.builds[0].cashPaid < 3938);
  assert.ok(validateSave(state));
});
