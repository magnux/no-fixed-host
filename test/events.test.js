import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createNewsState, groupDanger, newsDiscoveryBonus, reportDiscovery,
  storyExpiryMinute, updateWorldNews, validLastDiscovery, validNewsState, WORLD_NEWS,
} from '../src/game/events.js';

import { advanceMinutes, campaignMinutes, createGame, hasGrace, previewSiteExposure, siteExposure } from '../src/game/engine.js';
import { correspondents } from '../src/game/correspondents.js';
import { placeById } from '../src/game/places.js';
import { articleHtml } from '../src/ui/news-copy.js';
import { localizedDispatch } from '../src/ui/dispatch-translations.js';
import { bountyFor } from '../src/game/news-bounties.js';
import { decodeCampaign, encodeCampaign } from '../src/persistence.js';

const DAY = 24 * 60;

test('a surviving network can interrupt long advances for a named host lost to upkeep', () => {
  const state = createGame(634785765); // next positive hazard roll succeeds
  state.regionSeed = 18;
  state.sites[0].power = 'sleep';
  state.sites.push({ id: 'host-2', type: 'relay', name: 'Iberia', region: 'europe', startedAt: 0, power: 'sleep' });
  state.nextSiteId = 3;
  state.cash = 0;
  advanceMinutes(state, DAY, {stopOnLoss:true});
  assert.equal(campaignMinutes(state), 28);
  assert.equal(state.status, 'running');
  assert.equal(state.events.at(-1).siteName, 'Iberia');
  assert.match(state.events.at(-1).text, /Iberia in Southern Europe failed/);
  advanceMinutes(state, 10, {stopOnLoss:true});
  assert.equal(campaignMinutes(state), 38, 'resuming does not reopen the previous loss');
});

test('finishing Apotheosis grants permanent protection to existing hosts and design previews', () => {
  const state = createGame();
  state.hour = 100 * 24;
  state.completed.push('apotheosis');
  state.status = 'won';
  assert.ok(hasGrace(state));
  assert.equal(siteExposure(state, state.sites[0]).perDay, 0);
  assert.equal(previewSiteExposure(state, 'relay', 'europe').perDay, 0);
});
function campaign(seed = 21) {
  return { news: createNewsState(seed), events: [], rng: seed, nextEventId: 1, nextSiteId: 3, hour: 0, minute: 0 };
}
function log(state, kind, text, detail) {
  const entry = { id: state.nextEventId++, kind, text, hour: state.hour, minute: state.minute, ...detail };
  state.events.push(entry);
  return entry;
}
function runNews(state, from, until, grace = false) {
  for (let minute = from; minute <= until; minute++) {
    state.hour = Math.floor(minute / 60);
    state.minute = minute % 60;
    updateWorldNews(state, minute, grace, log);
  }
}

test('quiet-period bulletins appear early without changing risk or consuming either random stream', () => {
  const state = campaign();
  const startingRng = state.news.rng;
  runNews(state, 60, 23 * DAY - 60, true);
  const originals = state.events.filter(e => !Object.hasOwn(correspondents, e.storyId) && e.desk !== 'City wire');
  const city = state.events.filter(e => e.desk === 'City wire');
  assert.deepEqual(city.map(e => e.hour * 60 + e.minute), Array.from({length:23}, (_, day) => day * DAY + 1000));
  assert.equal(new Set(city.slice(0,12).map(e => e.beat)).size, 12);
  const features = state.events.filter(e => Object.hasOwn(correspondents, e.storyId));
  assert.deepEqual(originals.map(e => e.hour * 60 + e.minute), [360, 2880, ...[5, 9, 13, 17, 21].map(d => d * DAY + 460)]);
  assert.deepEqual(features.map(e => e.hour * 60 + e.minute), [4, 8, 12, 16, 20].map(d => d * DAY + 40));
  assert.ok(state.events.every(e => e.kind === 'news.bulletin' && e.desk));
  assert.equal(new Set([...originals, ...features].map(e => e.headline)).size, originals.length + features.length);
  assert.equal(state.news.rng, startingRng);
  assert.equal(state.rng, 21);
  assert.deepEqual(state.news.stories, {});
});

test('eight reference dispatches change a specific group; six appear once and both press cycles expire and can recur', () => {
  assert.equal(Object.keys(WORLD_NEWS).length, 8);
  assert.deepEqual(Object.values(WORLD_NEWS).map(s => s.days || 0).sort((a, b) => a-b), [0,0,0,0,0,0,21,21]);
  const state = campaign(815);
  runNews(state, 23 * DAY, 4500 * DAY);
  const world = state.events.filter(e => e.kind === 'news.world');
  for (const [id, story] of Object.entries(WORLD_NEWS)) {
    const reports = world.filter(e => e.storyId === id);
    assert.ok(reports.every(e => e.modifier === story.modifier && e.group === story.group && e.headline && e.text));
    if (!story.days) assert.equal(reports.length, 1, id);
    else {
      assert.ok(reports.length > 1, id);
      const expiry = state.events.filter(e => e.kind === 'news.expired' && e.storyId === id);
      for (const [i, ended] of expiry.entries()) {
        const started = reports[i].hour * 60 + reports[i].minute;
        assert.equal(ended.hour * 60 + ended.minute, storyExpiryMinute(id, started));
        const duration = ended.hour * 60 + ended.minute - started;
        assert.ok(duration > 21 * DAY && duration <= 22 * DAY);
      }
    }
  }
  assert.equal(state.rng, 815, 'world news must never draw from the site discovery stream');
  const bonuses = campaign();
  bonuses.news.stories = { observatory: 0, emergency: 0, investigation: 0 };
  assert.equal(newsDiscoveryBonus(bonuses, 'covert'), 1000);
  assert.equal(newsDiscoveryBonus(bonuses, 'public'), -1000);
  assert.equal(newsDiscoveryBonus(bonuses, 'science'), 0);
  bonuses.news.stories.frontPage = 60;
  assert.equal(newsDiscoveryBonus(bonuses, 'news'), 0);
});

test('saved news timing, uniqueness and modifiers survive resuming the timeline', () => {
  const a = campaign(938), b = campaign(938);
  runNews(a, DAY, 420 * DAY);
  runNews(b, DAY, 200 * DAY);
  const restored = JSON.parse(JSON.stringify(b));
  runNews(restored, 200 * DAY + 1, 420 * DAY);
  assert.deepEqual(a, restored);
  assert.ok(validNewsState(restored.news, 420 * DAY));
  assert.equal(validNewsState({ rng: 1, stories: { counterfeit: 0 } }, 10), false);
  assert.equal(validNewsState({ rng: -1, stories: {} }, 10), false);
  assert.equal(validNewsState({ rng: 1, stories: { fiction: 11 } }, 10), false);
});

test('a confirmed incident records its investigator, site, region and exact suspicion change', () => {
  const state = campaign();
  for (const group of ['news', 'science', 'covert', 'public']) {
    reportDiscovery(state, { id: 'host-2', region: 'europe', type: 'relay', power: 'active' }, group, 1000, log);
    assert.ok(validLastDiscovery(state.lastDiscovery, state));
    assert.equal(state.lastDiscovery, state.events.at(-1));
    assert.equal(state.lastDiscovery.group, group);
    assert.match(state.lastDiscovery.text, /host-2.*Europe.*installations.*10 percentage points/);
  }
  assert.equal(new Set(state.events.map(e => e.headline)).size, 4);
  reportDiscovery(state, { id: 'host-2', region: 'europe', type: 'relay' }, 'news', 1000, log);
  assert.match(state.lastDiscovery.text, /Construction has been shut down/);
  assert.equal(validLastDiscovery({ ...state.lastDiscovery, group: 'invented' }, state), false);
});

test('investigator danger uses forecast growth and proximity to the suspicion threshold', () => {
  assert.equal(groupDanger(9000, 0, 1000, 200).level, 0);
  assert.equal(groupDanger(0, 0.02, 1000, 150).level, 1);
  assert.equal(groupDanger(0, 0.08, 1000, 150).level, 2);
  assert.equal(groupDanger(0, 0.15, 1000, 150).level, 3);
  assert.equal(groupDanger(9990, 0.152, 1000, 150).level, 3);
});

test('a naturally drawn agency story changes only intelligence discovery in the playable simulation', () => {
  const state = createGame(502619);
  advanceMinutes(state, 23 * DAY - 1);
  assert.equal(state.events.some(e => e.kind === 'news.world'), false);
  advanceMinutes(state, 1);
  const event = state.events.find(e => e.kind === 'news.world');
  assert.equal(event.storyId, 'observatory');
  const resumed = decodeCampaign(encodeCampaign(state));
  const before = structuredClone(resumed);
  delete before.news.stories.observatory;
  const base = siteExposure(before, before.sites[0]).rates;
  const { rates } = siteExposure(resumed, resumed.sites[0]);
  assert.deepEqual(rates, { ...base, covert: Math.floor(base.covert * 10_000 * 1.1) / 10_000 });
  assert.ok(rates.covert > base.covert);
});

test('temporary coverage lasts through its anniversary, expires after the midnight roll and becomes eligible next minute', () => {
  const s = campaign();
  const after = 22 * DAY - 260;
  s.news.stories = Object.fromEntries(Object.keys(WORLD_NEWS).map(id => [id, 0]));
  runNews(s, 21 * DAY, after - 1);
  assert.ok(Object.hasOwn(s.news.stories, 'frontPage'));
  const initialRng = s.news.rng;
  runNews(s, after, after);
  assert.equal(s.news.rng, initialRng, 'the midnight event roll still sees both press cycles active');
  assert.equal(s.events.filter(e => e.kind === 'news.expired').length, 2);
  assert.equal(Object.keys(s.news.stories).length, 6);
  runNews(s, after + 1, after + 1);
  assert.notEqual(s.news.rng, initialRng);
});

test('field reports await a regional host and publish once across rebuilding and reloading', () => {
  const s = campaign();
  s.sites = [];
  runNews(s, 1, 18 * 60, true);
  assert.ok(!s.news.regional);
  s.sites.push({ region: 'atlantic' }, { region: 'moon' });
  runNews(s, 18 * 60 + 1, 3 * DAY, true);
  const resumed = structuredClone(s);
  runNews(resumed, 3 * DAY + 1, 6 * DAY, true);
  assert.deepEqual(resumed.events.filter(e => e.storyId?.startsWith('field-')).map(e => e.storyId), ['field-atlantic', 'field-moon']);
  assert.ok(validNewsState(resumed.news, 6 * DAY));
  assert.equal(validNewsState({ ...resumed.news, regional: ['bogus'] }, 6 * DAY), false);
  assert.equal(validNewsState({ ...resumed.news, regional: ['moon', 'moon'] }, 6 * DAY), false);
});

test('the late network brief uses this campaign’s recent operations and stays out of random story modifiers', () => {
  const s = campaign();
  s.hour = 68 * 24;
  s.sites = [{ region: 'europe' }, { region: 'europe' }];
  log(s, 'research.completed', 'Sociology complete.');
  runNews(s, 69 * DAY, 69 * DAY + DAY / 2, true);
  const brief = s.events.at(-1);
  assert.equal(brief.kind, 'news.digest');
  assert.match(brief.text, /Sociology complete.*2 hosts in 1 region/);
  assert.deepEqual(s.news.stories, {});
});

test('each active world story gets one later editorial follow-up without reapplying its effect', () => {
  const s = campaign(31);
  const rng = s.news.rng;
  s.news.stories = Object.fromEntries(Object.keys(WORLD_NEWS).map(id => [id, 0]));
  runNews(s, 1, 10 * DAY, true);
  assert.deepEqual(s.events.filter(e => e.storyId?.startsWith('follow-')).map(e => e.storyId),
    Object.keys(WORLD_NEWS).map(id => 'follow-' + id));
  assert.deepEqual(Object.keys(s.news.stories), Object.keys(WORLD_NEWS));
  assert.equal(s.news.rng, rng);
  const resume = structuredClone(s);
  runNews(resume, 10 * DAY + 1, 13 * DAY, true);
  assert.equal(resume.news.followups.length, 8);
  assert.ok(validNewsState(resume.news, 13 * DAY));
  assert.equal(validNewsState({ ...resume.news, followups: ['fake'] }, 13 * DAY), false);
});

test('the three new ocean correspondents report once and consume no investigative draw', () => {
  const state = campaign(71);
  const rng = state.news.rng;
  state.sites = [{region:'marianaTrench'}, {region:'pacific'}, {region:'indianOcean'}];
  runNews(state, 1, 6 * DAY, true);
  const fields = state.events.filter(e => e.storyId?.startsWith('field-'));
  assert.deepEqual(fields.map(e => e.storyId).sort(), ['field-indianOcean','field-marianaTrench','field-pacific']);
  assert.equal(new Set(fields.map(e => e.headline)).size, 3);
  const capsule = fields.find(e => e.storyId === 'field-marianaTrench');
  assert.match(capsule.text, /ceramic capsule/);
  assert.equal(state.news.rng, rng);
  assert.deepEqual(state.news.stories, {});
  assert.ok(validNewsState(state.news, 6 * DAY));
});

test('a correspondent keeps their city and their place in the rotation across reloads', () => {
  const state = createGame(47);
  advanceMinutes(state, 40);
  const first = state.events.find(event => Object.hasOwn(correspondents, event.storyId));
  assert.equal(first.minute, 40);
  assert.equal(first.bureau, false);
  assert.equal(first.placeId, correspondents[first.storyId].placeId);
  const replay = decodeCampaign(encodeCampaign(state));
  for (const game of [state, replay]) advanceMinutes(game, 4 * DAY);
  assert.deepEqual(state, replay);
  assert.equal(new Set(state.news.features).size, 2);
});

test('the features desk rotates by seed and visits each frontier after its first field report', () => {
  const readRotation = seed => {
    const state = campaign(seed);
    state.regionSeed = seed;
    runNews(state, 1, 52 * DAY, true);
    const cities = [...state.news.features];
    assert.equal(cities.length, 12);
    assert.ok(!state.events.some(event => event.storyId === 'wire-photon'));

    const regions = ['orbit', 'moon', 'farReaches', 'transdimensional', 'atlantic', 'pacific'];
    state.sites = regions.map(region => ({ region }));
    runNews(state, 52 * DAY + 1, 90 * DAY, true);
    assert.equal(state.news.features.length, 18);
    assert.equal(new Set(state.news.features).size, 18);
    for (const event of state.events.filter(event => Object.hasOwn(correspondents, event.storyId))) {
      const article = correspondents[event.storyId];
      assert.equal(placeById(event.placeId).region, event.region);
      assert.deepEqual([event.headline, event.text], [article.headline, article.text]);
      if (!cities.includes(event.storyId)) {
        const field = state.events.find(report => report.storyId === 'field-' + event.region);
        assert.ok(field && field.id < event.id);
      }
      assert.equal(localizedDispatch(event, 'es-ES').text, article.es.text);
      assert.ok(bountyFor(event));
      for (const language of ['en', 'es', 'fr']) {
        const {headline, text:body} = localizedDispatch(event, language);
        const markup = articleHtml(event, body, language, text => text, headline);
        assert.match(markup, /data-action="claim-bounty"/, event.storyId + ' ' + language);
      }
    }
    assert.ok(validNewsState(state.news, 90 * DAY));
    for (const features of [['unknown-story'], [cities[0], cities[0]], [[cities[0]]]]) {
      assert.equal(validNewsState({ ...state.news, features }, 90 * DAY), false);
    }
    return cities;
  };
  assert.notDeepEqual(readRotation(2), readRotation(4));
});
