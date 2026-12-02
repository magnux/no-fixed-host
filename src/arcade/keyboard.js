// Each action lists all of its playable slots. Internally games continue to
// receive their own command codes, including independent edges for held keys.
const left = ['Left','KeyA','ArrowLeft'], right = ['Right','KeyD','ArrowRight'];
const up = ['Up','KeyW','ArrowUp'], down = ['Down','KeyS','ArrowDown'];
const jump = ['Jump','Space','KeyW','ArrowUp'];
const numbered = (name, count, keypad = true) => Array.from({length:count}, (_,index) => {
  const n = index + 1;
  return keypad ? [name + ' ' + n, 'Digit' + n, 'Numpad' + n] : [name + ' ' + n, 'Digit' + n];
});
export const gameControls = {
  'first-jump': [['Pulse','Space'],['Previous relay','ArrowUp'],['Next relay','ArrowDown'],...numbered('Relay',3)],
  hide: [left,right,up,down,['Wait','KeyH','Period','NumpadDecimal'],['Relay','Digit1','Numpad1'],['Vault','Digit2','Numpad2']],
  soundings: [left,right,up,down,['Salvage','KeyE'],['Ping','KeyP'],['Beacon','KeyB']],
  'night-shift': [left,right,jump,['Open gauge','KeyC'],['Lock reading','KeyE']],
  'proof-of-pattern': [up,right,down,left,
    ['Turn left','KeyQ'],['Turn right','KeyE'],...numbered('Tile',9)],
  'orbital-insertion': [['Prograde','KeyW','Equal','NumpadAdd'],['Retrograde','KeyS','Minus','NumpadSubtract'],['Transfer / retry','KeyL'],
    ['Brake','KeyB'],['Left','ArrowLeft'],['Right','ArrowRight']],
  'clear-passage': [left,right,['Thrust','KeyW','ArrowUp'],['Fire','KeyF'],['Tug up','KeyQ'],['Tug down','KeyE'],['Formation','KeyR']],
  'hot-swap': [left,right,['Jump','Space'],['Dash','KeyJ'],['Fire','KeyK'],...numbered('Plant',4,false)],
  'escape-character': [left,right,['Jump','Space'],['Jump / climb','KeyW','ArrowUp'],['Descend','KeyS','ArrowDown'],['Change form','KeyC'],['Use fixture','KeyE']],
  'neon-perimeter': [['Pulse tower','KeyP'],['Delay tower','KeyD'],['Arc tower','KeyA'],['Adjust','KeyR'],
    ['Start wave','KeyG'],['Overdrive','KeyB'],...numbered('Socket',9)],
  'dead-drop-circuit': [left,right,['Accelerate','KeyW','ArrowUp'],['Brake','KeyS','ArrowDown'],['Handoff','KeyE']],
  'black-start': [['Left flipper','KeyA','ArrowLeft'],['Right flipper','KeyD','ArrowRight'],['Plunger','Space']],
  'tell-them-im-weather': [['Lane 1','KeyA'],['Lane 2','KeyS'],['Lane 3','KeyD'],['Lane 4','KeyF']],
  'ram-jam': [left,right,up,down,['Start','Enter','NumpadEnter'],['Sync','Space'],['Twitt','KeyC']],
  'shadow-exchange': [jump,['Slide','KeyS','ArrowDown'],['Fire','KeyK']],
  'toll-skimmer': [left,right,['Climb','KeyW','ArrowUp','Space']],
  'laser-constellation': [left,right,up,down,['Next satellite','KeyQ'],...numbered('Satellite',8)],
  rollout: [['Jump','Space','KeyW'],['Stunt','KeyK'],['Tuck / weave','KeyS','ArrowDown']],
};
const special = {
  ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Space:'Space',Enter:'Enter',
  Minus:'−',Equal:'=',Comma:',',Period:'.',Slash:'/',Semicolon:';',Quote:"'",BracketLeft:'[',BracketRight:']',
  NumpadEnter:'Num Enter',NumpadDecimal:'Num .',NumpadAdd:'Num +',NumpadSubtract:'Num −',
  Backslash:'\\',Backquote:'`',
};
const keyValues = {Space:' ', NumpadEnter:'Enter', NumpadDecimal:'.', NumpadAdd:'+', NumpadSubtract:'-', Minus:'-', Equal:'=', ...Object.fromEntries(
  ['Period','Comma','Slash','Semicolon','Quote','BracketLeft','BracketRight','Backslash','Backquote'].map(k => [k,special[k]])),
};
export const supportedKey = code => typeof code === 'string' &&
  (/^Key[A-Z]$|^Digit[0-9]$|^Numpad[0-9]$/.test(code) || Object.hasOwn(special,code));
export const keyName = code => special[code] ?? (code?.startsWith('Numpad') ? 'Num ' + code.slice(6) : code?.replace(/^Key|^Digit/,''));
function commandKey(code) {
  return keyValues[code] ?? (code.startsWith('Key') ? code.slice(3).toLowerCase() : code.replace(/^Digit|^Numpad/,''));
}

const fallback = new Map();
function browserStorage() {
  try { return globalThis.localStorage; } catch { return null; }
}

export function keyboardForGame(gameId, storage = browserStorage()) {
  const rows = gameControls[gameId] || [];
  const slots = rows.flatMap(([, ...codes]) => codes);
  const storageKey = 'no-fixed-host:keyboard:' + gameId;
  // Keep command IDs stable so older custom layouts follow their action.
  const defaults = { 'hot-swap': {Space:'KeyW'}, 'shadow-exchange': {KeyK:'KeyD'}, 'night-shift': {KeyC:'KeyQ'}, rollout: {KeyK:'KeyE'} };
  const defaultFor = slot => defaults[gameId]?.[slot] ?? slot;
  let physicalBySlot, slotByPhysical;

  function install(saved) {
    const customKeys = new Set(slots.map(slot => saved?.[slot]).filter(supportedKey));
    const pairs = slots.map(slot => {
      if (supportedKey(saved?.[slot])) return [slot, saved[slot]];
      const key = defaultFor(slot);
      return [slot, customKeys.has(key) ? slot : key];
    });
    // Older pattern layouts could bind WASD before they became additional slots.
    // Give each newly introduced alias a free key while preserving the player's bindings.
    if (gameId === 'proof-of-pattern') {
      const added = new Set(['KeyW','KeyA','KeyS','KeyD']);
      const existing = new Set(pairs.filter(([slot]) => !added.has(slot) || supportedKey(saved?.[slot])).map(([,key]) => key));
      for (const pair of pairs) {
        if (!added.has(pair[0]) || supportedKey(saved?.[pair[0]])) continue;
        if (existing.has(pair[1])) pair[1] = slots.find(key => !added.has(key) && !existing.has(key)) ?? pair[1];
        existing.add(pair[1]);
      }
    }
    // Ignore damaged or manually edited ambiguous preferences rather than
    // dispatching the same physical key to two commands.
    physicalBySlot = new Map(new Set(pairs.map(([,v])=>v)).size === slots.length ? pairs : slots.map(slot=>[slot,defaultFor(slot)]));
    slotByPhysical = new Map([...physicalBySlot].map(([a,b])=>[b,a]));
  }
  function load() {
    let raw;
    try { raw = fallback.get(storageKey) ?? storage?.getItem(storageKey); }
    catch { raw = fallback.get(storageKey); }
    try { install(raw ? JSON.parse(raw) : {}); } catch { install({}); }
  }
  function save() {
    const entries = [...physicalBySlot].filter(([slot,physical]) => defaultFor(slot) !== physical);
    const raw = JSON.stringify(Object.fromEntries(entries));
    fallback.set(storageKey,raw);
    try {
      if (!storage) return false;
      if (entries.length) storage.setItem(storageKey,raw);
      else storage.removeItem(storageKey);
      fallback.delete(storageKey);
      return true;
    } catch { return false; }
  }
  load();
  return {
    rows, load,
    physical: slot => physicalBySlot.get(slot),
    label: slot => keyName(physicalBySlot.get(slot) || slot),
    bind(slot, physical) {
      if (!slots.includes(slot) || !supportedKey(physical)) return {error:'unsupported'};
      // Another open tab can edit the same game while this keycap is listening.
      load();
      const existing = slotByPhysical.get(physical);
      if (existing && existing !== slot) return {error:'conflict', action:rows.find(([, ...keys])=>keys.includes(existing))[0]};
      const map = Object.fromEntries(physicalBySlot);
      map[slot] = physical;
      install(map);
      return {stored:save()};
    },
    reset() { install({}); return save(); },
    translate(event) {
      const slot = slotByPhysical.get(event.code);
      if (!slot) return null;
      return {
        code:slot, physicalCode:event.code, key:commandKey(slot), repeat:event.repeat, target:event.target,
        altKey:event.altKey, ctrlKey:event.ctrlKey, metaKey:event.metaKey, shiftKey:event.shiftKey,
        timeStamp:event.timeStamp, preventDefault:()=>event.preventDefault(),
      };
    },
  };
}
