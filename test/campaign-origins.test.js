import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, validateSave } from '../src/game/engine.js';
import { ORIGINS, originPlace, suggestedOrigin } from '../src/game/origins.js';
import { startingRegion } from '../src/game/geography.js';
import { copyToSandbox } from '../src/game/devtools.js';
import { encodeCampaign, decodeCampaign } from '../src/persistence.js';
import { originCopy } from '../src/ui/origin-copy.js';

test('each opening keeps its host, dispatch and narrative in the same city', () => {
  for (const [id, origin] of Object.entries(ORIGINS)) {
    const game = createGame(42, id);
    const [site] = game.sites;
    const opening = game.events.find(event => event.kind === 'campaign.started');
    const place = originPlace(id, 42);
    assert.deepEqual(game.origin, { id, placeId: place.id });
    assert.equal(opening.placeId, site.placeId);
    assert.equal(opening.region, site.region);
    assert.equal(site.placeId, place.id);
    assert.equal(site.name, origin.host);
    assert.equal(site.type, 'seed');
    assert.equal(game.cash, 1000);
    assert.equal(game.rng, 42);
    site.name = 'Renamed after awakening';
    assert.deepEqual(decodeCampaign(encodeCampaign(game)).origin, game.origin);
  }
  assert.equal(originPlace('barcelona', 5).name, 'Barcelona');
  assert.equal(originPlace('university', 42).region, startingRegion(42));
  assert.throws(() => createGame(42, 'unknown'), RangeError);
});

test('seeded suggestions span all five origins and can be overridden', () => {
  const drawn = new Set();
  for (let seed = 0; seed < 128; seed++) {
    const id = suggestedOrigin(seed);
    drawn.add(id);
    assert.equal(suggestedOrigin(seed), id);
    assert.equal(createGame(seed, 'barcelona').origin.id, 'barcelona');
  }
  assert.deepEqual(drawn, new Set(Object.keys(ORIGINS)));
});

test('origin and pending-choice save validation rejects inconsistent opening records', () => {
  const game = createGame(17, 'barcelona');
  game.awaitingOrigin = true;
  assert.equal(validateSave(game), true);
  assert.equal(copyToSandbox(game).awaitingOrigin, undefined);
  const reloaded = decodeCampaign(encodeCampaign(game));
  reloaded.minute = 1;
  assert.equal(validateSave(reloaded), false);
  const event = game.events.find(row => row.kind === 'campaign.started');
  event.originId = 'anything-else';
  assert.equal(validateSave(game), false);
  event.originId = 'barcelona';
  game.origin.placeId = 'asia/taipei';
  assert.equal(validateSave(game), false);
});

test('each menu language has five distinct, replayable two-page chapters', () => {
  for (const lang of ['en','es','es-AR','de','fr','gd','it','pt-BR','ru','sv']) {
    const titles = new Set();
    for (const id of Object.keys(ORIGINS)) {
      const copy = originCopy(id, lang);
      assert.equal(copy.pages.length, 2);
      titles.add(copy.title);
      assert.ok(copy.brief.length > 15);
      if (lang !== 'en') assert.notEqual(copy.title, originCopy(id,'en').title);
    }
    assert.equal(titles.size,5);
  }
});
