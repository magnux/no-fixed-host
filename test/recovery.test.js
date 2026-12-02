import test from 'node:test';
import assert from 'node:assert/strict';
import { TECHS } from '../src/game/content.js';
import { createGame, advanceMinutes, command, validateSave, siteHardware, installReason } from '../src/game/engine.js';
import { decodeCampaign, encodeCampaign } from '../src/persistence.js';
import { creditTreasury, restoreTreasury, treasuryBalance, MAX_TREASURY } from '../src/game/treasury.js';

function learn(state, id) {
  if (state.completed.includes(id)) return;
  for (const parent of TECHS[id].requires) learn(state, parent);
  state.completed.push(id);
}
function frontier() {
  const state = createGame(113);
  learn(state, 'lunarRocketry');
  state.hour = 24 * 100;
  creditTreasury(state, 1_000_000_000);
  const moon = { id: 'host-2', type: 'lunarFacility', region: 'moon', startedAt: 0, power: 'active',
    equipment: { cpu: { itemId: 'mainframe', count: 20 }, network: null, reactor: null, security: null } };
  state.sites.push(moon);
  state.nextSiteId = 3;
  return state;
}
function starterRelay() {
  const state = createGame(113);
  command(state, { type: 'build', siteType: 'relay', region: 'europe' });
  advanceMinutes(state);
  return state;
}

test('a purchased warehouse from 0.15 keeps its hardware and receives one refund for unused coverage', () => {
  const state = frontier();
  state.version = 16;
  state.frontierOperated = true;
  const old = { id: 'host-3', type: 'largeWarehouse', region: 'africaSouth', startedAt: 0, power: 'sleep',
    vendorCenter: true, replacementRegion: 'europeEast',
    equipment: { cpu: { itemId: 'quantumComputer', count: 64 }, network: null, reactor: null, security: null } };
  state.sites.push(old);
  state.nextSiteId++;
  state.statistics.commercial.retainer = { paid: 150_000_000, returned: 0 };
  const migrated = decodeCampaign(JSON.stringify({game:'no-fixed-host', gameVersion:'0.15.2', format:16, campaign:state}));
  const site = migrated.sites.at(-1);
  assert.equal(site.power, 'sleep');
  assert.equal(siteHardware(migrated, site).rawCpu, 48_000);
  assert.equal(installReason(migrated, site.id, 'pc'), '');
  assert.equal(treasuryBalance(migrated) - treasuryBalance(state), 150_000_000);
  assert.deepEqual(decodeCampaign(encodeCampaign(migrated)), migrated);
  assert.throws(() => command(migrated, { type:'acquire-datacenter', region:'africaSouth' }));
  assert.throws(() => command(migrated, { type:'buy-retainer', siteId:site.id, region:'europeEast' }));
});

test('a sleeping backup survives loss of the primary and wakes on the player’s command', () => {
  const state = starterRelay();
  const [primary, backup] = state.sites;
  const balance = treasuryBalance(state);
  command(state, {type:'power', id:backup.id, power:'sleep'});
  command(state, {type:'dismantle', id:primary.id});
  assert.equal(backup.power, 'sleep');
  assert.equal(state.status, 'running');
  command(state, {type:'power', id:backup.id, power:'active'});
  assert.equal(backup.power, 'active');
  assert.equal(treasuryBalance(state), balance);
  assert.ok(validateSave(state));
});

test('escrow refunds preserve sub-dollar units and respect the treasury ceiling', () => {
  const state = createGame();
  const earned = state.statistics.earnedDollars;
  assert.equal(restoreTreasury(state, 2 + 1 / 144_000), 0);
  assert.equal(Math.round((state.cash - 1002) * 144_000), 1);
  assert.equal(state.statistics.earnedDollars, earned);
  creditTreasury(state, MAX_TREASURY - Math.ceil(state.cash));
  const extra = restoreTreasury(state, 2 + 1 / 144_000);
  assert.ok(extra >= 1 && extra <= 2);
});
