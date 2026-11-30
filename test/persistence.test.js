import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, command, createGame } from '../src/game/engine.js';
import { decodeCampaign, encodeCampaign, GAME_VERSION, UnsupportedCampaignError } from '../src/persistence.js';

test('a portable save resumes construction, research, the clock and the random sequence', () => {
  const live = createGame(12345);
  command(live, { type: 'build', siteType: 'relay', region: 'europe' });
  command(live, { type: 'research', id: 'stealth' });
  advance(live, 3);
  const restored = decodeCampaign(encodeCampaign(live));
  assert.deepEqual(restored, live);
  assert.notEqual(restored, live);
  for (let day = 0; day < 30; day++) {
    advance(live, 24);
    advance(restored, 24);
    assert.deepEqual(restored, live);
  }
});

test('the loader rejects malformed, foreign and incompatible saves', () => {
  const envelope = JSON.parse(encodeCampaign(createGame(42)));
  for (const text of ['{', 'null', '{}',
    JSON.stringify({ ...envelope, game: 'another-game' }),
    JSON.stringify({ ...envelope, format: 99 }),
    JSON.stringify({ ...envelope, campaign: { ...envelope.campaign, hour: -1 } }),
  ]) {
    assert.throws(() => decodeCampaign(text));
  }
});

test('unsupported releases and schemas are rejected before reading campaign data', () => {
  const envelope = JSON.parse(encodeCampaign(createGame(4)));
  for (const format of [1, 2, 3, 4, 5, 99]) {
    assert.throws(() => decodeCampaign(JSON.stringify({ ...envelope, format, campaign: null })), UnsupportedCampaignError);
  }
  assert.equal(envelope.gameVersion, GAME_VERSION);
  for (const gameVersion of [undefined, '0.5.0', '999.0.0']) {
    assert.throws(() => decodeCampaign(JSON.stringify({ ...envelope, gameVersion })), UnsupportedCampaignError);
  }
  assert.throws(() => decodeCampaign(JSON.stringify({ ...envelope, campaign: {} })), /damaged/);
});

test('format 12 converts real active research, a running boost, an arcade checkpoint and the standby deposit once', async () => {
  const {readFile} = await import('node:fs/promises');
  const text = await readFile(new URL('./fixtures/campaign-0.13.json', import.meta.url), 'utf8');
  const old = JSON.parse(text).campaign;
  const state = decodeCampaign(text);
  assert.equal(state.origin.id, 'barcelona');
  assert.equal(state.cash, old.cash + old.standby.reserve);
  assert.deepEqual(state.statistics.commercial.standby, {paid:42,returned:42});
  assert.equal(state.statistics.earnedDollars, old.statistics.earnedDollars);
  assert.equal(state.sites[1].power, 'sleep');
  assert.equal(state.sites[1].onlineAt, 1);
  assert.equal(state.standby, undefined);
  assert.deepEqual(state.interventions.diversions, {});
  for (const key of ['rng','regionSeed','dispatch','research','events','origin','hour','minute','researchPriorities']) {
    assert.deepEqual(state[key],old[key]);
  }
  assert.deepEqual(state.sites[0].boost, old.sites[0].boost);
  assert.deepEqual(decodeCampaign(encodeCampaign(state)),state);
});

test('partly used standby escrows refund only the remaining deposit and reject impossible amounts', async () => {
  const {readFile} = await import('node:fs/promises');
  const envelope = JSON.parse(await readFile(new URL('./fixtures/campaign-0.13.json', import.meta.url), 'utf8'));
  const old=envelope.campaign;
  delete old.standby;
  const site=old.sites[1];
  site.power='active';
  site.upkeepEscrow=15.25;
  const migrated=decodeCampaign(JSON.stringify(envelope));
  assert.equal(migrated.cash,old.cash+15.25);
  assert.equal(migrated.sites[1].upkeepEscrow,undefined);
  assert.equal(migrated.statistics.commercial.standby.returned,15.25);
  assert.deepEqual(decodeCampaign(encodeCampaign(migrated)),migrated);
  site.upkeepEscrow=-1;
  assert.throws(()=>decodeCampaign(JSON.stringify(envelope)),/damaged/i);
  site.upkeepEscrow=500_000;
  assert.throws(()=>decodeCampaign(JSON.stringify(envelope)),/damaged/i);
});
