import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceMinutes, createGame } from '../src/game/engine.js';
import { liveNewsMarkers, NEWS_LIFETIME, recurringAssignment } from '../src/game/news-markers.js';
import { encodeCampaign, decodeCampaign } from '../src/persistence.js';

const find = (state, storyId) => liveNewsMarkers(state).find(row => row.event.storyId === storyId);

test('the local courier assignment opens at minute zero, fades on campaign time and stays in the journal after expiry', () => {
  const state = createGame(438);
  const opening = find(state, 'tollTokens');
  assert.equal(opening.gameId, 'toll-skimmer');
  assert.equal(opening.region, state.sites[0].region);
  assert.equal(opening.freshness, 1);
  advanceMinutes(state, NEWS_LIFETIME / 2);
  assert.equal(find(state, 'tollTokens').freshness, .5);
  assert.deepEqual(liveNewsMarkers(decodeCampaign(encodeCampaign(state))), liveNewsMarkers(state));
  advanceMinutes(state, NEWS_LIFETIME / 2);
  assert.equal(find(state, 'tollTokens'), undefined);
  assert.ok(state.events.find(event => event.id === opening.eventId));
});

test('field reports retain their location and global stories share a stable filing bureau with follow-ups, without drawing dice', () => {
  const state = createGame(438);
  state.events = ['observatory', 'follow-observatory', 'field-pacific', 'field-farReaches', 'edition-7'].map((storyId, i) =>
    ({ kind: i ? 'news.bulletin' : 'news.world', id: i + 2, hour: 1, minute: 5, storyId }));
  state.hour = 1; state.minute = 5;
  const snapshot = structuredClone(state);
  const [world, follow, pacific, remote, editorial] = liveNewsMarkers(state);
  assert.equal(world.gameId, 'shadow-exchange');
  assert.equal(follow.region, world.region);
  assert.equal(world.bureau, true);
  assert.equal(pacific.region, 'pacific');
  assert.equal(pacific.bureau, false);
  assert.equal(remote.region, 'farReaches');
  assert.equal(remote.gameId, null);
  assert.equal(editorial.gameId, null);
  assert.deepEqual(state, snapshot);
  state.completed.push('fusionRocketry');
  assert.equal(find(state, 'field-farReaches').gameId, 'clear-passage');
});

test('late editions recur across all seven games and give a current off-world construction route priority', () => {
  const state = createGame(514);
  const rotation = () => new Set(Array.from({length:7}, (_, i) => recurringAssignment(state,i).wireGame));
  assert.ok(!rotation().has('clear-passage') && !rotation().has('laser-constellation'));
  state.completed.push('fusionRocketry', 'leechSatellite');
  assert.equal(rotation().size, 7);
  state.builds.push({region:'farReaches'});
  assert.deepEqual(recurringAssignment(state,2), {wireGame:'clear-passage', region:'farReaches'});
  state.builds[0].region = 'moon';
  assert.deepEqual(recurringAssignment(state,5), {wireGame:'laser-constellation', region:'moon'});
});
