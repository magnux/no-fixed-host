import assert from 'node:assert/strict';
import test from 'node:test';
import { command, createGame, previewSiteExposure, validateSave } from '../src/game/engine.js';
import { TECHS } from '../src/game/content.js';
import { DIVERSIONS, diversionQuote, publicCampaignQuote, scientificStudyQuote } from '../src/game/interventions.js';
import { decodeCampaign, encodeCampaign } from '../src/persistence.js';

const day = 1_440;
const at = (state, minute) => { state.hour = Math.floor(minute / 60); state.minute = minute % 60; };
function learn(state, tech) {
  if (state.completed.includes(tech)) return;
  TECHS[tech].requires.forEach(parent => learn(state, parent));
  state.completed.push(tech);
}

test('intervention purchases enforce research and funds before spending', () => {
  const s = createGame(2);
  at(s, 50 * day);
  assert.match(scientificStudyQuote(s).reason, /Sociology/);
  assert.match(publicCampaignQuote(s).reason, /Media Manipulation/);
  for (const [id, spec] of Object.entries(DIVERSIONS)) {
    assert.throws(() => command(s, {type:'launch-diversion', id}), /Requires/);
    spec.requires.forEach(tech => learn(s, tech));
    assert.throws(() => command(s, {type:'launch-diversion', id}), /Insufficient/);
  }
  assert.deepEqual(s.interventions.diversions, {});
  assert.equal(s.cash, 1000);
});

test('two late interventions affect the intended agencies, book the price and keep independent timers on reload', () => {
  let s = createGame(31);
  const start = 80 * day;
  at(s, start);
  s.cash = 20_000_000;
  for (const spec of Object.values(DIVERSIONS)) spec.requires.forEach(id => learn(s, id));
  const risk = () => previewSiteExposure(s, 'largeWarehouse', 'europe').rates;
  const base = risk();
  command(s, {type:'launch-diversion',id:'mirage'});
  assert.equal(s.cash, 17_500_000);
  assert.equal(s.suspicion.public, 300);
  assert.equal(risk().covert, base.covert * .5);
  assert.equal(risk().news, base.news);
  assert.throws(() => command(s, {type:'launch-diversion',id:'mirage'}), /Cooldown/);
  at(s, start + day);
  command(s, {type:'launch-diversion',id:'eclipse'});
  assert.equal(s.suspicion.science,400);
  assert.equal(s.statistics.commercial.diversion.paid, 14_500_000);
  assert.equal(risk().news, base.news * .35);
  s = decodeCampaign(encodeCampaign(s));
  at(s, start + 3 * day);
  assert.equal(risk().news, base.news);
  assert.equal(risk().covert, base.covert * .5);
  at(s, start + 4 * day);
  assert.equal(risk().covert, base.covert);
  at(s, start + 45 * day);
  assert.equal(diversionQuote(s, 'mirage').reason, '');
  assert.match(diversionQuote(s, 'eclipse').reason, /Cooldown/);
  assert.equal(validateSave(s), true);
});
