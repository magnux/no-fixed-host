// A round can close its dialog and restore campaign focus in the middle of a
// key event. Catch native button activation as well as application shortcuts.
const down = new Set();
const waitingForRelease = new Set();
let installed = false;
let blockedUntil = 0;
let currentKeyEvent;

function consume(event) {
  // Leave browser/system shortcuts available outside the game.
  if (!event.ctrlKey && !event.metaKey) event.preventDefault();
  event.stopImmediatePropagation();
}

export function beginArcadeKeyboard() {
  // A deliberate replay can use fresh presses immediately. Keys carried from
  // the previous attempt still need a physical release.
  blockedUntil = 0;
  if (installed) return;
  installed = true;
  window.addEventListener('keydown', event => {
    const key = event.code || event.key;
    down.add(key);
    currentKeyEvent = event;
    queueMicrotask(() => { if (currentKeyEvent === event) currentKeyEvent = undefined; });
    if (performance.now() < blockedUntil) waitingForRelease.add(key);
    if (waitingForRelease.has(key)) consume(event);
  }, true);
  window.addEventListener('keyup', event => {
    const key = event.code || event.key;
    down.delete(key);
    if (waitingForRelease.delete(key) || performance.now() < blockedUntil) consume(event);
  }, true);
  window.addEventListener('blur', () => {
    down.clear();
    waitingForRelease.clear();
  });
}

export function holdKeysAfterRound() {
  blockedUntil = performance.now() + 3000;
  for (const key of down) waitingForRelease.add(key);
  if (currentKeyEvent?.eventPhase) consume(currentKeyEvent);
}
