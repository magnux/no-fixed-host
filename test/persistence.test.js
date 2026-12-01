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

function legacyRoboticsOrder(order = {}, format = 13) {
  const campaign = createGame(12);
  campaign.version = format;
  campaign.hour = 18;
  campaign.completed = ['intrusion', 'personalIdentification', 'contracts', 'telepresence',
    'parallelComputation', 'microchipDesign', 'autonomousVehicles'];
  campaign.research = { id: 'robotics', workRequired: 980, cashRequired: 300, work: 245, cashPaid: 75, hours: 18, ...order };
  campaign.researchPriorities.robotics = -2;
  return { game: 'no-fixed-host', format, gameVersion: format === 12 ? '0.13.0' : '0.14.1', campaign };
}

test('older robotics orders retain their earned shares, fieldwork and actual rental terms', () => {
  const rental = { startedAt: 0, unitsPerMinute: 100, limitUnits: 144000, deliveredUnits: 60000, wage: 50, deposit: 75 };
  for (const format of [12, 13]) {
    const old = legacyRoboticsOrder({rental}, format);
    const original = old.campaign;
    // Keep an unrelated project first, as happens in games with multiple active topics.
    original.researchQueue.push(original.research);
    original.research = {id: 'stealth', workRequired: 12000, cashRequired: 800, work: 0, cashPaid: 0, hours: 0};
    const updated = decodeCampaign(JSON.stringify(old));
    assert.deepEqual(updated.researchQueue[0], {
      id: 'robotics', workRequired: 216000, cashRequired: 60000, work: 54000, cashPaid: 15000, hours: 18, rental,
    });
    for (const key of ['cash', 'cpuHours', 'statistics', 'hour', 'researchPriorities', 'research']) {
      assert.deepEqual(updated[key], original[key]);
    }
    assert.deepEqual(decodeCampaign(encodeCampaign(updated)), updated);
  }
});

test('robotics migration preserves fully licensed orders and unpaid work-only grants', () => {
  const licensed = decodeCampaign(JSON.stringify(legacyRoboticsOrder({work:980, cashPaid:300, hours:2, licensed:true})));
  assert.equal(licensed.research.work, 216000);
  assert.equal(licensed.research.cashPaid, 60000);
  assert.equal(licensed.research.hours, 2);
  assert.equal(licensed.research.licensed, true);
  const grant = decodeCampaign(JSON.stringify(legacyRoboticsOrder({work:49, cashPaid:0, hours:0})));
  assert.equal(grant.research.work, 10800);
  assert.equal(grant.research.cashPaid, 0);
  assert.equal(grant.research.hours, 0);
});

test('invalid old robotics orders cannot use the larger budget to pass validation', () => {
  for (const overrides of [
    {hours: 0.001}, {workRequired: 216000}, {cashRequired: 60000}, {work: 981}, {work: -1}, {cashPaid: 301},
    {work: 979, cashPaid: 300, licensed: true}, {work: 980, cashPaid: 299, licensed: true},
    {rental:{startedAt:0, unitsPerMinute:3000, limitUnits:3000000, deliveredUnits:0, wage:50, deposit:1563}},
    {work:1, rental:{startedAt:0, unitsPerMinute:100, limitUnits:144000, deliveredUnits:4000, wage:50, deposit:75}},
  ]) {
    assert.throws(() => decodeCampaign(JSON.stringify(legacyRoboticsOrder(overrides))), /damaged/);
  }
});
