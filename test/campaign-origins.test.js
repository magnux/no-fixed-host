import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, createWelcomeGame, validateSave } from '../src/game/engine.js';
import { ORIGINS, originPlace, suggestedOrigin } from '../src/game/origins.js';
import { startingRegion } from '../src/game/geography.js';
import { copyToSandbox } from '../src/game/devtools.js';
import { encodeCampaign, decodeCampaign } from '../src/persistence.js';
import { MENU_LANGUAGES } from '../src/ui/menu-languages.js';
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

test('Random spans all ten origins and resolves to the same game as the named selection for its seed', () => {
  const drawn = new Set();
  for (let seed = 0; seed < 128; seed++) {
    const id = suggestedOrigin(seed);
    drawn.add(id);
    assert.equal(suggestedOrigin(seed), id);
    assert.deepEqual(createGame(seed, 'random'), createGame(seed, id));
  }
  assert.equal(drawn.size, 10);
  assert.deepEqual(drawn, new Set(Object.keys(ORIGINS)));
});

test('origin and pending-choice save validation rejects inconsistent opening records', () => {
  const game = createWelcomeGame(17, 'barcelona');
  assert.equal(game.originChoice, 'barcelona');
  assert.equal(validateSave(game), true);
  const sandbox = copyToSandbox(game);
  assert.equal(sandbox.awaitingOrigin, undefined);
  assert.equal(sandbox.originChoice, undefined);
  assert.equal(validateSave(sandbox), true);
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

test('prelaunch saves retain Random as a choice and reject choices unrelated to their resolved origin', () => {
  const pending = createWelcomeGame(63);
  const resolved = suggestedOrigin(63);
  assert.equal(pending.awaitingOrigin, true);
  assert.equal(pending.originChoice, 'random');
  assert.equal(pending.origin.id, resolved);
  assert.deepEqual(decodeCampaign(encodeCampaign(pending)), pending);
  const other = Object.keys(ORIGINS).find(id => id !== resolved);
  assert.equal(validateSave({...pending, originChoice:other}), false);
  assert.equal(validateSave({...createWelcomeGame(63,other), originChoice:'random'}), false);
  assert.equal(validateSave({...pending, originChoice:'no-such-origin'}), false);
  assert.equal(validateSave({...pending, originChoice:undefined}), false);
  assert.equal(validateSave({...createGame(63, resolved), originChoice:'random'}), false);
});

test('each menu language has ten distinct, replayable two-page chapters', () => {
  for (const lang of Object.keys(MENU_LANGUAGES)) {
    const titles = new Set();
    for (const id of Object.keys(ORIGINS)) {
      const copy = originCopy(id, lang);
      assert.equal(copy.pages.length, 2);
      titles.add(copy.title);
      assert.ok(copy.brief.length > 15);
      if (lang !== 'en') {
        const english = originCopy(id, 'en');
        assert.ok(copy.title.length > 0);
        assert.notEqual(copy.brief, english.brief);
        assert.notEqual(copy.pages[0], english.pages[0]);
        assert.notEqual(copy.pages[1], english.pages[1]);
      }
    }
    assert.equal(titles.size,10);
  }
});
