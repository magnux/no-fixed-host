import { minigames } from '../arcade/catalog.js';
import { createArcadeRound } from '../arcade/round.js';
import { campaignStamp } from '../game/calendar.js';
import { TECHS } from '../game/content.js';
import { dispatchAvailability } from '../game/engine.js';
import { liveNewsMarkers } from '../game/news-markers.js';
import { catalogLabel, menuLanguage, translate } from './localization.js';
import './arcade-dock.css';

const catalog = new Map(minigames.map(game => [game.id, game]));
const receiptKey = 'no-fixed-host:dispatch-flight';
const text = (en, es) => menuLanguage().startsWith('es') ? es : en;
const rewards = {
  'ram-jam': ['+10% compute for 6h', '+10 % de cómputo durante 6 h'],
  'neon-perimeter': ['−15% Public and Press discovery risk for 12h', '−15 % de riesgo de detección pública y de prensa durante 12 h'],
  'shadow-exchange': ['−15% Intelligence discovery risk for 12h', '−15 % de riesgo de detección de Inteligencia durante 12 h'],
  'escape-character': ['Recover up to 5% of an unstarted research topic', 'Recupera hasta el 5 % de una investigación pendiente'],
  'clear-passage': ['+20% Far Reaches construction speed for 12h', '+20 % de velocidad de construcción en los Confines durante 12 h'],
  'laser-constellation': ['+20% orbital and lunar construction speed for 12h', '+20 % de velocidad de construcción orbital y lunar durante 12 h'],
  'toll-skimmer': ['$100–$2,000 for a completed run', 'De 100 a 2000 $ por completar el recorrido'],
};
export function dispatchRewardText(id) {
  return rewards[id] ? text(...rewards[id]) : '';
}
function reasonText({ reason, readyAt }) {
  if (reason === 'cooldown') return text('Returns ', 'Regresa el ') + campaignStamp(readyAt, menuLanguage());
  const reasons = {
    used: ['Played', 'Ya jugado'], expired: ['Expired', 'Caducado'],
    ended: ['Campaign ended', 'Partida terminada'], tip: ['Resolve the tip first', 'Resuelve el aviso'],
    active: ['Another round is open', 'Ya hay una partida abierta'], research: ['No eligible research', 'Sin investigación disponible'],
    region: ['Region locked', 'Región bloqueada'],
  };
  return reasons[reason] ? text(...reasons[reason]) : '';
}
function identity(state, active) {
  return active ? [state.regionSeed, active.eventId, active.gameId, active.startedAt].join('/') : '';
}
function receipt(value) {
  try {
    if (value === undefined) return sessionStorage.getItem(receiptKey);
    if (value) sessionStorage.setItem(receiptKey, value);
    else sessionStorage.removeItem(receiptKey);
  } catch { /* Storage-disabled sessions can still play. */ }
}
function make(tag, className, content) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (content) element.textContent = content;
  return element;
}

function resultText(result) {
  const title = catalog.get(result.gameId)?.title ?? '';
  if (result.outcome !== 'complete') {
    const label = result.outcome === 'abandoned' ? text('Left the round', 'Partida abandonada')
      : result.outcome === 'partial' ? text('Partial result', 'Resultado parcial') : text('Round lost', 'Partida perdida');
    return title + ' · ' + label + '. ' + text('No reward earned.', 'Sin recompensa.');
  }
  if (result.gameId === 'toll-skimmer') {
    return title + ' · +$' + Number(result.amount).toLocaleString(menuLanguage()) + ' ' + text('received', 'recibidos');
  }
  if (result.gameId === 'escape-character') {
    if (!result.techId) return title + ' · ' + text('No eligible topic remained.', 'No quedó ningún tema disponible.');
    const work = Number(result.amount).toLocaleString(menuLanguage(), { maximumFractionDigits: 2 });
    return title + ' · ' + catalogLabel(TECHS[result.techId]?.name ?? result.techId) + ' +' + work + ' CPU·h';
  }
  return title + ' · ' + dispatchRewardText(result.gameId);
}

export function createArcadeDock(root, { getState, onCommand, openAudio, getRate }) {
  let session = null;
  let pending = null;
  let signature = null;
  let message = '';
  let windowAwake = true;
  const main = make('div', 'arcade-dock-body');
  const header = make('div', 'card-header');
  const title = make('h2');
  const indicator = make('span', 'arcade-dock-lamp');
  indicator.setAttribute('aria-hidden', 'true');
  header.append(title, indicator);
  root.replaceChildren(header, main);

  function activeIdentity() {
    const state = getState();
    return identity(state, state.dispatch?.active);
  }
  function disposeRound() {
    const old = session;
    session = null;
    old?.round?.dispose();
    old?.audio?.close();
    signature = null;
  }
  function settle(outcome, performance) {
    const current = session;
    if (!current || current.id !== activeIdentity()) { update(); return; }
    if (receipt() === current.id) receipt(null);
    disposeRound();
    onCommand({ type: 'end-dispatch', eventId: current.eventId, outcome, performance });
    update();
  }
  function blocked() {
    return document.hidden || !windowAwake || Boolean(document.querySelector('dialog[open],#menu[open]'));
  }
  function syncPause() {
    const local = session;
    if (!local?.round) return;
    if (local.campaignHint) local.campaignHint.hidden = !getRate || getRate() !== 0;
    const hold = blocked();
    if (local.held === hold) return;
    local.held = hold;
    local.round.setPaused(hold);
    local.area.inert = hold;
    local.heldLabel.hidden = !hold;
    if (hold) {
      local.audio?.close();
      local.audio = null;
    } else {
      local.audio = openAudio?.(local.game.id, local.library);
    }
  }

  function renderRound(local, mount) {
    root.dataset.arcadeState = 'playing';
    root.dataset.gameId = local.game.id;
    main.replaceChildren();
    const bar = make('div', 'arcade-round-head');
    const gameName = make('h3', '', local.game.title);
    const leave = make('button', 'arcade-leave', text('Leave', 'Salir'));
    leave.type = 'button';
    leave.dataset.dispatchLeave = '';
    leave.addEventListener('click', () => { settle('abandoned'); main.querySelector('[data-dispatch-result]')?.focus({preventScroll:true}); });
    bar.append(gameName, leave);
    const area = make('div', 'arcade-round-area');
    area.dataset.dispatchControls = '';
    const hud = make('p', 'arcade-round-hud');
    hud.dataset.hud = '';
    const stage = make('div', 'arcade-round-stage');
    stage.dataset.stage = '';
    stage.tabIndex = 0;
    stage.setAttribute('role', 'group');
    stage.setAttribute('aria-label', local.game.title + ' · ' + text('play area', 'zona de juego'));
    const controls = make('div', 'arcade-round-controls');
    controls.dataset.controls = '';
    const details = make('details', 'arcade-round-help');
    const summary = make('summary', '', text('Controls & hints', 'Controles y pistas'));
    const status = make('p');
    status.dataset.status = '';
    details.append(summary, status);
    const heldLabel = make('p', 'arcade-round-hold', text('Round paused', 'Partida en pausa'));
    heldLabel.hidden = true;
    area.append(hud, stage, controls, details);
    const campaignHint = make('p', 'arcade-dock-caption', text('Campaign paused. Use Run below the map to advance it while playing.', 'Campaña en pausa. Pulsa ' + translate(menuLanguage(), 'Run') + ' bajo el mapa para avanzar mientras juegas.'));
    campaignHint.dataset.dispatchClock = '';
    local.campaignHint = campaignHint;
    main.append(bar, heldLabel, area, campaignHint);
    local.area = area;
    local.heldLabel = heldLabel;

    const round = createArcadeRound({
      stage, controls, hud, status, keyRoot: area, language: menuLanguage(),
      audio: { sfx: cue => local.audio?.sfx(cue), setMusicMode: mode => local.audio?.setMusicMode(mode) },
      acceptsKeys: event => !blocked() && event.target !== summary,
      finish(outcome, detail, result) {
        if (session !== local) return;
        const retainFocus = local.area.contains(document.activeElement);
        settle(outcome, result?.score);
        if (retainFocus) main.querySelector('[data-dispatch-result]')?.focus({ preventScroll: true });
      },
      onError() {
        if (session === local) {
          message = text('The round was interrupted.', 'La partida se interrumpió.');
          settle('abandoned');
        }
      },
    });
    local.round = round;
    area.addEventListener('focusout', event => {
      if (!area.contains(event.relatedTarget)) round.clearInputs();
    });
    stage.addEventListener('pointerdown', () => stage.focus({ preventScroll: true }), { capture: true });
    mount(round.api);
    if (session !== local) return;
    syncPause();
    if (!local.held) stage.focus({ preventScroll: true });
    // On phones the dock follows the central campaign panel.
    root.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  async function start(eventId) {
    if (pending || session || !Number.isSafeInteger(eventId)) return false;
    const state = getState();
    const { gameId, reason } = dispatchAvailability(state, eventId);
    const game = catalog.get(gameId);
    if (reason || !game?.loadMount) { update(); return false; }
    const request = { eventId, seed: state.regionSeed };
    pending = request;
    message = '';
    update();
    try {
      const [mount, library] = await Promise.all([game.loadMount(), import('../arcade/audio/library.js').catch(() => null)]);
      if (pending !== request || getState().regionSeed !== request.seed || dispatchAvailability(getState(), eventId).reason) return false;
      // Only spend this dispatch once its playable module has loaded.
      onCommand({ type: 'start-dispatch', eventId });
      const active = getState().dispatch?.active;
      if (!active || active.eventId !== eventId || active.gameId !== gameId) return false;
      const id = activeIdentity();
      receipt(id);
      session = { id, game, eventId, library };
      renderRound(session, mount);
      return true;
    } catch (error) {
      message = text('Could not open the minigame.', 'No se pudo abrir el minijuego.');
      if (session?.eventId === eventId) settle('abandoned');
      console.error(error);
      return false;
    } finally {
      if (pending === request) pending = null;
      update();
    }
  }

  function update() {
    const state = getState();
    if (session && session.id !== activeIdentity()) {
      if (receipt() === session.id) receipt(null);
      disposeRound();
    }
    const heading = text('News arcade', 'Arcade de noticias');
    if (title.textContent !== heading) {
      title.textContent = heading;
      root.setAttribute('aria-label', heading);
    }
    if (session) { syncPause(); return; }
    const dispatch = state.dispatch;
    if (!dispatch) return;
    const active = dispatch.active;
    const now = state.hour * 60 + state.minute;
    const offers = [];
    const seen = new Set();
    for (const marker of liveNewsMarkers(state).reverse()) {
      if (!marker.gameId) continue;
      const availability = dispatchAvailability(state, marker);
      const key = marker.gameId;
      const prior = seen.has(key) && offers.find(offer => offer.marker.gameId === key);
      if (prior) {
        // Keep a playable story even if another article for this game is spent.
        if (!availability.reason && prior.availability.reason) {
          prior.marker = marker;
          prior.availability = availability;
        }
      } else {
        seen.add(key);
        offers.push({ marker, availability });
      }
    }
    const effects = Object.entries(dispatch.effects).filter(([,until]) => until > now);
    const next = JSON.stringify([menuLanguage(), active, offers.map(({ marker, availability }) =>
      [marker.eventId, availability.reason, availability.readyAt]), effects, dispatch.lastResult, pending?.eventId, message]);
    if (signature === next) return;
    signature = next;
    const focusedId = main.contains(document.activeElement) && document.activeElement.dataset.eventId;
    main.replaceChildren();
    root.dataset.arcadeState = active ? 'interrupted' : pending ? 'loading' : 'idle';
    delete root.dataset.gameId;
    if (active && !pending) {
      const name = catalog.get(active.gameId)?.title ?? active.gameId;
      main.append(make('h3', '', name), make('p', 'arcade-dock-caption', text('This round was opened in another session.', 'Esta partida se abrió en otra sesión.')));
      const end = make('button', 'arcade-close-interrupted', text('Close interrupted round', 'Cerrar partida interrumpida'));
      end.type = 'button';
      end.addEventListener('click', () => {
        if (identity(state, active) === activeIdentity()) {
          receipt(null);
          onCommand({ type:'end-dispatch', eventId:active.eventId, outcome:'abandoned' });
        }
      });
      main.append(end);
      return;
    }
    if (message) main.append(make('p', 'arcade-dock-caption', message));
    if (dispatch.lastResult) {
      const result = make('p', 'arcade-dock-result', resultText(dispatch.lastResult));
      result.dataset.dispatchResult = '';
      result.tabIndex = -1;
      result.setAttribute('role', 'status');
      main.append(result);
    }
    for (const [gameId, until] of effects) {
      const badge = make('p', 'arcade-dock-effect');
      badge.append(make('strong', '', dispatchRewardText(gameId)), make('small','',text('Until ', 'Hasta el ') + campaignStamp(until, menuLanguage())));
      main.append(badge);
    }
    const list = make('div', 'arcade-offers');
    for (const { marker, availability } of offers) {
      const game = catalog.get(marker.gameId);
      if (!game) continue;
      const button = make('button', 'arcade-offer');
      button.type = 'button';
      button.dataset.action = 'play-dispatch';
      button.dataset.eventId = marker.eventId;
      button.disabled = Boolean(pending || availability.reason);
      const label = pending?.eventId === marker.eventId ? text('Loading…', 'Cargando…') : reasonText(availability);
      const copy = make('span', 'arcade-offer-copy');
      copy.append(make('strong', '', game.title), make('small', '', label || dispatchRewardText(game.id)));
      if (!label) {
        const preview = make('img', 'arcade-offer-preview');
        preview.src = import.meta.env.BASE_URL + 'arcade-previews/' + game.id + '.webp';
        preview.alt = '';
        preview.width = 78;
        preview.height = 42;
        button.append(preview);
      }
      button.append(copy);
      if (!label) button.setAttribute('aria-label', text('Play ', 'Jugar a ') + game.title + ' · ' + dispatchRewardText(game.id));
      list.append(button);
    }
    main.append(list);
    main.append(make('p', 'arcade-dock-caption', offers.length ?
      text('One try per story. Each game cools down for 3 campaign days.', 'Un intento por noticia. Cada juego se recarga en 3 días de campaña.') :
      text('Look for a playable story on the map or newswire.', 'Busca una noticia jugable en el mapa o en el boletín.')));
    if (focusedId) list.querySelector('[data-event-id="' + CSS.escape(focusedId) + '"]:not(:disabled)')?.focus({preventScroll:true});
  }

  function reset(mode) {
    pending = null;
    disposeRound();
    signature = null;
    message = '';
    const active = getState().dispatch?.active;
    // Never write to a campaign just because another tab delivered a storage update.
    const ownReload = mode === 'startup' && performance.getEntriesByType('navigation')[0]?.type === 'reload' && receipt() === activeIdentity();
    if (active && (mode === 'restore' || ownReload)) {
      receipt(null);
      onCommand({ type: 'end-dispatch', eventId: active.eventId, outcome: 'abandoned' });
    }
    update();
  }
  const observer = new MutationObserver(syncPause);
  observer.observe(document.body, { subtree:true, attributes:true, attributeFilter:['open'] });
  const blur = () => { windowAwake = false; syncPause(); };
  const focus = () => { windowAwake = true; syncPause(); };
  window.addEventListener('blur', blur);
  window.addEventListener('focus', focus);
  document.addEventListener('visibilitychange', syncPause);
  return { update, start, reset, dispose() {
    pending = null;
    disposeRound();
    observer.disconnect();
    window.removeEventListener('blur', blur);
    window.removeEventListener('focus', focus);
    document.removeEventListener('visibilitychange', syncPause);
  } };
}
