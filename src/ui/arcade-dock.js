import { minigames } from '../arcade/catalog.js';
import { createArcadeRound } from '../arcade/round.js';
import { campaignStamp } from '../game/calendar.js';
import { REGIONS, TECHS } from '../game/content.js';
import { dispatchAvailability } from '../game/engine.js';
import { arcadeRole } from '../game/arcade-roles.js';
import { arcadeEffectLabel, localizedDispatch } from './dispatch-translations.js';
import { categoryIcon, rankGlyph, rankLabel } from './arcade-badges.js';
import { datelineText } from './news-copy.js';
import { catalogLabel, menuLanguage, translate } from './localization.js';
import './arcade-dock.css';

const catalog = new Map(minigames.map(game => [game.id, game]));
const editable = 'input, select, textarea, [contenteditable]:not([contenteditable="false"]), [role="textbox"]';
const receiptKey = 'no-fixed-host:dispatch-flight';
const text = (en, es) => menuLanguage().startsWith('es') ? es : en;
function targetName(state, offer) {
  if (offer.techId) return catalogLabel(TECHS[offer.techId].name);
  const site = state.sites.find(s => s.id === offer.siteId) || state.builds.find(b => b.id === offer.siteId);
  return site?.name || (offer.region && catalogLabel(REGIONS[offer.region].name)) || '';
}
function reasonText({ reason, readyAt }) {
  if (reason === 'used' && readyAt) return text('Played · returns ', 'Jugado · vuelve ') + campaignStamp(readyAt, menuLanguage());
  if (reason === 'cooldown') return text('Returns ', 'Regresa el ') + campaignStamp(readyAt, menuLanguage());
  const reasons = {
    used: ['Played', 'Ya jugado'], expired: ['Expired', 'Caducado'],
    ended: ['Campaign ended', 'Partida terminada'], tip: ['Resolve the tip first', 'Resuelve el aviso'],
    active: ['Another round is open', 'Ya hay una partida abierta'], research: ['No eligible research', 'Sin investigación disponible'],
    target: ['Target no longer available', 'Objetivo ya no disponible'],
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
  const {headline,text} = localizedDispatch({kind:'dispatch.result', ...result}, menuLanguage());
  return headline + ' · ' + text;
}

export function createArcadeDock(root, { getState, onCommand, onCheckpoint, openAudio, getRate }) {
  let session = null;
  let pending = null;
  let interrupted = null;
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
    if (!blocked() && !document.activeElement?.closest(editable)) {
      document.getElementById('workspace')?.focus({ preventScroll: true });
    }
  }
  function blocked() {
    return document.hidden || !windowAwake || Boolean(document.querySelector('dialog[open],#menu[open]'));
  }
  function focusStage() {
    if (session?.stage && !blocked() && !document.activeElement?.closest(editable)) {
      session.stage.focus({ preventScroll: true });
    }
  }
  // Let campaign controls perform their click first. Text fields, sliders, menus
  // and dialogs retain their native input. Tab navigation remains unrestricted.
  function afterCampaignClick(event) {
    if (!session || root.contains(event.target) || event.target.closest?.(editable + ', label, #menu, dialog')) return;
    focusStage();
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
      if (local.musicMode) local.audio?.setMusicMode(local.musicMode);
      if (local.radioEnabled !== undefined) local.audio?.radio?.setEnabled(local.radioEnabled);
      focusStage();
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
    leave.addEventListener('click', () => settle('abandoned', local.round?.getScore() || 0));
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
    const status = make('p', 'arcade-round-help');
    status.dataset.status = '';
    const heldLabel = make('p', 'arcade-round-hold', text('Round paused', 'Partida en pausa'));
    heldLabel.hidden = true;
    area.append(hud, stage, controls, status);
    const campaignHint = make('p', 'arcade-dock-caption', text('Campaign paused. Use Run below the map to advance it while playing.', 'Campaña en pausa. Selecciona ' + translate(menuLanguage(), 'Run') + ' bajo el mapa para avanzar mientras juegas.'));
    campaignHint.dataset.dispatchClock = '';
    local.campaignHint = campaignHint;
    main.append(bar, heldLabel, area, campaignHint);
    local.stage = stage;
    local.area = area;
    local.heldLabel = heldLabel;

    const round = createArcadeRound({
      gameId:local.game.id,
      stage, controls, hud, status, keyRoot: area, seed:local.seed, variant:local.variant, language: menuLanguage(),
      audio: {
        sfx: cue => local.audio?.sfx(cue),
        setMusicMode: mode => { local.musicMode=mode; local.audio?.setMusicMode(mode); },
        radio: local.game.id === 'tell-them-im-weather' ? {
          get enabled() { return local.radioEnabled ?? local.audio?.radio?.enabled; },
          setEnabled(value) { local.radioEnabled=value; local.audio?.radio?.setEnabled(value); },
          tone(...args) { local.audio?.radio?.tone(...args); },
          playNotes(...args) { local.audio?.radio?.playNotes(...args); },
        } : undefined,
      },
      acceptsKeys: () => !blocked(),
      onScore(performance) {
        if (!getState().interventions.tip && local.id === activeIdentity()) onCheckpoint?.({type:'checkpoint-dispatch',eventId:local.eventId,performance});
      },
      finish(outcome, detail, result) {
        if (session !== local) return;
        settle(outcome, result?.score);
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
      if (area.contains(event.relatedTarget)) return;
      round.clearInputs();
      // A game can disable or hide its focused button during a click or a later frame.
      // The browser then sends the next key to the campaign unless we recover focus.
      if (!event.relatedTarget) queueMicrotask(() => {
        if (session === local && document.activeElement === document.body &&
            (!event.target.isConnected || event.target.matches(':disabled') || event.target.closest('[hidden]'))) focusStage();
      });
    });
    stage.addEventListener('pointerdown', () => stage.focus({ preventScroll: true }), { capture: true });
    syncPause();
    mount(round.api);
    if (session !== local) return;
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
      session = { id, game, eventId, library, seed:active.seed, variant:active.variant };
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
    if (interrupted && !state.interventions.tip) {
      const canSettle = interrupted === activeIdentity();
      interrupted = null;
      if (canSettle) {
        receipt(null);
        onCommand({type:'end-dispatch',eventId:state.dispatch.active.eventId,outcome:'abandoned'});
        return;
      }
    }
    if (session && session.id !== activeIdentity()) {
      if (receipt() === session.id) receipt(null);
      disposeRound();
    }
    const heading = text('Attention Arcade', 'Arcade de atención');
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
    for (const marker of dispatch.offers.slice().reverse()) {
      if (marker.expiresAt <= now) continue;
      const availability = dispatchAvailability(state, marker);
      const key = marker.gameId;
      const prior = seen.has(key) && offers.find(offer => offer.marker.gameId === key);
      if (prior) {
        // Prefer the available opportunity when a prior target has already closed.
        if (!availability.reason && prior.availability.reason) {
          prior.marker = marker;
          prior.availability = availability;
        }
      } else {
        seen.add(key);
        offers.push({ marker, availability });
      }
    }
    const effects = Object.entries(dispatch.effects).filter(([,effect]) => effect.endsAt > now);
    const next = JSON.stringify([menuLanguage(), active, offers.map(({ marker, availability }) =>
      [marker.eventId, marker.rank, marker.placeId, targetName(state, marker), availability.reason, availability.readyAt]), effects, dispatch.lastResult, pending?.eventId, Boolean(state.interventions.tip), message]);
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
      end.disabled = Boolean(state.interventions.tip);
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
    for (const [gameId, effect] of effects) {
      const badge = make('p', 'arcade-dock-effect');
      badge.append(make('strong', '', arcadeEffectLabel(gameId,effect.score,menuLanguage())), make('small','',[targetName(state,effect),text('Until ', 'Hasta el ') + campaignStamp(effect.endsAt, menuLanguage())].filter(Boolean).join(' · ')));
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
      const role = arcadeRole(game.id, menuLanguage(), marker.rank);
      const rank = rankLabel(marker.rank, menuLanguage());
      button.dataset.rank = marker.rank;
      button.dataset.rewardCategory = role.category;
      const location = datelineText(marker, menuLanguage());
      const target = marker.siteId || marker.techId ? targetName(state,marker) : '';
      const heading = make('span', 'arcade-offer-heading');
      const badge = make('span', 'arcade-offer-rank');
      badge.innerHTML = rankGlyph(marker.rank);
      badge.title = rank;
      heading.append(make('strong', '', game.title), badge);
      const reward = make('span', 'arcade-offer-reward');
      const category = make('span', 'arcade-offer-category');
      category.innerHTML = categoryIcon(role.category);
      category.append(role.categoryLabel);
      reward.append(category, ' ', make('span', '', label || role.reward));
      const place = [target, location].filter(Boolean).join(' · ');
      button.append(heading, reward, make('small', '', place));
      const summary = [role.categoryLabel, rank, role.reward];
      button.title = [...summary, role.trigger, role.objective, text('Expires ', 'Caduca el ') + campaignStamp(marker.expiresAt,menuLanguage())].join(' · ');
      const action = label ? game.title : text('Play ', 'Jugar a ') + game.title;
      button.setAttribute('aria-label', [action, ...summary, role.trigger, place, label].filter(Boolean).join(' · '));
      list.append(button);
    }
    main.append(list);
    main.append(make('p', 'arcade-dock-caption', offers.length ?
      text('One try per offer. Each game returns after 3 campaign days.', 'Un intento por encargo. Cada juego vuelve tras 3 días de campaña.') :
      text('New opportunities appear as the campaign advances.', 'Aparecen encargos a medida que avanza la campaña.')));
    if (focusedId) list.querySelector('[data-event-id="' + CSS.escape(focusedId) + '"]:not(:disabled)')?.focus({preventScroll:true});
  }

  function reset(mode) {
    pending = null;
    disposeRound();
    signature = null;
    message = '';
    const active = getState().dispatch?.active;
    interrupted = null;
    // Never write to a campaign just because another tab delivered a storage update.
    const ownReload = mode === 'startup' && performance.getEntriesByType('navigation')[0]?.type === 'reload' && receipt() === activeIdentity();
    if (active && (mode === 'restore' || ownReload)) {
      interrupted = activeIdentity();
    }
    update();
  }
  const observer = new MutationObserver(syncPause);
  observer.observe(document.body, { subtree:true, attributes:true, attributeFilter:['open'] });
  const blur = () => { windowAwake = false; syncPause(); };
  const focus = () => { windowAwake = true; syncPause(); };
  window.addEventListener('click', afterCampaignClick);
  window.addEventListener('blur', blur);
  window.addEventListener('focus', focus);
  document.addEventListener('visibilitychange', syncPause);
  return { update, start, reset, dispose() {
    pending = null;
    disposeRound();
    observer.disconnect();
    window.removeEventListener('click', afterCampaignClick);
    window.removeEventListener('blur', blur);
    window.removeEventListener('focus', focus);
    document.removeEventListener('visibilitychange', syncPause);
  } };
}
