// Mount a prototype in either the tester or a campaign dispatch. Each round owns
// its listeners and animation clock. Campaign simulation time is independent.
export function createArcadeRound({ stage, controls, hud, status, language, seed = Math.floor(Math.random() * 0x100000000), variant, stageId, practice = false, onScore, audio = {}, finish, acceptsKeys, keyRoot, onError }) {
  let active = true;
  let paused = false;
  let frameId = 0;
  let previous = null;
  let elapsed = 0;
  const frames = [];
  const keys = [];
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
    visibilityChanged();
  }
  function keydown(event) {
    if (!active || paused || event.defaultPrevented || event.isComposing || event.ctrlKey || event.altKey || event.metaKey ||
        event.key === 'Escape' || event.key === 'Tab' || event.target.closest?.('input,select,textarea,[contenteditable="true"]') ||
        !acceptsKeys(event)) return;
    for (const callback of keys) {
      callback(event);
      if (active && onScore) getScore();
      if (!active || paused) return;
    }
  }
  keyRoot.addEventListener('keydown', keydown);
  document.addEventListener('visibilitychange', visibilityChanged);

  function dispose() {
    if (!active) return;
    active = false;
    cancelAnimationFrame(frameId);
    keyRoot.removeEventListener('keydown', keydown);
    document.removeEventListener('visibilitychange', visibilityChanged);
    for (const callback of cleanups.reverse()) {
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
      button.textContent = label;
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
      dispose();
      stage.inert = controls.inert = true;
      audio.sfx?.(outcome);
      finish(outcome, detail, { ...result, score: setScore(earned) });
    },
    sfx: audio.sfx, radio: audio.radio, setMusicMode: audio.setMusicMode,
    setHud: text => update(hud, text), setStatus: text => update(status, text),
    onKey: callback => keys.push(callback),
    onCleanup: callback => cleanups.push(callback),
    onSuspend: callback => suspensions.push(callback),
    frame(callback) { frames.push(callback); schedule(); },
  };
  return { api, dispose, setPaused, clearInputs, getScore };
}
