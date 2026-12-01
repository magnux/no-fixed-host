import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceMinutes, command, createGame, log } from '../src/game/engine.js';
import { articleHtml } from '../src/ui/news-copy.js';
import { bountyFor } from '../src/game/news-bounties.js';
import { NEWS_LIFETIME, liveNewsMarkers } from '../src/game/news-markers.js';
import { TECHS } from '../src/game/content.js';
import { drawPlace, placeById, placesByRegion } from '../src/game/places.js';
import { WORK_UNITS } from '../src/game/work-order.js';
import { encodeCampaign, decodeCampaign } from '../src/persistence.js';

test('a host city survives custom naming, construction, save and reload; rerolls exhaust the deck before repeating', () => {
  const s = createGame(438), region = 'europe', serial = s.nextSiteId, seed = s.rng;
  const draws = placesByRegion[region].map((_, i) => drawPlace(s.regionSeed, region, serial, i).id);
  assert.equal(new Set(draws).size, draws.length);
  assert.equal(drawPlace(s.regionSeed, region, serial, draws.length).id, draws[0]);
  assert.throws(() => command(s,{type:'build', region, siteType:'relay', placeId:'coast/portland'}));
  command(s,{type:'build', region, siteType:'relay', name:'Blue', placeId:draws[2]});
  assert.equal(s.rng, seed);
  assert.equal(s.builds[0].name,'Blue');
  assert.equal(s.builds[0].placeId, draws[2]);
  s.cash = 1e6;
  advanceMinutes(s, 3 * 1440);
  assert.equal(decodeCampaign(encodeCampaign(s)).sites.find(row => row.name === 'Blue').placeId, draws[2]);
});

test('the city marker fades in three days, keeps the journal dateline and inherits a field host or filing bureau', () => {
  const s = createGame(438);
  const opening = liveNewsMarkers(s)[0];
  assert.equal(opening.placeId, s.sites[0].placeId);
  assert.equal(opening.freshness, 1);
  assert.equal(opening.gameId, undefined);
  assert.ok(Number.isFinite(opening.place.lat));
  s.hour = NEWS_LIFETIME / 120;
  assert.equal(liveNewsMarkers(s)[0].freshness, .5);
  s.hour *= 2;
  assert.equal(liveNewsMarkers(s).length, 0);
  assert.equal(s.events.find(e => e.id === opening.eventId).placeId, opening.placeId);
  const rng = s.rng;
  const first = log(s,'news.world','Global',{storyId:'observatory'});
  const follow = log(s,'news.bulletin','Followup',{storyId:'follow-observatory'});
  assert.ok(first.bureau && follow.bureau);
  assert.equal(follow.placeId,first.placeId);
  const field = log(s,'news.bulletin','Off-world',{storyId:'field-moon'});
  assert.equal(field.region,'moon');
  assert.equal(placeById(field.placeId).lon,undefined);
  assert.equal(s.rng,rng);
});

test('news finds pay once per story across reloads; tiny research is fixed-point and corrections clamp', () => {
  const s = createGame(51), before = s.cash;
  const clipping = s.events.at(-1);
  const act = { type:'claim-bounty', eventId:clipping.id };
  command(s,act);
  assert.ok(s.cash-before >= 50 && s.cash-before <= 200);
  const copy = decodeCampaign(encodeCampaign(s)), paid = copy.cash;
  assert.throws(() => command(copy,act), /unclaimed/);
  assert.equal(copy.cash,paid);
  const research = log(copy,'news.bulletin','Moth',{storyId:'skySurvey'});
  command(copy,{...act,eventId:research.id});
  const record = copy.events.at(-1), tech = TECHS[record.techId];
  assert.equal(record.amount, Math.floor(tech.work*WORK_UNITS/10000)/WORK_UNITS);
  assert.equal(copy.research.cashPaid, 0);
  copy.suspicion.news=7;
  const evidence = log(copy,'news.bulletin','Oven',{storyId:'follow-investigation'});
  command(copy,{...act,eventId:evidence.id});
  assert.equal(copy.suspicion.news,0);
  assert.equal(copy.events.at(-1).amount,7);
  assert.doesNotThrow(() => decodeCampaign(encodeCampaign(copy)));
});

test('every news category exposes a localized claim, including body-only and no-space keywords', () => {
  for (const kind of ['bulletin','digest','world','expired','campaign','study','diversion','expose','replication']) {
    const story = {kind:'news.' + kind, id:8};
    for (const [language,headline,text] of [['es','Transporte interrumpido','El transporte se reanudará mañana.'],
      ['en','Remote night shift','An engineer recovered the damaged archive.'], ['ja','衛星の軌道','衛星が軌道を変えます。']]) {
      const rendered = articleHtml(story, text, language, word => word, headline);
      assert.equal(rendered.match(/data-action="claim-bounty"/g)?.length, 1);
      assert.equal(rendered.replace(/<[^>]+>/g,''), text);
      if (language === 'es') assert.match(rendered, />transporte<\/button>/);
      assert.equal(articleHtml({...story,bountyClaimed:true}, text, language, word => word, headline), text);
    }
  }
  assert.equal(bountyFor({kind:'dispatch.result'}),undefined);
});

test('research and evidence clippings pay cash when their normal reward is unavailable', () => {
  const s = createGame(651);
  s.completed = Object.keys(TECHS);
  for (const storyId of ['skySurvey','follow-investigation']) {
    const e = log(s,'news.bulletin','A fresh clipping.',{storyId});
    command(s,{type:'claim-bounty', eventId:e.id});
    const receipt = s.events.at(-1);
    assert.equal(receipt.bountyType, 'cash');
    assert.ok(receipt.amount >= 50 && receipt.amount <= 200);
    assert.throws(() => command(s,{type:'claim-bounty', eventId:e.id}), /unclaimed/);
  }
});
