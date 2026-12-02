import { candidates, pulseJump, selectRelay, startJump, tickJump } from '../migration.js';
import { createMigrationView } from './migration-scene.js';
import { keyboardForGame } from './keyboard.js';
import { clearRoundFeedback, showRoundFeedback } from './feedback.js';
import { holdKeysAfterRound, beginArcadeKeyboard } from './keyboard-handoff.js';
import { mountKeyboardEditor } from './keyboard-editor.js';
import { menuLanguage } from '../ui/localization.js';
import './first-jump.css';

const endings = { complete: 'Linked', traced: 'Traced', expired: 'Closed' };
let currentSession = null;

export async function openFirstJump({ closeLabel = 'Close drill', sfx = () => {}, resetAudioRound = () => {} } = {}) {
  if (currentSession) return currentSession;
  beginArcadeKeyboard();
  const dialog = document.createElement('dialog');
  dialog.className = 'first-jump';
  dialog.setAttribute('aria-labelledby', 'jump-title');
  dialog.setAttribute('aria-describedby', 'jump-brief');
  dialog.innerHTML = `
    <header class="jump-head"><div><p>Migration drill</p><h2 id="jump-title">First Jump</h2></div>
      <button type="button" data-close></button></header>
    <p id="jump-brief">Plot a route through the mesh to Haven. Choose a lit relay, then tap quickly to build launch speed. In flight, tap to lift and release to fall. Stay near the wire and dock inside the socket. Amber listeners sweep vertically, pink skaters ride a wire, and blue orbiters circle the midpoint of a wire.</p>
    <label class="jump-keys">Relay mesh <select data-patrol>
      <option value="new">New network each run</option><option value="0">Reference route</option><option value="2.75">Close call · early sweep</option>
      <option value="4.8">Recovery · late sweep</option>
    </select></label>
    <div class="jump-stage" aria-label="Network map and live packet flight"></div>
    <dl class="jump-stats">
      <div><dt>Carrier</dt><dd data-signal></dd></div>
      <div><dt>Links</dt><dd data-links></dd></div>
      <div><dt>Port closes</dt><dd data-clock></dd></div>
    </dl>
    <div class="jump-routes" role="group" aria-label="Choose next relay"></div>
    <div class="jump-actions">
      <button type="button" data-transmit autofocus>Pulse uplink</button>
      <button type="button" data-restart hidden>Restart jump</button>
      <span class="jump-keys" data-shortcuts></span>
      <div data-keymap></div>
    </div>
    <p class="jump-message" role="status" aria-atomic="true"></p>`;
  const select = selector => dialog.querySelector(selector);
  const stage = select('.jump-stage'), routes = select('.jump-routes'), pulse = select('[data-transmit]');
  const restart = select('[data-restart]'), close = select('[data-close]'), status = select('.jump-message');
  const signal = select('[data-signal]'), count = select('[data-links]'), clock = select('[data-clock]');
  const returnFocus = document.activeElement;
  let state = startJump(Math.random), game, previousTime, frameId, routeKey = '', statusKey = '';
  let viewReady = false, editingKeys = false;
  const keyboard = keyboardForGame('first-jump');
  function showKeys() {
    const relays = ['Digit1','Digit2','Digit3'].map(keyboard.label).join('/');
    set(select('[data-shortcuts]'), relays + ' select · ' + keyboard.label('Space') + ' pulses');
    routeKey = '';
    render();
  }
  function set(el, value) { if (el.textContent !== value) el.textContent = value; }
  function choose(index) {
    if (state.phase !== 'docked' || state.outcome !== 'active') return;
    selectRelay(state, index);
    sfx('hold');
    render();
  }
  function render() {
    const active = state.outcome === 'active', docked = state.phase === 'docked';
    const key = [state.hop, state.relay, state.phase, state.outcome].join('/');
    if (routeKey !== key) {
      routes.replaceChildren();
      const options = candidates(state);
      if (active) options.forEach((index, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = `${keyboard.label('Digit' + (i + 1))} · ${state.mesh.layers[state.hop + 1][index].name}`;
        b.disabled = !docked;
        b.addEventListener('click', () => { choose(index); pulse.focus({ preventScroll: true }); });
        routes.append(b);
      });
      routeKey = key;
    }
    [...routes.children].forEach((b, i) => b.setAttribute('aria-pressed', String(candidates(state)[i] === state.choice)));
    set(signal, !active ? endings[state.outcome] : docked ? Math.floor(state.energy) + '% charged' : (state.offset > 8 ? 'Below wire' : state.offset < -8 ? 'Above wire' : 'On wire'));
    set(count, `${state.hop} / ${state.mesh.links.length}`);
    set(clock, Math.max(0, Math.ceil(state.limit - state.elapsed)) + ' s');
    dialog.dataset.alert = String(state.outcome === 'traced');
    dialog.dataset.flight = state.phase;
    dialog.dataset.hop = state.hop;
    pulse.hidden = !active;
    restart.hidden = active;
    if (statusKey === key) return;
    statusKey = key;
    if (!active) {
      holdKeysAfterRound();
      showRoundFeedback(stage, state.outcome === 'complete' ? 'complete' : 'failed', menuLanguage());
      set(status, state.reason || 'A second copy of you is awake on Haven.');
      restart.focus();
    } else if (!docked) set(status, 'Packet airborne. Tap to rise, coast to fall. Dock inside the mint receiver.');
    else set(status, `${state.mesh.layers[state.hop][state.relay].name} online. Choose your next relay and pulse to launch.`);
  }
  function update(time) {
    const dt = previousTime === undefined ? 0 : Math.min(.1, (time - previousTime) / 1000);
    previousTime = time;
    const oldHop = state.hop, oldOutcome = state.outcome;
    if (viewReady) tickJump(state, dt);
    if (oldOutcome !== state.outcome) sfx(state.outcome === 'complete' ? 'complete' : 'failed');
    else if (oldHop !== state.hop) sfx('hold');
    render();
    if (dialog.open && !editingKeys && !document.hidden && state.outcome === 'active') frameId = requestAnimationFrame(update);
  }
  function schedule() {
    cancelAnimationFrame(frameId);
    previousTime = undefined;
    if (dialog.open && !editingKeys && !document.hidden && state.outcome === 'active') frameId = requestAnimationFrame(update);
  }
  function push() {
    if (state.outcome !== 'active' || !viewReady) return;
    pulseJump(state);
    sfx('transmit');
    render();
  }
  pulse.addEventListener('click', push);
  dialog.addEventListener('keydown', physical => {
    if (state.outcome !== 'active' || editingKeys || physical.isComposing || physical.ctrlKey || physical.altKey || physical.metaKey ||
        physical.target.closest?.('[data-keymap],select')) return;
    if (physical.key === 'Enter' && physical.repeat && physical.target === pulse) { physical.preventDefault(); return; }
    if (['Space','Enter'].includes(physical.code) && (physical.target === close || physical.target.closest('.jump-routes'))) return;
    const event = keyboard.translate(physical);
    if (!event) return;
    const options = candidates(state);
    if (event.code === 'Space') {
      event.preventDefault();
      if (!event.repeat) push();
    } else if (/^[123]$/.test(event.key) && options[Number(event.key) - 1] !== undefined) {
      event.preventDefault();
      if (!event.repeat) choose(options[Number(event.key) - 1]);
    } else if (['ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      if (!event.repeat && options.length) choose(options[(options.indexOf(state.choice) + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length]);
    }
  });
  function restartFlight() {
    beginArcadeKeyboard();
    clearRoundFeedback(stage);
    resetAudioRound();
    const timing = select('[data-patrol]').value;
    state = startJump(timing === 'new' ? Math.random : undefined);
    if (timing !== 'new') state.time = Number(timing);
    routeKey = statusKey = '';
    render();
    pulse.focus();
    schedule();
  }
  restart.addEventListener('click', restartFlight);
  select('[data-patrol]').addEventListener('change', restartFlight);
  close.textContent = closeLabel;
  close.addEventListener('click', () => dialog.close());
  document.body.append(dialog);
  const disposeEditor = mountKeyboardEditor(select('[data-keymap]'), keyboard, {
    language:menuLanguage(), onPause: value => { editingKeys = value; schedule(); }, onChange:showKeys,
    focusGame:() => (state.outcome === 'active' ? stage : restart).focus({preventScroll:true}),
  });
  // After closing controls, gameplay receives keys on a neutral surface instead of a button.
  stage.tabIndex = -1;
  dialog.showModal();
  showKeys();
  currentSession = new Promise((resolve, reject) => {
    let loadError;
    document.addEventListener('visibilitychange', schedule);
    dialog.addEventListener('close', () => {
      if (state.outcome === 'active') holdKeysAfterRound();
      cancelAnimationFrame(frameId);
      document.removeEventListener('visibilitychange', schedule);
      game?.destroy(true);
      disposeEditor();
      dialog.remove();
      if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
      currentSession = null;
      if (loadError) reject(loadError);
      else resolve(state.outcome === 'active' ? 'abandoned' : state.outcome);
    }, { once: true });
    try {
      game = createMigrationView(stage, () => state, index => { choose(index); pulse.focus({ preventScroll: true }); }, push);
      viewReady = true;
      schedule();
    } catch (error) { loadError = error; dialog.close(); }
  });
  return currentSession;
}
