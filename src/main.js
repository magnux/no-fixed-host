import { localizedDispatch } from './ui/dispatch-translations.js';
import { campaignDate, campaignDay, dateLabel, timeLabel as utcLabel, utcMinuteOfDay } from './game/calendar.js';
import { advanceMinutes, campaignMinutes, command, createGame, createWelcomeGame, hasGrace, overview } from './game/engine.js';
import {
  CAMPAIGN_STORAGE_KEY,
  decodeCampaign,
  encodeCampaign,
  loadCampaign,
  saveCampaign,
} from './persistence.js';
import { icon } from './ui/icons.js';
import { GROUPS } from './game/content.js';
import { regionAvailable } from './game/geography.js';
import { networkThreat } from './game/threat.js';
import { dossierLabel } from './ui/dossier-translations.js';
import { bindHudLabels, hudText, hudFormat } from './ui/hud-translations.js';
import { menuLanguage, translate } from './ui/localization.js';
import { treasuryBalance } from './game/treasury.js';
import { createArcadeDock } from './ui/arcade-dock.js';
import { renderResearch, focusResearch } from './ui/research.js';
import { updateAtlas, updateAtlasTime } from './ui/atlas.js';
import { FAST_RATES, MinuteClock, nextFastRate } from './ui/clock.js';
import { campaignShortcut } from './ui/campaign-shortcuts.js';
import { renderInterventions, createRescueDialog } from './ui/interventions.js';
import { renderKnowledge } from './ui/knowledge.js';
import { renderReports } from './ui/reports.js';
import { hudProjection, invalidateReports } from './game/reports.js';
import { interruptingReport } from './game/events.js';
import { reportsAt } from './game/chronicle.js';
import { currentWarnings, openDispatches, openStory, openWarnings, renderChronicle, renderDeveloper, storyKey } from './ui/chronicle.js';
import { initShell } from './ui/shell.js';
import { createCampaignCues } from './ui/campaign-cues.js';
import { renderFacilities } from './ui/facilities.js';
import { createAvatarPanel } from './ui/avatar-panel.js';
import {
  esc,
  newsPanel,
  objectivePanel,
  recentPanel,
  suspicionPanel,
} from './ui/views.js';

import { RANDOM_ORIGIN } from './game/origins.js';
import { mountOriginPicker } from './ui/origin-picker.js';

const element = (id) => document.getElementById(id);
const tabs = {
  overview: 'Overview',
  facilities: 'Facilities',
  research: 'Research',
  reports: 'Reports',
  activity: 'Activity',
  knowledge: 'Knowledge',
  interventions: 'Interventions',
};
const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];
let resetSeed;
let startupError;
const savedCampaign = loadCampaign(error => { startupError = error; });
let state = savedCampaign ?? createWelcomeGame(newSeed());
let tab = 'overview';
let region = 'europe';
let selectedSite = null;
let facilityNavigationId = 0;
let navigationScope = 'campaign';
let mountedTab = null;
let candidate = null;
let shell;
const announceCampaign = createCampaignCues(cue => shell?.playCampaignCue(cue));
let graceChapterPending = false;
let pendingDispatch = null;
let endingChapterPending = null;
let interruptedRate = 1;
let rescueResumeRate = 0;
let pulseTimer;
const clock = new MinuteClock();
const rateLabel = rate => !rate ? translate(menuLanguage(), 'Paused') : rate === 1 && menuLanguage() === 'en' ? '1 tick/s' :
  hudText('{n} ticks/s').replace('{n}', hudFormat().number(rate));
const dashboardInterval = 100;
const autosaveInterval = 1000;
let frame = null;
let menuHoldingPlayback = element('menu').open;
let lastDashboard = 0;
let lastSaved = 0;
let unsaved = false;
let saveUnavailable = false;
const htmlCache = new Map();
element('game-date').innerHTML = '<small class="metric-label" id="date-caption"></small><b></b><span></span>';
const dayLabel = element('game-date').querySelector('b');
const timeLabel = element('game-date').querySelector('span');
const updateHudLabels = bindHudLabels(document.querySelectorAll(
  '.skip,#pause,#run,#step,#stats,.command-dock,#nav,#view,.network-dock,#newswire',
));
let hudLanguage;


const rescueDialog = createRescueDialog({
  getState: () => state, act: respondToRescue, openAudio: (id, library) => shell?.openArcadeAudio(id, library), notify,
});
const arcadeDock = createArcadeDock(element('arcade-dock'), {
  getState: () => state,
  getRate: () => clock.rate,
  onCommand: doCommand,
  onCheckpoint: action => {
    command(state, action);
    unsaved = true;
    if (performance.now() - lastSaved >= 1000) persist();
  },
  openAudio: (id, library) => shell?.openArcadeAudio(id, library),
});
const updateAvatar = createAvatarPanel(element('ai-avatar'), name => doCommand({ type: 'rename-ai', name }));
const threatIndicator = element('threat-indicator');
const threatLabel = threatIndicator.querySelector('.threat-label');
const threatLabels = {
  protected: 'None', quiet: 'Low', guarded: 'Elevated', high: 'High', critical: 'Critical',
};
const threatDetails = {
  protection: 'Opening protection is active.',
  apotheosis: 'Your network is beyond discovery.',
  quiet: 'Investigators show little evidence or activity.',
  discovery: 'A recent discovery put the network on alert.',
  evidence: 'Current suspicion determines the alert.',
  outlook: 'The discovery outlook determines the alert.',
  'investigation-loss': 'Investigators ended this campaign.',
};

function renderThreat({ level, cause, sourceGroup }) {
  const language = shell?.getPreferences().language ?? 'en';
  const exposure = level === 'protected' ? 'Protected' : 'Exposed';
  const label = hudText(exposure, language) + ' / ' + hudText(threatLabels[level], language);
  const groupName = GROUPS[sourceGroup]?.name;
  const detail = hudText(threatDetails[cause], language) +
    (groupName ? ' · ' + hudText(groupName, language) : '') +
    (cause === 'protection' ? ' ' + hudText('Opening protection ends by day 24', language) : '') +
    (state.freePlay ? ' · ' + hudText('Free play', language) : '');
  if (document.documentElement.dataset.threat !== level) document.documentElement.dataset.threat = level;
  if (threatLabel.textContent !== label) threatLabel.textContent = label;
  if (threatIndicator.title !== detail) {
    threatIndicator.title = detail;
    threatIndicator.setAttribute('aria-description', detail);
  }
  if (threatIndicator.lang !== language) threatIndicator.lang = language;
}

function updateHtml(id, html) {
  if (htmlCache.get(id) === html) return;
  const target = element(id);
  const oldFocus = target.contains(document.activeElement)
    ? document.activeElement
    : null;
  const focusId = oldFocus?.id;
  const { action, id: dataId } = oldFocus?.dataset ?? {};
  const scrollList = target.querySelector('[data-keep-scroll]');
  const scrollTop = scrollList?.scrollTop;
  target.innerHTML = html;
  if (scrollTop) {
    const replacement = target.querySelector('[data-keep-scroll]');
    if (replacement) replacement.scrollTop = scrollTop;
  }
  htmlCache.set(id, html);
  if (!oldFocus) return;
  const next = focusId
    ? element(focusId)
    : [...target.querySelectorAll('button')].find(
        (b) => b.dataset.action === action && b.dataset.id === dataId,
      );
  if (next && !next.disabled) next.focus({ preventScroll: true });
}
function notify(message) {
  element('notice').textContent = message;
}
function persist() {
  const saved = saveCampaign(state);
  lastSaved = performance.now();
  unsaved = !saved;
  if (!saved && !saveUnavailable)
    notify('Autosave unavailable. Export a copy from the save library.');
  saveUnavailable = !saved;
}
function renderClock() {
  const finished = state.status !== 'running';
  const sandbox = tab === 'developer';
  const rate = clock.rate;
  const level = FAST_RATES.indexOf(rate) + 1;
  const held = sandbox || (rate && element('menu').open);
  const running = !finished && !held && rate > 0;
  const glyph = finished ? 'clockEnded' : !running ? 'clockPaused' : level ? 'clockFast' : 'clockRunning';
  const label = finished ? hudText('Campaign ended') : held ? hudText('Campaign paused') : rateLabel(rate);
  updateHtml('clock-mode', icon(glyph) + esc(label));
  element('clock-mode').classList.toggle('running', running);
  for (const [id, glyph, label, active] of [
    ['pause', 'pause', 'Pause', rate === 0],
    ['run', 'play', 'Run', rate === 1],
    ['fast', 'fast', level ? 'Fast x' + level : 'Fast', level > 0],
  ]) {
    updateHtml(id, icon(glyph) + '<span class="transport-label">' + esc(translate(menuLanguage(), label)) + '</span>');
    element(id).setAttribute('aria-pressed', String(active && !finished));
    element(id).disabled = finished || sandbox;
  }
  element('fast').title = hudText('Next speed: {rate} (one game minute per tick)').replace('{rate}', rateLabel(nextFastRate(rate)));
  element('fast').dataset.level = level ? String(level) : '';
  updateHtml('step', icon('nextDay') + '<span class="transport-label">' + esc(translate(menuLanguage(), '+1 day')) + '</span>');
  element('step').disabled = finished || sandbox;
}
function stopPlayback(now) {
  invalidateReports(state);
  clock.setRate(0, now);
  if (frame !== null) cancelAnimationFrame(frame);
  frame = null;
}
function setSpeed(rate, skipWarnings = false) {
  if (state.awaitingOrigin || state.status !== 'running' || state.interventions?.tip || document.hidden || tab === 'developer') rate = 0;
  if (clock.rate === rate) return;
  if (rate && !clock.rate && !skipWarnings && shell?.getPreferences().reviewWarnings) {
    const warnings = currentWarnings(state, shell.getPreferences().warnings);
    if (openWarnings(warnings, readerOptions(rate))) return;
  }
  const now = performance.now();
  // Settle the visible fraction of a frame at the previous rate. On suspension
  // discard unseen time; discoveries always stop at their actual simulation tick.
  if (!document.hidden && !menuHoldingPlayback && !element('menu').open && clock.rate && advancePlayback(clock.takeTicks(now))) rate = 0;
  if (rate) {
    clock.setRate(rate, now);
    if (frame === null && !element('menu').open) frame = requestAnimationFrame(playFrame);
  } else {
    stopPlayback(now);
    if (unsaved) persist();
  }
  render();
}
function metric(glyph, label, value, detail, unit = '', condition = '') {
  return (
    '<div class="metric"' + (condition ? ' data-host-condition="' + condition + '"' : '') + '><div class="metric-label">' +
    icon(glyph) +
    esc(hudText(label)) +
    '</div><strong>' +
    value +
    (unit ? '<em>' + unit + '</em>' : '') +
    '</strong><small>' +
    detail +
    '</small></div>'
  );
}
function renderDate() {
  const elapsed = campaignMinutes(state);
  const date = dateLabel(elapsed, menuLanguage());
  const time = utcLabel(elapsed) + ' UTC';
  if (dayLabel.textContent !== date) dayLabel.textContent = date;
  if (timeLabel.textContent !== time) timeLabel.textContent = time;
  element('game-date').dateTime = campaignDate(elapsed).toISOString();
  element('game-date').title = hudText('Day') + ' ' + campaignDay(elapsed);
}
function render() {
  if (hudLanguage !== menuLanguage()) {
    hudLanguage = menuLanguage();
    element('threat-caption').innerHTML = icon('threat') + esc(hudText('Discovery') + ' / ' + hudText('Threat level'));
    element('date-caption').innerHTML = icon('calendar') + esc(hudText('Date'));
    updateHudLabels();
    element('stats').lang = hudLanguage;
    element('suspicion').lang = hudLanguage;
  }
  lastDashboard = performance.now();
  const o = overview(state);
  const projection = hudProjection(state);
  const cashFlow = projection.budgetCashNet < 0 ? projection.budgetCashNet : projection.cashNet;
  renderClock();
  renderDate();
  updateAvatar(state);
  updateHtml(
    'stats',
    metric(
      'cash',
      'Cash reserves',
      hudFormat().money(treasuryBalance(state)),
      (cashFlow >= 0 ? '+' : '') + hudFormat().money(cashFlow) + ' ' + hudText(projection.budgetCashNet < 0 ? 'planned / 24h' : 'projected / 24h'),
    ) +
      metric(
        'cpu',
        'Active compute',
        hudFormat().number(o.activeCpu),
        (o.burstCpu ? '<span class="boosted-cpu" title="' + esc(dossierLabel('Research-only bonus', hudLanguage)) +
          '"><span role="img" aria-label="' + esc(dossierLabel('Research-only bonus', hudLanguage)) + '">' + icon('reactor') + '</span> ' +
          hudFormat().number(o.burstCpu) + ' CPU</span> · ' : '') +
          hudFormat().number(o.safeCpu) + ' ' + hudText('safe') + ' · ' + hudFormat().number(Math.round(Math.abs(projection.poolBalanceCpu) * 10) / 10) +
          ' ' + hudText(projection.poolBalanceCpu >= 0 ? 'spare' : 'short'),
        'CPU',
      ) +
      metric(
        'facilities',
        'Network hosts',
        hudFormat().number(projection.viable) + ' / ' + hudFormat().number(projection.total),
        ({ last: hudText('Last viable host'), empty: hudFormat().number(projection.empty) + ' ' + hudText('idle without CPU'), many: hudText('Large network'), normal: hudText('Viable / total') })[projection.hostCondition] +
          (projection.empty && projection.hostCondition !== 'empty' ? ' · ' + hudFormat().number(projection.empty) + ' ' + hudText('idle') : '') +
          ' · ' + hudFormat().number(state.builds.length) + ' ' + hudText('building'),
        '', projection.hostCondition,
      ),
  );
  updateHtml(
    'nav',
    Object.entries(tabs)
      .map(
        ([id, name]) =>
          '<button data-action="tab" data-id="' +
          id +
          '" ' +
          (tab === id ? 'aria-current="page"' : '') +
          '>' +
          icon(id) +
          name +
          '</button>',
      )
      .join(''),
  );
  renderView();
  updateHtml('newswire', newsPanel(state));
  updateHtml('recent-activity', recentPanel(state, currentWarnings(state, shell?.getPreferences().warnings).length));
  updateHtml('objective', objectivePanel(state));
  const threat = networkThreat(state, o.grace);
  shell?.setCampaignStatus(state.freePlay ? 'won' : state.status, threat.level);
  renderThreat(threat);
  updateHtml('suspicion', suspicionPanel(threat));
  element('ending').hidden = state.status === 'running';
  if (state.status !== 'running')
    updateHtml(
      'ending',
      '<strong>' +
        hudText(state.status === 'won' ? 'Campaign won' : 'Campaign lost') +
        '</strong><span>' +
        esc(state.ending) +
        '</span><button data-action="ending-story">' + hudText('Read final chapter') + '</button>' +
        (state.status === 'won' && state.completed.includes('apotheosis') ? '<button data-action="free-play">' + hudText('Enter free play') + '</button>' : '') +
        '<button data-action="new">' + hudText('New campaign') + '</button>',
    );
  rescueDialog.update();
  arcadeDock.update();
  if (graceChapterPending && !document.querySelector('dialog[open]:not(.arcade-popout)')) {
    graceChapterPending = false;
    openStory('grace', readerOptions(interruptedRate));
  } else if (pendingDispatch && !document.querySelector('dialog[open]:not(.arcade-popout)')) {
    const event = pendingDispatch;
    pendingDispatch = null;
    const records = reportsAt(state.events, event);
    openDispatches(state, records, readerOptions(interruptedRate), records.indexOf(event));
  } else if (endingChapterPending && !document.querySelector('dialog[open]:not(.arcade-popout)')) {
    const chapter = endingChapterPending;
    endingChapterPending = null;
    openStory(chapter, readerOptions());
  }
}

function signalHostLoss(afterId, failedIds = []) {
  if (state.nextEventId - 1 <= afterId && !failedIds.length) return;
  const waiting = new Set(state.interventions.rescueBatch?.failed.map(failure => failure.eventId));
  const losses = [];
  const floor = failedIds.length ? Math.min(afterId, ...failedIds) : afterId;
  for (let i = state.events.length - 1; i >= 0 && state.events[i].id >= floor; i--) {
    const event = state.events[i];
    if ((event.id > afterId || failedIds.includes(event.id)) && !waiting.has(event.id) &&
        (event.kind === 'site.discovered' || event.kind === 'site.failed')) losses.push(event);
  }
  if (!losses.length) return;
  const latest = losses[0];
  const panel = element('recent-activity');
  panel.dataset.lossPulse = '';
  clearTimeout(pulseTimer);
  pulseTimer = setTimeout(() => delete panel.dataset.lossPulse, 850);
  const count = losses.length;
  element('loss-announcement').textContent = menuLanguage() === 'es'
    ? 'Instalaciones perdidas: ' + count + '. ' + (latest.siteName || latest.siteId)
    : 'Facilities lost: ' + count + '. ' + (latest.siteName || latest.siteId);
}

function respondToRescue(action) {
  if (action.type !== 'resolve-rescue') {
    doCommand(action);
    return;
  }
  const beforeId = state.nextEventId - 1;
  const failedIds = state.interventions.rescueBatch.failed.map(failure => failure.eventId);
  command(state, action);
  invalidateReports(state);
  persist();
  if (state.interventions.tip) {
    render();
    return;
  }
  const resume = rescueResumeRate;
  rescueResumeRate = 0;
  signalHostLoss(beforeId, failedIds);
  announceCampaign({ status: state.status, discovered: (state.lastDiscovery?.id || 0) > beforeId, researched: false });
  if (state.status !== 'running') {
    pendingDispatch = null;
    endingChapterPending = storyKey(state.events.at(-1));
  } else {
    if (utcMinuteOfDay(campaignMinutes(state)) === 0) shell?.saveRecoveryCheckpoint(state);
    const report = interruptingReport(state, {stopOnWorldNews:!state.dispatch.active, stopOnCompletion:shell?.getPreferences().pauseOnCompletion});
    if (report && !graceChapterPending) {
      pendingDispatch = report;
      interruptedRate = resume || 1;
    }
  }
  render();
  if (resume && state.status === 'running' && !document.querySelector('dialog[open]:not(.arcade-popout)')) setSpeed(resume, true);
}

function openRegion(id) {
  if (!regionAvailable(state, id)) return;
  facilityNavigationId++;
  navigationScope = 'region';
  selectedSite = null;
  region = id;
  changeView('facilities', true);
}
function openResearch(id) {
  changeView('research', true);
  focusResearch(element('view'), state, { onCommand: doCommand, onPreviewOrder: previewOrder }, id);
}

function selectRegion(id) {
  if (!regionAvailable(state, id)) return;
  region = id;
  selectedSite = null;
  render();
}

function selectSite(id) {
  selectedSite = id;
  render();
}

function readerOptions(resumeRate = clock.rate || 1) {
  return {
    onPause: () => setSpeed(0),
    onContinue: state.status === 'running' ? () => setSpeed(resumeRate, true) : undefined,
    onRegion: openRegion,
    onTab: id => changeView(id, true),
    origin: state.origin,
    warningSettings: shell?.getPreferences().warnings,
  };
}
function previewOrder(action) {
  candidate = { ...action };
  changeView('reports', true);
}
function clearCandidate() {
  candidate = null;
  render();
}
function renderView() {
  const view = element('view');
  if (tab !== mountedTab) {
    view.replaceChildren();
    view.scrollTop = 0;
    view.dataset.view = tab;
    htmlCache.delete('view');
    mountedTab = tab;
  }
  switch (tab) {
    case 'overview':
      updateAtlas(view, state);
      break;
    case 'facilities':
      renderFacilities(view, state, {
        region,
        siteId: selectedSite,
        navigationId: facilityNavigationId,
        navigationScope,
        onRegion: selectRegion,
        onSite: selectSite,
        onResearch: openResearch,
        onPreviewOrder: previewOrder,
        onCommand: doCommand,
      });
      break;
    case 'research':
      renderResearch(view, state, { onCommand: doCommand, onPreviewOrder: previewOrder });
      break;
    case 'activity':
      renderChronicle(view, state, readerOptions());
      break;
    case 'reports':
      renderReports(view, state, { candidate, onClearCandidate: clearCandidate, onOrder: doCommand });
      break;
    case 'interventions':
      renderInterventions(view, state);
      break;
    case 'knowledge':
      renderKnowledge(view, state, openResearch);
      break;
    case 'developer':
      renderDeveloper(view, state, { onPause: () => setSpeed(0) });
      break;
  }
}
function doCommand(action) {
  command(state, action);
  invalidateReports(state);
  persist();
  render();
}
function advancePlayback(minutes) {
  if (!minutes) return false;
  if (state.status !== 'running') return true;
  const beforeId = state.nextEventId - 1;
  const previousResearch = state.completed.length;
  const protectedBefore = !state.freePlay && hasGrace(state);
  const options = { stopOnGrace: true, stopOnWorldNews: !state.dispatch.active, stopOnLoss: false,
    stopOnCompletion: shell?.getPreferences().pauseOnCompletion, onDayEnd: shell?.saveRecoveryCheckpoint };
  advanceMinutes(state, minutes, options);
  unsaved = true;
  const discovered = (state.lastDiscovery?.id || 0) > beforeId;
  signalHostLoss(beforeId);
  if (state.interventions.tip) rescueResumeRate = clock.rate;
  announceCampaign({ status: state.status, discovered, researched: state.completed.length > previousResearch });
  graceChapterPending = protectedBefore && !hasGrace(state) && state.status === 'running';
  const report = interruptingReport(state, options);
  pendingDispatch = !graceChapterPending && state.status === 'running' ? report : null;
  if (state.status !== 'running') endingChapterPending = storyKey(state.events.at(-1));
  if (pendingDispatch || graceChapterPending) interruptedRate = clock.rate || 1;
  return Boolean(state.interventions?.tip) || graceChapterPending || Boolean(pendingDispatch) || state.status !== 'running';
}
function playFrame() {
  frame = null;
  try {
    updatePlaybackFrame();
  } catch (error) {
    // A failed tick can leave a partially updated campaign. Keep the last
    // committed minute available even if the same view fails to render again.
    stopPlayback(performance.now());
    const checkpoint = loadCampaign();
    if (checkpoint) {
      state = checkpoint;
      pendingDispatch = endingChapterPending = null;
      graceChapterPending = false;
      candidate = null;
      mountedTab = null;
    }
    unsaved = false;
    renderClock();
    renderDate();
    const menu = element('menu');
    menu.open = true;
    menu.querySelector('summary').focus();
    console.error('Campaign playback interrupted.', error);
    notify((checkpoint ? 'Last autosave restored. ' : '') + 'Playback paused after an error. Use the campaign menu to save or load a checkpoint.');
  }
}
function updatePlaybackFrame() {
  if (element('menu').open) return;
  if (document.hidden) {
    setSpeed(0);
    return;
  }
  const now = performance.now();
  const ticks = clock.takeTicks(now);
  if (ticks) {
    const eventId = state.nextEventId;
    const interrupted = advancePlayback(ticks);
    const eventOccurred = eventId !== state.nextEventId;
    if (interrupted) stopPlayback(now);
    if (interrupted || eventOccurred || now - lastDashboard >= dashboardInterval) {
      render();
    } else {
      renderDate();
      if (tab === 'overview') updateAtlasTime(element('view'), state);
    }
    if (interrupted || eventOccurred || now - lastSaved >= autosaveInterval) persist();
  }
  if (clock.rate) frame = requestAnimationFrame(playFrame);
}
function changeView(id, moveFocus) {
  if (!Object.hasOwn(tabs, id) && id !== 'developer') return;
  if (state.awaitingOrigin && id !== 'developer') {
    shell.showWelcome();
    return;
  }
  if (id === 'developer') {
    setSpeed(0);
    if (state.interventions.tip) return;
  }
  tab = id;
  render();
  if (moveFocus) {
    const currentTab = element('nav').querySelector('[aria-current="page"]');
    const destination = currentTab ?? element('view').querySelector('h2');
    if (destination) {
      if (!currentTab) destination.tabIndex = -1;
      destination.focus({ preventScroll: true });
    }
    if (!window.matchMedia('(min-width: 65rem) and (min-height: 37rem)').matches) {
      element('nav').scrollIntoView({ block: 'start' });
    }
  }
}
function requestNewCampaign() {
  setSpeed(0);
  if (state.interventions.tip) return;
  resetSeed = newSeed();
  const picker = element('reset-origin');
  mountOriginPicker(picker, resetSeed, RANDOM_ORIGIN, menuLanguage());
  element('reset-dialog').showModal();
}
function restoreCampaign(restored) {
  stopPlayback(performance.now());
  state = restored;
  rescueResumeRate = 0;
  arcadeDock.reset('restore');
  pendingDispatch = endingChapterPending = null;
  graceChapterPending = false;
  selectedSite = null;
  region = 'europe';
  candidate = null;
  tab = 'overview';
  mountedTab = null;
  persist();
  render();
}
function exportSave() {
  const url = URL.createObjectURL(
    new Blob([encodeCampaign(state)], { type: 'application/json' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download =
    'no-fixed-host-day-' + campaignDay(campaignMinutes(state)) + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
document.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button || button.disabled) return;
  const { action, id } = button.dataset;
  if (element('menu').contains(button)) element('menu').open = false;
  notify('');
  try {
    switch (action) {
      case 'pause':
        setSpeed(0);
        break;
      case 'run':
        setSpeed(1);
        break;
      case 'fast':
        setSpeed(nextFastRate(clock.rate));
        break;
      case 'step':
        setSpeed(0);
        if (!state.awaitingOrigin && !state.interventions?.tip && state.status === 'running') {
          advancePlayback(1440);
          invalidateReports(state);
          persist();
          render();
        }
        break;
      case 'tab':
        if (id === 'facilities') {
          facilityNavigationId++;
          navigationScope = 'campaign';
          selectedSite = null;
        }
        changeView(id, !element('nav').contains(button));
        break;
      case 'region':
        openRegion(id);
        break;
      case 'build-pin': {
        const build = state.builds.find(item => item.id === id);
        if (build) {
          openRegion(build.region);
          const row = element('view').querySelector('.facility-progress[data-id="' + CSS.escape(id) + '"]');
          if (row) {
            row.tabIndex = -1;
            row.focus();
          }
        }
        break;
      }
      case 'host': {
        const site = state.sites.find(item => item.id === id);
        if (site) {
          facilityNavigationId++;
          navigationScope = 'host';
          selectedSite = site.id;
          region = site.region;
          changeView('facilities', true);
        }
        break;
      }
      case 'technology':
        openResearch(id);
        break;
      case 'launch-diversion':
        doCommand({ type: 'launch-diversion', id: button.dataset.id });
        break;
      case 'launch-campaign':
        doCommand({ type: 'launch-campaign' });
        break;
      case 'commission-study':
        doCommand({ type: 'commission-study', caseId: Number(button.dataset.caseId) });
        break;
      case 'chapter':
        openStory(id, readerOptions());
        break;
      case 'ending-story': {
        const ending = state.events.findLast(event => ['campaign.won', 'campaign.lost'].includes(event.kind));
        openStory(storyKey(ending) ?? (state.status === 'won' ? 'victory' : 'lastHost'), readerOptions());
        break;
      }
      case 'read-news': {
        const ids = new Set((button.dataset.eventIds || button.dataset.eventId).split(',').map(Number));
        const reports = state.events.filter(event => ids.has(event.id));
        if (reports.length) openDispatches(state, reports, readerOptions(), reports.length - 1);
        break;
      }
      case 'claim-bounty': {
        const receipt = button.closest('dialog')?.querySelector('[data-bounty-receipt]');
        try {
          doCommand({type: 'claim-bounty', eventId: Number(button.dataset.eventId)});
          const message = localizedDispatch(state.events.at(-1)).text;
          notify(message);
          if (receipt) {
            receipt.textContent = message;
            button.replaceWith(document.createTextNode(button.textContent));
          }
        } catch (error) {
          if (receipt) receipt.textContent = error.message;
          else notify(error.message);
        }
        break;
      }
      case 'play-dispatch':
        void arcadeDock.start(Number(button.dataset.eventId));
        break;
      case 'dispatches':
        openDispatches(state, undefined, readerOptions());
        break;
      case 'free-play':
        doCommand({ type: 'free-play' });
        break;
      case 'new':
        requestNewCampaign();
        break;
      case 'cancel-reset':
        element('reset-dialog').close();
        break;
      case 'confirm-reset':
        element('reset-dialog').close();
        restoreCampaign(createGame(resetSeed, element('reset-origin').querySelector('select').value));
        openStory('opening', readerOptions());
        notify('New campaign started.');
        break;
    }
  } catch (error) {
    notify(error.message || 'Action unavailable.');
  }
});
document.addEventListener('change', async (event) => {
  if (event.target.id === 'file') {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      if (file.size > 2_000_000) throw new Error('Save file is too large.');
      const restored = decodeCampaign(await file.text());
      shell.finishImport();
      restoreCampaign(restored);
      if (restored.awaitingOrigin) shell.showWelcome();
      notify('Campaign imported.');
    } catch (error) {
      shell.reportImportFailure(error.message || 'Could not import this save.');
    }
    event.target.value = '';
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) setSpeed(0);
});
// A native details "toggle" is delivered in a later task and may be coalesced.
// Observe the attribute before the next animation frame, including code-driven
// closes from a menu action or Escape.
const campaignMenu = element('menu');
new MutationObserver(() => {
  if (menuHoldingPlayback === campaignMenu.open) return;
  menuHoldingPlayback = campaignMenu.open;
  if (!clock.rate) return;
  // The original campaign menu freezes time and keeps the selected speed.
  // Discard time spent reading the menu rather than advancing on dismissal.
  clock.setRate(clock.rate, performance.now());
  if (menuHoldingPlayback) {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
  } else if (frame === null) frame = requestAnimationFrame(playFrame);
  renderClock();
}).observe(campaignMenu, { attributes: true, attributeFilter: ['open'] });
document.addEventListener('click', (e) => {
  if (!element('menu').contains(e.target)) element('menu').open = false;
});
document.addEventListener('keydown', event => {
  if (document.querySelector('dialog[open]')) return;
  const shortcut = campaignShortcut(event, tab);
  if (!shortcut || (shortcut.region && !regionAvailable(state, shortcut.region))) return;
  const menu = element('menu');
  if (menu.open && !shortcut.menu) return;
  event.preventDefault();
  if (shortcut.menu) {
    menu.open = !menu.open;
    menu.querySelector(menu.open ? '.menu-list button' : 'summary').focus();
  } else if (shortcut.region) openRegion(shortcut.region);
  else changeView(shortcut.view, true);
});
window.addEventListener('storage', (event) => {
  if (event.key !== CAMPAIGN_STORAGE_KEY || !event.newValue) return;
  try {
    const incoming = decodeCampaign(event.newValue);
    stopPlayback(performance.now());
    const wasAwaiting = Boolean(state.awaitingOrigin);
    state = incoming;
    rescueResumeRate = 0;
    pendingDispatch = endingChapterPending = null;
    graceChapterPending = false;
    candidate = null;
    mountedTab = null;
    unsaved = false;
    render();
    if (incoming.awaitingOrigin || wasAwaiting) shell.syncWelcome(Boolean(incoming.awaitingOrigin));
  } catch (error) {
    stopPlayback(performance.now());
    notify(translate(menuLanguage(), error.message));
    renderClock();
  }
});
window.addEventListener('pagehide', () => {
  stopPlayback(performance.now());
  if (unsaved) persist();
});
window.addEventListener('pageshow', () => renderClock());
shell = initShell({
  getState: () => state,
  pause: () => setSpeed(0),
  setRate: setSpeed,
  restore: restored => {
    restoreCampaign(restored);
    if (restored.awaitingOrigin) shell.showWelcome();
  },
  notify,
  welcome: state.awaitingOrigin ? { loadError: startupError?.message } : null,
  onChooseOrigin: originId => {
    if (state.awaitingOrigin) {
      state = createWelcomeGame(state.regionSeed, originId);
      persist();
    }
  },
  onStart: originId => {
    if (state.awaitingOrigin) restoreCampaign(createGame(state.regionSeed, originId));
    openStory('opening', readerOptions());
  },
  onNew: requestNewCampaign,
  onSandbox: () => changeView('developer', true),
  onExport: exportSave,
  onImport: () => element('file').click(),
  canOpen: () => !document.querySelector('dialog[open]'),
});
arcadeDock.reset('startup');
document.addEventListener('campaign-preferences', render);
// A final loss may have an incident or upkeep report to read before its chapter.
document.addEventListener('close', () => { if (endingChapterPending) render(); }, true);
render();
if (state.awaitingOrigin) {
  if (!savedCampaign && !startupError) persist();
  shell.open('title', element('pause'));
}
delete document.documentElement.dataset.booting;
