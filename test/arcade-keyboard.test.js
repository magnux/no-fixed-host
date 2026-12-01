import test from 'node:test';
import assert from 'node:assert/strict';
import { minigames } from '../src/arcade/catalog.js';
import { keyboardForGame, gameControls } from '../src/arcade/keyboard.js';

function memoryStore() {
  const store = new Map();
  return {getItem:key => store.get(key), setItem:(key,value) => store.set(key,value), removeItem:key => store.delete(key)};
}
test('every playable keyboard slot maps a unique physical key and emits its canonical command', () => {
  assert.deepEqual(Object.keys(gameControls).sort(), minigames.map(game => game.id).sort());
  for (const {id} of minigames) {
    const keyboard = keyboardForGame(id,memoryStore());
    const codes = keyboard.rows.flatMap(([, ...slots]) => slots);
    assert.equal(new Set(codes).size,codes.length,id);
    for (const code of codes) assert.equal(keyboard.translate({code:keyboard.physical(code)}).code,code);
    assert.equal(keyboard.translate({code:'F5'}),null);
  }
});

test('browser preferences replace individual slots, preserve alternatives, reject conflicts and restore defaults per game', () => {
  const store = memoryStore();
  const configure = () => keyboardForGame('toll-skimmer',store);
  const map = configure();
  assert.deepEqual(map.bind('KeyD','KeyA'),{error:'conflict',action:'Left'});
  assert.deepEqual(map.bind('KeyD','Escape'),{error:'unsupported'});
  assert.deepEqual(map.bind('KeyD','KeyL'),{stored:true});
  assert.equal(configure().label('KeyD'),'L');
  assert.equal(configure().translate({code:'KeyD'}),null);
  const command = configure().translate({code:'KeyL'});
  assert.equal(command.code,'KeyD');
  assert.equal(command.key,'d');
  assert.equal(configure().translate({code:'ArrowRight'}).key,'ArrowRight');
  assert.equal(keyboardForGame('hide',store).translate({code:'KeyD'}).key,'d');
  map.reset();
  assert.equal(configure().label('KeyD'),'D');
});

test('corrupt and unavailable browser storage still provide a usable keyboard', () => {
  const store = memoryStore();
  store.setItem('no-fixed-host:keyboard:hide','broken');
  assert.equal(keyboardForGame('hide',store).label('KeyD'),'D');
  store.setItem('no-fixed-host:keyboard:hide','{"KeyD":"ArrowLeft"}');
  assert.equal(keyboardForGame('hide',store).label('KeyD'),'D');
  const unavailable = {...store,setItem() {throw new Error('full');}};
  const keyboard = keyboardForGame('black-start',unavailable);
  assert.deepEqual(keyboard.bind('Space','KeyP'),{stored:false});
  assert.equal(keyboardForGame('black-start',unavailable).label('Space'),'P');
  keyboardForGame('black-start',store).reset();
});

test('one-handed defaults retain previous custom actions on both sides of a changed key', () => {
  for (const [id, slot, physical] of [['rollout','KeyK','KeyE'],['shadow-exchange','KeyK','KeyD'],['night-shift','KeyC','KeyQ']]) {
    const storage = memoryStore(), key = 'no-fixed-host:keyboard:' + id;
    const layout = () => keyboardForGame(id, storage);
    assert.equal(layout().translate({code:physical}).code, slot);
    storage.setItem(key, JSON.stringify({Space:physical}));
    assert.equal(layout().physical('Space'), physical);
    assert.equal(layout().physical(slot), slot);
    assert.deepEqual(layout().bind(slot,'KeyL'), {stored:true});
    assert.equal(layout().translate({code:'KeyL'}).code, slot);
    layout().reset();
    assert.equal(layout().physical(slot), physical);
  }
});

test('Hot Swap jumps with W, keeps old jump and dash remaps, and can bind Space again', () => {
  const store = memoryStore();
  const keyboard = () => keyboardForGame('hot-swap', store);
  assert.equal(keyboard().label('Space'), 'W');
  assert.equal(keyboard().translate({code:'KeyW'}).code, 'Space');
  assert.equal(keyboard().translate({code:'Space'}), null);
  assert.deepEqual(keyboard().rows.find(([name]) => name === 'Dash'), ['Dash','KeyJ']);

  // An older layout may already use W for dash. Keep its jump on Space.
  store.setItem('no-fixed-host:keyboard:hot-swap', JSON.stringify({KeyJ:'KeyW'}));
  assert.equal(keyboard().translate({code:'KeyW'}).code, 'KeyJ');
  assert.equal(keyboard().physical('Space'), 'Space');
  assert.deepEqual(keyboard().bind('Space','KeyI'), {stored:true});
  assert.equal(keyboard().translate({code:'KeyI'}).code, 'Space');
  assert.equal(keyboard().label('KeyJ'), 'W');

  keyboard().reset();
  assert.deepEqual(keyboard().bind('Space','Space'), {stored:true});
  assert.equal(keyboard().physical('Space'), 'Space');
  keyboard().reset();
  assert.equal(keyboard().physical('Space'), 'KeyW');
});

test('Proof of Pattern adds WASD and retains older personalized actions using those keys', () => {
  const store = memoryStore();
  const layout = () => keyboardForGame('proof-of-pattern', store);
  assert.equal(layout().translate({code:'KeyW'}).key, 'w');
  store.setItem('no-fixed-host:keyboard:proof-of-pattern', JSON.stringify({ArrowDown:'KeyW'}));
  const keys = layout();
  assert.equal(keys.translate({code:'KeyW'}).code, 'ArrowDown');
  assert.ok(keys.physical('KeyW'), 'The new up slot also has its own available physical key');
  assert.equal(keys.translate({code:'KeyA'}).key, 'a');
});
