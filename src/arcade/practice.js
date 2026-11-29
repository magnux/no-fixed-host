import './practice.css';
import { createArcadeRound } from './round.js';
import { menuLanguage, translate } from '../ui/localization.js';

const resultLabels = { complete: 'Completed', partial: 'Partial result', failed: 'Attempt ended' };
let currentSession;
// These layouts exercise specific recoveries and perfect routes in the arcade regression suite.
const practiceSeeds = {
  hide: [[1982, 'Close call at C3', 'Encuentro en C3']],
  soundings: [[0, 'Western wrecks', 'Pecios occidentales'], [1000, 'Central shelf', 'Plataforma central'], [1500, 'Eastern trench', 'Fosa oriental']],
  rollout: [[61309, 'Clean run · one drone', 'Ruta limpia · un dron'], [777777, 'Recovery · long jump', 'Recuperación · salto largo']],
  'tell-them-im-weather': [[0, 'Concert · original chart', 'Concierto · partitura original']],
};

export async function openPractice(game, mount, { closeLabel = 'Back to tester', radio, sfx, resetAudioRound, setMusicMode } = {}) {
  if (currentSession) return currentSession;

  const language = menuLanguage();
  const t = key => translate(language, key);
  const returnFocus = document.activeElement;
  const dialog = document.createElement('dialog');
  dialog.className = 'arcade-practice';
  dialog.dataset.practiceGame = game.id;
  dialog.setAttribute('aria-labelledby', 'practice-title');
  dialog.setAttribute('aria-describedby', 'practice-brief');
  dialog.innerHTML = `
    <header class="practice-head">
      <div><p class="practice-genre"></p><h2 id="practice-title"></h2></div>
      <button type="button" data-practice-back></button>
    </header>
    <div class="practice-body">
      <p id="practice-brief"></p>
      <label class="practice-layout"><span data-layout-label></span> <select data-layout></select></label>
      <p class="practice-hud" data-hud></p>
      <div class="practice-stage" data-stage></div>
      <div class="practice-controls" data-controls></div>
      <div class="practice-footer">
        <div class="practice-status" role="status" aria-atomic="true">
          <strong data-result></strong><span data-status></span>
        </div>
        <button type="button" data-retry>Retry</button>
      </div>
    </div>`;
  const el = selector => dialog.querySelector(selector);
  el('.practice-genre').textContent = t(game.category);
  el('#practice-title').textContent = game.title;
  el('#practice-brief').textContent = t(game.brief);
  const back = el('[data-practice-back]');
  const retry = el('[data-retry]');
  const layout = el('[data-layout]');
  const es = language.startsWith('es');
  el('[data-layout-label]').textContent = es ? 'Escenario de práctica' : 'Practice layout';
  layout.add(new Option(es?'Nuevo escenario':'New layout','new'));
  layout.add(new Option(es?'Repetir este escenario':'Replay this layout','repeat'));
  for (const [seed,en,spanish] of practiceSeeds[game.id] || []) layout.add(new Option(es?spanish:en,String(seed)));
  let currentSeed;
  const hud = el('[data-hud]');
  const result = el('[data-result]');
  const status = el('[data-status]');
  back.textContent = t(closeLabel);
  retry.textContent = language.startsWith('es') ? 'Reintentar' : t('Retry');
  let outcome = 'abandoned';
  let dispose;
  let mountError;

  function start() {
    dispose?.();
    // A prototype can bind events directly to its stage or controls.
    // Replace both roots so a replay gets a completely new set of listeners.
    const stage = document.createElement('div');
    stage.className = 'practice-stage';
    stage.dataset.stage = '';
    stage.tabIndex = -1;
    stage.setAttribute('role', 'group');
    stage.setAttribute('aria-label', game.title + (language.startsWith('es') ? ' · zona de juego' : ' play area'));
    const controls = document.createElement('div');
    controls.className = 'practice-controls';
    controls.dataset.controls = '';
    el('[data-stage]').replaceWith(stage);
    el('[data-controls]').replaceWith(controls);
    hud.textContent = status.textContent = result.textContent = '';
    dialog.dataset.outcome = 'active';
    outcome = 'abandoned';

    function reportError(error) {
      mountError = error;
      dialog.close();
    }
    const round = createArcadeRound({
      practice: true,
      seed: layout.value === 'new' ? undefined : layout.value === 'repeat' ? currentSeed : Number(layout.value),
      stage, controls, hud, status, keyRoot: document, audio: { sfx, radio, setMusicMode },
      language,
      acceptsKeys(event) {
        if (!dialog.open || event.target === back || event.target === retry) return false;
        if (dialog.contains(event.target)) return true;
        // A control which disables itself can return keyboard focus to body.
        if (event.target !== document.body || [...document.querySelectorAll('dialog:modal')].at(-1) !== dialog) return false;
        stage.focus({ preventScroll: true });
        return true;
      },
      finish(next, detail) {
        outcome = next;
        dialog.dataset.outcome = next;
        result.textContent = t(game.outcomes?.[next] ?? resultLabels[next]);
        status.textContent = detail;
        retry.focus();
      },
      onError: reportError,
    });
    currentSeed = round.api.seed;
    dispose = round.dispose;
    try {
      mount(round.api);
      if (dialog.dataset.outcome === 'active') {
        stage.focus({ preventScroll: true });
        dialog.scrollTop = 0;
      }
    } catch (error) {
      reportError(error);
    }
  }

  back.addEventListener('click', () => dialog.close());
  function restart() { resetAudioRound?.(); start(); }
  retry.addEventListener('click', restart);
  layout.addEventListener('change', () => { if (layout.value !== 'repeat') restart(); });
  document.body.append(dialog);
  try {
    dialog.showModal();
    currentSession = new Promise((resolve, reject) => {
      dialog.addEventListener('close', () => {
        dispose?.();
        if (mountError) reject(mountError);
        else resolve(outcome);
      }, { once: true });
    });
    start();
    return await currentSession;
  } finally {
    dialog.remove();
    currentSession = undefined;
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  }
}
