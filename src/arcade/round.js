import { keyboardForGame } from './keyboard.js';
import { clearRoundFeedback, showRoundFeedback, resultDuration } from './feedback.js';
import { holdKeysAfterRound, beginArcadeKeyboard } from './keyboard-handoff.js';

// Mount a prototype in either the tester or a campaign dispatch. Each round owns
// its listeners and animation clock. Campaign simulation time is independent.
export function createArcadeRound({ gameId, keyboard = keyboardForGame(gameId), stage, controls, hud, status, language, seed = Math.floor(Math.random() * 0x100000000), variant, stageId, practice = false, onScore, audio = {}, finish, acceptsKeys, keyRoot, onError }) {
  beginArcadeKeyboard();
  clearRoundFeedback(stage);
  let resultTimer;
  let active = true;
  let paused = false;
  let frameId = 0;
  let previous = null;
  let elapsed = 0;
  const frames = [];
  const keys = [];
  const releases = [];
  const heldKeys = new Map();
  const buttonLabels = new Map();
  const onBindingsChange = [];
  function setActionLabel(button, label) {
    if (label.includes('{')) buttonLabels.set(button, label);
    else buttonLabels.delete(button);
    update(button, formatKeys(label));
  }
  let statusTemplate;
  const formatKeys = text => text.replace(/\{(\w+)\}/g, (match, slot) => keyboard.physical(slot) ? keyboard.label(slot) : match);
  function refreshBindings() {
    for (const [button, label] of buttonLabels) {
      if (controls.contains(button)) button.textContent = formatKeys(label);
      else buttonLabels.delete(button);
    }
    if (active && statusTemplate !== undefined) update(status, formatKeys(statusTemplate));
    if (active) for (const callback of onBindingsChange) callback();
  }
  const suspensions = [];
  const cleanups = [];
  let rng = seed >>> 0;
  let score = 0;
  let readScore;
  function random() {
    rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
    return rng / 0x100000000;
  }
  function setScore(value) {
    if (!Number.isFinite(value)) return score;
    const next = Math.max(0, Math.min(1, value));
    if (score !== next) {
      score = next;
      onScore?.(score);
    }
    return score;
  }
  function getScore() { return readScore ? setScore(readScore()) : score; }

  function schedule() {
    if (active && !paused && !document.hidden && frames.length && !frameId) frameId = requestAnimationFrame(tick);
  }
  function tick(time) {
    frameId = 0;
    if (!active || paused || document.hidden) return;
    const dt = previous === null ? 0 : Math.min((time - previous) / 1000, 0.05);
    previous = time;
    elapsed += dt;
    try {
      for (const callback of frames) {
        callback(dt, elapsed);
        if (!active || paused) return;
      }
      if (onScore) getScore();
    } catch (error) {
      dispose();
      onError(error);
      return;
    }
    schedule();
  }
  function clearInputs() {
    heldKeys.clear();
    for (const callback of suspensions) callback();
  }
  function visibilityChanged() {
    cancelAnimationFrame(frameId);
    frameId = 0;
    previous = null;
    if (document.hidden) clearInputs();
    schedule();
  }
  function setPaused(value) {
    if (!active || paused === value) return;
    paused = value;
    if (paused) clearInputs();
    else { keyboard.load(); refreshBindings(); }
    visibilityChanged();
  }
  function keydown(event) {
    if (!active || paused || event.defaultPrevented || event.isComposing || event.ctrlKey || event.altKey || event.metaKey ||
        event.key === 'Escape' || event.key === 'Tab' || event.target.closest?.('input,select,textarea,[contenteditable="true"]') ||
        !acceptsKeys(event)) return;
    const command = keyboard.translate(event);
    if (!command) return;
    if (command.code !== event.code && ['Space','Enter'].includes(event.code) && event.target.closest?.('button')) return;
    heldKeys.set(event.code, command);
    for (const callback of keys) {
      callback(command);
      if (active && onScore) getScore();
      if (!active || paused) return;
    }
  }
  function keyup(event) {
    const command = heldKeys.get(event.code);
    if (!command) return;
    heldKeys.delete(event.code);
    for (const callback of releases) callback({...command, target:event.target, timeStamp:event.timeStamp,
      preventDefault:() => event.preventDefault()});
  }
  keyRoot.addEventListener('keydown', keydown);
  window.addEventListener('keyup', keyup);
  window.addEventListener('blur', clearInputs);
  document.addEventListener('visibilitychange', visibilityChanged);

  function stopInputs(handingOff) {
    if (!active) return;
    if (handingOff) holdKeysAfterRound();
    active = false;
    cancelAnimationFrame(frameId);
    keyRoot.removeEventListener('keydown', keydown);
    window.removeEventListener('keyup', keyup);
    window.removeEventListener('blur', clearInputs);
    heldKeys.clear();
    document.removeEventListener('visibilitychange', visibilityChanged);
  }
  function dispose({ handingOff = true } = {}) {
    clearTimeout(resultTimer);
    stopInputs(handingOff);
    for (const callback of cleanups.splice(0).reverse()) {
      try { callback(); } catch (error) { console.error(error); }
    }
  }
  function update(node, text) {
    if (active && node.textContent !== text) node.textContent = text;
  }
  const api = {
    stage, controls, language, seed, variant, stageId, practice, random, setScore, getScore,
    scoreFrom(read) { readScore = read; },
    acceptsInput: () => active && !paused && !document.hidden,
    canvas(width, height) {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      stage.append(canvas);
      return { canvas, ctx: canvas.getContext('2d') };
    },
    action(label, callback, { primary = false } = {}) {
      const button = document.createElement('button');
      button.type = 'button';
      setActionLabel(button,label);
      if (primary) button.className = 'practice-primary';
      button.addEventListener('click', event => {
        if (!active || paused) return;
        callback(event);
        if (active && onScore) getScore();
      });
      controls.append(button);
      return button;
    },
    finish(outcome, detail = '', result = {}) {
      if (!active || paused || !['complete', 'partial', 'failed'].includes(outcome)) return;
      const earned = result.score ?? getScore();
      stopInputs(true);
      stage.inert = controls.inert = true;
      const feedback = result.gameOver ? 'failed' : outcome;
      showRoundFeedback(stage, feedback, language);
      status.textContent = detail;
      audio.sfx?.(feedback);
      const scored = { ...result, score: setScore(earned) };
      function deliver() {
        dispose();
        finish(outcome, detail, scored);
      }
      // The tester keeps its result screen; a dispatch or rescue tears it down.
      if (practice) deliver();
      else resultTimer = setTimeout(deliver, resultDuration);
    },
    sfx: audio.sfx, radio: audio.radio, setMusicMode: audio.setMusicMode,
    setHud: text => update(hud, text), setStatus(text) { statusTemplate = text; update(status, formatKeys(text)); },
    keyLabel: keyboard.label, setActionLabel, onBindingsChange: callback => onBindingsChange.push(callback),
    onKeyUp: callback => releases.push(callback),
    onKey: callback => keys.push(callback),
    onCleanup: callback => cleanups.push(callback),
    onSuspend: callback => suspensions.push(callback),
    frame(callback) { frames.push(callback); schedule(); },
  };
  return { api, dispose, setPaused, clearInputs, getScore, refreshBindings, get finished() { return !active; } };
}
