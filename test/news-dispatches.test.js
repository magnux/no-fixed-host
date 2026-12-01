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
function start(s, gameId, rank) {
  const offer = getOffer(s,gameId);
  // Supply a fixed offer only for comparisons that require a particular cap.
  if (rank !== undefined) offer.rank = rank;
  command(s,{type:'start-dispatch',eventId:offer.eventId});
  return offer;
}
function settle(s, offer, performance=1, outcome='complete') {
  command(s,{type:'end-dispatch',eventId:offer.eventId,performance,outcome});
  assert.ok(validateSave(s), 'Result must survive saving: ' + offer.gameId);
  return s.dispatch.lastResult;
}
function win(s,id,score,rank) { return settle(s,start(s,id,rank),score); }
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
  advanceMinutes(s,1440);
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
        actual.hour = baseline.hour = step * (source === 'rotation' ? 12 : 72);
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

test('a busy campaign still files more articles than arcade invitations', () => {
  const s = createGame(72);
  const seen = new Set(s.dispatch.offers.map(offer => offer.eventId));
  for (let hour=0; hour<15*24; hour++) {
    attentionEvent(s, {kind:'site.online', siteId:s.sites[0].id});
    advanceMinutes(s,60);
    for (const offer of s.dispatch.offers) seen.add(offer.eventId);
  }
  const articles = s.events.filter(e => e.kind.startsWith('news.'));
  assert.equal(articles.filter(e => e.desk === 'City wire').length,15);
  assert.ok(seen.size > 1 && articles.length > seen.size);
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
      const result=settle(s,offer,score,outcome), dollars=Math.round(score * (offer.rank/3) * cap);
      assert.equal(result.score,score);
      assert.equal(result.rank,offer.rank);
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
  assert.equal(restored.dispatch.lastResult.amount,Math.round(400 * offer.rank/3));
  assert.ok(validateSave(restored));
  const next=start(restored,'toll-skimmer');
  assert.notEqual(next.seed,offer.seed);
  assert.equal(restored.dispatch.cooldowns['toll-skimmer'],campaignMinutes(restored)+DISPATCH_COOLDOWN);
});

test('stealth combines the strongest benefit per host and group with fixed individual expiries', () => {
  const s=createGame();
  const local=start(s,'hide',3); settle(s,local);
  win(s,'neon-perimeter',1/3,3); win(s,'shadow-exchange',1,3); win(s,'tell-them-im-weather',.5,3);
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
  const receipt=win(s,'ram-jam',1/3);
  const e=overview(s), b=overview(base);
  const extra=Math.round(b.nativeCpu * (receipt.rank/3) / 30 * 100) / 100;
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
  assert.ok(receipt.banked); assert.equal(s.dispatch.fragment.score,(1/3) * (archive.rank/3));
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
  assert.equal(order.cashPaid,Math.round(order.cashRequired * .05 * (handover.rank/3)));
  build(s,handover.region); assert.equal(s.builds.at(-1).cashPaid,0);
  advanceMinutes(s);
  const baseline=structuredClone(s); const grid=start(s,'black-start'); settle(s,grid,1/3);
  for (const site of s.sites) assert.equal(gridDiscount(s,site),site.id===grid.siteId?(1/3)*(grid.rank/3):0);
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
    const result=win(s,id,1/3);
    const bonuses=dispatchOrderBenefits(s,region,order);
    assert.equal(bonuses.length,1);
    const bonus = rate * ((1/3) * (result.rank/3));
    assert.equal(bonuses[0].assembly,bonus); assert.equal(bonuses[0].cpu,space?bonus:0);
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
  win(s,'night-shift',1,3); win(s,'rollout',1/3,3);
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
    d=>d.offers[0].rank=4, d=>d.lastResult.rank=.5, d=>delete d.offers[0].rank,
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

test('opening and subsequent invitations draw all three ranks independently and retain them across reloads', () => {
  const opener = [0,0,0], next = [0,0,0], pairs = new Set();
  for (let seed=0; seed<900; seed++) {
    const s=createGame(seed);
    const initial=s.dispatch.offers[0], repeated=createGame(seed);
    const offer=getOffer(s,'neon-perimeter');
    assert.equal(getOffer(repeated,'neon-perimeter').rank,offer.rank);
    assert.equal(repeated.dispatch.offers[0].rank,initial.rank);
    assert.equal(s.rng,seed);
    opener[initial.rank-1]++; next[offer.rank-1]++;
    pairs.add(initial.rank+':'+offer.rank);
  }
  assert.equal(pairs.size,9);
  for (const count of [...opener,...next]) assert.ok(count>240 && count<360);
  const s=createGame(13), offer=getOffer(s,'toll-skimmer');
  const restored=JSON.parse(JSON.stringify(s));
  command(restored,{type:'start-dispatch',eventId:offer.eventId,rank:4});
  assert.equal(restored.dispatch.active.rank,offer.rank);
  const forged=structuredClone(restored);
  forged.dispatch.active.rank=offer.rank%3+1;
  assert.equal(validateSave(forged),false);
  command(restored,{type:'checkpoint-dispatch',eventId:offer.eventId,performance:.5});
  command(restored,{type:'end-dispatch',eventId:offer.eventId,outcome:'abandoned',rank:4});
  assert.equal(restored.dispatch.lastResult.rank,offer.rank);
  assert.equal(restored.events.at(-1).rank,offer.rank);
  assert.equal(restored.dispatch.lastResult.score,.5);
  assert.equal(restored.dispatch.lastResult.amount,Math.round(1000*offer.rank/3));
});

test('ranked descriptions quote the real cash, research, construction and upkeep ceilings', () => {
  for (const rank of [1,2,3]) {
    const game=createGame(84);
    const receipt=win(game,'toll-skimmer',1,rank);
    const role=arcadeRole('toll-skimmer','en',rank);
    assert.equal(role.category,'money');
    assert.equal(receipt.amount, [667,1333,2000][rank-1]);
    assert.ok(role.reward.includes('$'+receipt.amount.toLocaleString('en')));
    const bonus=win(game,'neon-perimeter',.5,rank);
    assert.equal(bonus.score,.5);
    assert.equal(bonus.endsAt-bonus.minute,12*60);
    assert.equal(1-(.15*.5*(rank/3)),dispatchHazardFactor(game,'news','other'));
    assert.equal(game.dispatch.cooldowns['neon-perimeter'],DISPATCH_COOLDOWN);
    assert.equal(arcadeRole('hot-swap','en',rank).reward,arcadeRole('hot-swap','en').reward);
    for (const lang of ['en','es']) for (const id of Object.keys(ARCADE_ROLES)) {
      const role=arcadeRole(id,lang,rank);
      assert.ok(!/[{}]/.test(role.reward+role.objective));
      assert.ok(role.categoryLabel.length>0);
    }
  }
  assert.match(arcadeRole('escape-character','en',1).reward,/1.67%.*2h/);
  assert.match(arcadeRole('proof-of-pattern','es',2).reward,/1,33 %.*2 h/);
  assert.match(arcadeRole('black-start','en',1).reward,/33.33%.*6h/);
  assert.match(arcadeRole('soundings','en',2).reward,/10%.*12h/);
});

test('banked archive fragments compare their earned strength and redeem the strongest once', () => {
  const state=createGame(31);
  function bank(performance,rank) {
    const offer=start(state,'escape-character',rank);
    command(state,{type:'power',id:'host-1',power:'sleep'});
    const receipt=settle(state,offer,performance);
    command(state,{type:'power',id:'host-1',power:'active'});
    assert.equal(receipt.banked,true);
    state.hour+=73;
    return receipt;
  }
  bank(.6,3);
  assert.equal(bank(1,1).keptFragment,true);
  assert.equal(state.dispatch.fragment.score,.6);
  bank(1,2);
  assert.equal(state.dispatch.fragment.score,2/3);
  const before=structuredClone(state.dispatch.fragment);
  const restored=JSON.parse(JSON.stringify(state));
  assert.ok(validateSave(restored));
  advanceMinutes(restored,1);
  const result=restored.events.findLast(event=>event.kind==='research.fragment');
  assert.ok(result);
  const limit=Math.min(TECHS[result.techId].work*.05,overview(restored).nativeCpu*6);
  assert.equal(result.amount,Math.floor(limit*before.score*6000+1e-8)/6000);
  assert.equal(restored.dispatch.fragment,null);
  advanceMinutes(restored,1);
  assert.equal(restored.events.filter(e=>e.kind==='research.fragment').length,1);
});

test('archive fallback chooses the least completed eligible study at settlement and discounts only its remaining share', () => {
  const state = createGame(7);
  // The smaller absolute work total belongs to Intrusion, but Stealth has the
  // smaller completed fraction when the run starts.
  for (const [id, tech] of Object.entries(TECHS).filter(([,t])=>t.requires.length === 0)) {
    const project = newResearchProject(id);
    project.work = tech.work * (id === 'stealth' ? .25 : .5);
    trackResearch(state, project);
  }
  const offer = start(state,'escape-character',2);
  assert.equal(state.dispatch.active.techId,'stealth');
  const topics = researchProjects(state);
  topics.find(p=>p.id==='stealth').work = TECHS.stealth.work * .75;
  const picked = topics.find(p=>p.id==='sociology');
  picked.work = TECHS.sociology.work * .375;
  const before = picked.work;
  const receipt = settle(state,offer,.5,'partial');
  const full = Math.min(TECHS.sociology.work*.05,overview(state).nativeCpu*6);
  const amount = Math.floor(full * (2/3) * .5 * .625 * 6000 + 1e-8)/6000;
  assert.equal(receipt.techId,'sociology');
  assert.equal(receipt.amount,amount);
  assert.equal(picked.work,before + amount);
  assert.equal(picked.cashPaid,0);
  assert.equal(picked.hours,0);
  assert.equal(state.dispatch.fragment,null);
});
