import test from 'node:test';
import assert from 'node:assert/strict';
import { minigames } from '../src/arcade/catalog.js';
import { ARCADE_ROLES, arcadeRole } from '../src/game/arcade-roles.js';
import { attentionEvent, issueAttention, updateAttention } from '../src/game/attention.js';
import { placeById } from '../src/game/places.js';
import { TECHS } from '../src/game/content.js';
import { DISPATCH_COOLDOWN, dispatchHazardFactor, dispatchOrderBenefits, gridDiscount } from '../src/game/dispatches.js';
import { advanceMinutes, campaignMinutes, command, constructionStatuses, createGame, dispatchAvailability, log,
  overview, researchProjects, validateSave } from '../src/game/engine.js';
import { newResearchProject, trackResearch } from '../src/game/research-tasks.js';
import { projectResources } from '../src/game/reports.js';
import { localizedDispatch } from '../src/ui/dispatch-translations.js';

function getOffer(s, gameId) {
  issueAttention(s,[gameId]);
  const offer = s.dispatch.offers.findLast(o => o.gameId === gameId && !dispatchAvailability(s,o).reason);
  assert.ok(offer, 'Expected a playable ' + gameId + ' opportunity');
  return offer;
}
function start(s, gameId) {
  const offer = getOffer(s,gameId);
  command(s,{type:'start-dispatch',eventId:offer.eventId});
  return offer;
}
function settle(s, offer, performance=1, outcome='complete') {
  command(s,{type:'end-dispatch',eventId:offer.eventId,performance,outcome});
  assert.ok(validateSave(s), 'Result must survive saving: ' + offer.gameId);
  return s.dispatch.lastResult;
}
function win(s,id,score) { return settle(s,start(s,id),score); }
function build(s,region,siteType='relay') { command(s,{type:'build',region,siteType}); }
function unlock(s) {
  s.completed=Object.keys(TECHS).filter(id=>!['apotheosis','continuity'].includes(id));
  s.cash=1e9;
}

test('the catalog describes every campaign role, and the rescue game has no ordinary offer', () => {
  assert.deepEqual(Object.keys(ARCADE_ROLES).sort(),minigames.map(g=>g.id).sort());
  for (const id of Object.keys(ARCADE_ROLES)) {
    for (const lang of ['en','es']) for(const value of Object.values(arcadeRole(id,lang))) assert.ok(value.length);
  }
  const s=createGame();
  issueAttention(s,['hot-swap','soundings','orbital-insertion','rollout','black-start','proof-of-pattern']);
  assert.deepEqual(s.dispatch.offers.map(o=>o.gameId),['toll-skimmer']);
  log(s,'news.bulletin','City report.',{storyId:'tollTokens'});
  assert.equal(s.dispatch.offers.length,1);
  advanceMinutes(s,720);
  assert.equal(s.dispatch.offers.length,2);
  assert.equal(s.dispatch.nextId,4);
});

test('each pair of eligible rotation or facility triggers publishes one offer across seeded campaigns', () => {
  const rotation = Object.keys(ARCADE_ROLES).filter(id => id !== 'hot-swap');
  for (let seed = 1; seed <= 32; seed++) {
    for (const source of ['rotation','facility']) {
      const actual = createGame(seed);
      if (source === 'facility') {
        actual.cash = 10000;
        build(actual, actual.sites[0].region);
        advanceMinutes(actual);
        actual.dispatch = structuredClone(createGame(seed).dispatch);
      }
      const baseline = structuredClone(actual);
      const seen = new Set(), all = new Set();
      for (let step = 1; step <= 32; step++) {
        actual.minute = baseline.minute = 0;
        actual.hour = baseline.hour = step * (source === 'rotation' ? 6 : 72);
        if (source === 'rotation') {
          updateAttention(actual);
          issueAttention(baseline, rotation);
        } else {
          const event = {kind:'site.online', siteId:actual.sites[1].id};
          attentionEvent(actual, event);
          issueAttention(baseline, ['first-jump','black-start'], event);
        }
        for (const o of actual.dispatch.offers) if (o.eventId > 1) seen.add(o.eventId);
        for (const o of baseline.dispatch.offers) if (o.eventId > 1) all.add(o.eventId);
        if (step % 2 === 0) assert.equal(seen.size * 2, all.size);
      }
      assert.equal(seen.size,16);
      assert.equal(all.size,32);
      assert.equal(actual.rng,baseline.rng);
      assert.equal(actual.dispatch.nextId,baseline.dispatch.nextId);
    }
  }
});

test('offers keep their host, order, research lab or city dateline through settlement and reload', () => {
  const state=createGame(51);
  const opening=state.dispatch.offers[0], home=state.sites[0];
  assert.equal(opening.placeId,home.placeId);
  assert.equal(opening.region,home.region);
  for (const id of ['escape-character','tell-them-im-weather','neon-perimeter']) {
    const offer=getOffer(state,id), place=placeById(offer.placeId);
    assert.equal(place.region,offer.region);
    assert.ok(Number.isFinite(place.lat));
  }
  trackResearch(state,{...newResearchProject('intrusion'),work:1});
  assert.equal(getOffer(state,'proof-of-pattern').placeId,home.placeId);
  const lunar=createGame(52);
  unlock(lunar);
  build(lunar,'moon','lunarFacility');
  const order=lunar.builds[0], local=getOffer(lunar,'orbital-insertion');
  assert.equal(local.placeId,order.placeId);
  assert.equal(local.region,'moon');
  const restored=JSON.parse(JSON.stringify(lunar));
  assert.ok(validateSave(restored));
  command(restored,{type:'start-dispatch',eventId:local.eventId});
  assert.equal(restored.dispatch.active.placeId,order.placeId);
  const paid=settle(restored,local,.5);
  assert.equal(paid.region,'moon'); assert.equal(paid.placeId,order.placeId);
  assert.equal(restored.events.at(-1).placeId,order.placeId);
});

test('milestones pay proportionally even on losses or leaving, exactly once with treasury accounting', () => {
  for (const [id,cap] of [['toll-skimmer',2000],['dead-drop-circuit',1000]]) {
    for (const [outcome,score] of [['complete',0],['failed',1/3],['abandoned',.5],['complete',1]]) {
      const s=createGame(9), opening=s.cash, offer=start(s,id);
      assert.throws(()=>command(s,{type:'start-dispatch',eventId:offer.eventId}));
      for (const invalid of [-1,1.1,NaN]) assert.throws(()=>settle(s,offer,invalid));
      const result=settle(s,offer,score,outcome), dollars=Math.round(score*cap);
      assert.equal(result.amount ?? 0,dollars);
      assert.equal(s.cash,opening+dollars);
      assert.equal(s.statistics.earnedDollars,s.cash);
      assert.throws(()=>settle(s,offer,score));
      assert.equal(dispatchAvailability(s,offer).reason,'used');
      if (score) assert.match(localizedDispatch(s.events.at(-1),'es').text,/fondos/);
    }
  }
});

test('the saved active opportunity outlives an expired queue, stores progress and cannot be retried', () => {
  const s=createGame(4), offer=start(s,'toll-skimmer');
  command(s,{type:'checkpoint-dispatch',eventId:offer.eventId,performance:.2});
  s.hour+=73; s.events=[]; s.dispatch.offers=[];
  const restored=JSON.parse(JSON.stringify(s));
  assert.ok(validateSave(restored));
  command(restored,{type:'end-dispatch',eventId:offer.eventId,outcome:'abandoned'});
  assert.equal(restored.dispatch.lastResult.amount,400);
  assert.ok(validateSave(restored));
  const next=start(restored,'toll-skimmer');
  assert.notEqual(next.seed,offer.seed);
  assert.equal(restored.dispatch.cooldowns['toll-skimmer'],campaignMinutes(restored)+DISPATCH_COOLDOWN);
});

test('stealth combines the strongest benefit per host and group with fixed individual expiries', () => {
  const s=createGame();
  const local=start(s,'hide'); settle(s,local);
  win(s,'neon-perimeter',1/3); win(s,'shadow-exchange',1); win(s,'tell-them-im-weather',.5);
  assert.equal(s.dispatch.effects['neon-perimeter'].region,null);
  assert.equal(dispatchHazardFactor(s,'news','other'),.95);
  assert.equal(dispatchHazardFactor(s,'public','other'),.95);
  assert.equal(dispatchHazardFactor(s,'news',local.siteId),.9);
  assert.equal(dispatchHazardFactor(s,'science','other'),1);
  assert.equal(dispatchHazardFactor(s,'covert',local.siteId),.85);
  s.hour+=6;
  assert.equal(dispatchHazardFactor(s,'news',local.siteId),.95);
  assert.equal(dispatchHazardFactor(s,'public',local.siteId),1);
  s.hour+=6;
  assert.equal(dispatchHazardFactor(s,'covert',local.siteId),1);
  assert.deepEqual(s.suspicion,{news:0,covert:0,public:0,science:0});
});

test('RAM fractional capacity belongs only to research, follows awake hardware and expires on time', () => {
  const s=createGame(), base=structuredClone(s);
  win(s,'ram-jam',1/3);
  const e=overview(s), b=overview(base);
  const extra=Math.round(b.nativeCpu/30*100)/100;
  assert.equal(e.dispatchCpu,extra);
  assert.deepEqual(e.nativeTiers,b.nativeTiers);
  assert.equal(e.tiers[1],0);
  const f=projectResources(s), baseline=projectResources(base);
  assert.equal(f.cash.jobs,baseline.cash.jobs);
  assert.ok(Math.abs(f.cpu.burst-extra*6)<1e-7);
  command(s,{type:'power',id:s.sites[0].id,power:'sleep'});
  assert.equal(overview(s).activeCpu,0);
  s.hour+=6;
  command(s,{type:'power',id:s.sites[0].id,power:'active'});
  assert.equal(overview(s).activeCpu,b.activeCpu);
});

test('research credits keep all fieldwork and cash due; an unplaceable archive fragment is redeemed when eligible', () => {
  const s=createGame();
  const original=newResearchProject('intrusion'); original.work=1/6000; trackResearch(s,original);
  const proof=win(s,'proof-of-pattern',1/3);
  assert.equal(proof.techId,'intrusion');
  assert.ok(proof.amount>0 && proof.amount<=Math.min(TECHS.intrusion.work*.02,overview(s).nativeCpu*3)/3);
  assert.equal(original.hours,0); assert.equal(original.cashPaid,0);
  const archive=start(s,'escape-character');
  const savedVariant=s.dispatch.active.variant;
  assert.ok(TECHS[s.dispatch.active.techId]);
  command(s,{type:'power',id:'host-1',power:'sleep'});
  const receipt=settle(s,archive,1/3,'failed');
  assert.ok(receipt.banked); assert.equal(s.dispatch.fragment.score,1/3);
  command(s,{type:'power',id:'host-1',power:'active'});
  advanceMinutes(s,1);
  assert.equal(s.dispatch.fragment,null);
  const project=researchProjects(s).find(p=>p!==original);
  assert.ok(project.work>0 && project.work<=Math.min(TECHS[project.id].work*.05,overview(s).nativeCpu*6)/3);
  assert.equal(project.cashPaid,0); assert.equal(project.hours,0);
  s.hour+=73;
  start(s,'escape-character');
  assert.notEqual(s.dispatch.active.variant,savedVariant);
});

test('local relay handover pays only the next purchase in its region; the grid covers only one actual bill', () => {
  const s=createGame(4), home=s.sites[0].region;
  s.cash=10_000;
  build(s,home); advanceMinutes(s);
  const handover=start(s,'first-jump'); settle(s,handover,.5);
  const other=home==='europe'?'asia':'europe';
  build(s,other); assert.equal(s.builds.at(-1).cashPaid,0);
  build(s,handover.region); const order=s.builds.at(-1);
  assert.equal(order.cashPaid,Math.round(order.cashRequired*.05));
  build(s,handover.region); assert.equal(s.builds.at(-1).cashPaid,0);
  advanceMinutes(s);
  const baseline=structuredClone(s); const grid=start(s,'black-start'); settle(s,grid,1/3);
  for (const site of s.sites) assert.equal(gridDiscount(s,site),site.id===grid.siteId?1/3:0);
  assert.ok(overview(s).upkeepPerDay<overview(baseline).upkeepPerDay);
  advanceMinutes(baseline,360); advanceMinutes(s,360);
  assert.ok(s.cash>baseline.cash);
  assert.equal(gridDiscount(s,s.sites.find(h=>h.id===grid.siteId)),0);
});

test('space/ocean jobs bind to existing orders, accelerate only their scopes and respect exact expiry', () => {
  for (const [id,region,type,rate,space] of [
    ['soundings','atlantic','lab',.15,false],['orbital-insertion','moon','lunarFacility',.15,false],
    ['clear-passage','farReaches','scientificOutpost',.2,true],['laser-constellation','orbit','orbitalServer',.2,true],
  ]) {
    const s=createGame(); unlock(s);
    build(s,region,type); const order=s.builds[0];
    win(s,id,1/3);
    const bonuses=dispatchOrderBenefits(s,region,order);
    assert.equal(bonuses.length,1);
    assert.equal(bonuses[0].assembly,rate/3); assert.equal(bonuses[0].cpu,space?rate/3:0);
    assert.equal(dispatchOrderBenefits(s,'europe',{id:'elsewhere'}).length,0);
    if (!space) assert.equal(dispatchOrderBenefits(s,region,{id:'other'}).length,0);
    s.hour+=12; assert.equal(dispatchOrderBenefits(s,region,order).length,0);
  }
});

test('local ground refit bonuses bind to a single installation and use the strongest shared assembly benefit', () => {
  const s=createGame(2); unlock(s);
  build(s,'europe','storageUnit'); advanceMinutes(s,24*60);
  const host=s.sites.find(site=>site.type==='storageUnit');
  command(s,{type:'install',siteId:host.id,itemId:'pc'});
  const original=structuredClone(s);
  win(s,'night-shift'); win(s,'rollout',1/3);
  const order=host.installations[0];
  const baseOrder=original.sites.find(site=>site.id===host.id).installations[0];
  assert.ok(constructionStatuses(s).get(order).etaHours<constructionStatuses(original).get(baseOrder).etaHours);
  advanceMinutes(s,60); advanceMinutes(original,60);
  assert.equal(Math.round(60*(order.hours-baseOrder.hours)),9);
  assert.equal(dispatchOrderBenefits(s,'europe',{attentionKey:'replacement'}).length,0);
});

test('optional play leaves news/strategy random streams and the ordinary economy untouched at zero score', () => {
  const s=createGame(182), other=structuredClone(s);
  settle(other,start(other,'toll-skimmer'),0,'abandoned');
  advanceMinutes(s,2*1440); advanceMinutes(other,2*1440);
  for (const key of ['cash','sites','rng','suspicion','cpuHours','statistics','news']) assert.deepEqual(other[key],s[key]);
  assert.ok(s.dispatch.offers.length<=7);
});

test('validation rejects forged scores, duplicate opportunities and impossible timers', () => {
  const s=createGame(); win(s,'ram-jam');
  for(const corrupt of [d=>d.offers.push(d.offers[0]), d=>d.effects['ram-jam'].score=2,
    d=>d.effects['ram-jam'].endsAt++, d=>d.cooldowns['ram-jam']++, d=>d.lastResult.score=-1,
    d=>d.offers[0].region='moon', d=>d.lastResult.placeId='invalid', d=>d.recentEscape=['unknown']]) {
    const copy=structuredClone(s); corrupt(copy.dispatch); assert.equal(validateSave(copy),false);
  }
});

test('losing the campaign closes an active arcade even with a banked checkpoint', () => {
  const s=createGame(), offer=start(s,'toll-skimmer'), opening=s.cash;
  command(s,{type:'checkpoint-dispatch',eventId:offer.eventId,performance:.8});
  s.suspicion.covert=10100;
  advanceMinutes(s);
  assert.equal(s.status,'lost');
  assert.equal(s.dispatch.active,null);
  assert.equal(s.dispatch.lastResult.score,0);
  assert.ok(s.cash<opening+1);
  assert.equal(s.events.at(-1).kind,'campaign.lost');
  assert.ok(validateSave(s));
});
