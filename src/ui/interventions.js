import { campaignStamp } from '../game/calendar.js';
import { REGIONS } from '../game/content.js';
import { placeById } from '../game/places.js';
import { rescueContact } from '../game/rescues.js';
import { createArcadeRound } from '../arcade/round.js';
import { DIVERSIONS, diversionQuote, publicCampaignQuote, scientificStudyQuote, studyCases } from '../game/interventions.js';
import { spendableDollars } from '../game/treasury.js';
import { catalogLabel, menuLanguage } from './localization.js';
import { translatedGroup } from './dispatch-translations.js';
import { hudFormat } from './hud-translations.js';
import { interventionText } from './intervention-language.js';
import { icon } from './icons.js';
import './interventions.css';

const text = key => interventionText(key, menuLanguage());
const money = value => hudFormat().money(value);
const stamp = minute => campaignStamp(minute, menuLanguage());
const regionName = id => catalogLabel(REGIONS[id]?.name || id);
const mounted = new WeakMap();

function diversionCard(id, spec) {
  return `<section aria-labelledby="${id}-heading"><h3 id="${id}-heading">${icon(id === 'mirage' ? 'shield' : 'globe')}${text(spec.title)}</h3>
    <p>${text(spec.description)}</p><p class="intervention-interval" id="${id}-terms">${text(spec.gate)} ${text('Cooldown')} · ${spec.cooldownDays} ${text('days')}.</p>
    <p id="${id}-status" class="intervention-status"></p><p id="${id}-cooldown" class="intervention-status"></p>
    <div class="intervention-order"><button type="button" data-action="launch-diversion" data-id="${id}" aria-describedby="${id}-terms ${id}-status ${id}-cooldown ${id}-balance"></button><small id="${id}-balance"></small></div></section>`;
}

function mount(view) {
  const panel = document.createElement('section');
  panel.className = 'panel intervention-panel';
  panel.setAttribute('aria-labelledby', 'interventions-heading');
  panel.innerHTML = `<header class="card-header"><h2 id="interventions-heading">${text('Interventions')}</h2>
    <button type="button" data-action="tab" data-id="activity" class="text-button">${text('Activity log')}</button></header>
    <div class="intervention-cards">
      <section aria-labelledby="campaign-heading"><h3 id="campaign-heading">${icon('globe')}${text('Public campaign')}</h3>
        <p>${text('For seven nights, the nightly decay rate for remaining Public evidence rises by two percentage points (2% to 4% before Memetics).')}</p>
        <p>${text('There is a 20% chance that the Press or Intelligence traces the sponsor and gains 3 evidence points.')}</p>
        <p class="intervention-interval">${text('One launch every 30 game days.')}</p>
        <p id="campaign-status" class="intervention-status"></p><p id="campaign-cooldown" class="intervention-status"></p>
        <div class="intervention-order"><button type="button" data-action="launch-campaign" aria-describedby="campaign-status campaign-cooldown campaign-balance"></button>
        <small id="campaign-balance"></small></div></section>
      <section aria-labelledby="study-heading"><h3 id="study-heading">${icon('research')}${text('Independent study')}</h3>
        <p>${text('Commission a lab to revisit one Scientists discovery. Results arrive in seven days. Each case can be reviewed once.')}</p>
        <p>${text('For 14 days in that region, the Scientists’ discovery rate may fall 25% (50% chance), stay level (30%), or rise 25% (20%).')}</p>
        <p class="intervention-interval">${text('One commission every 30 game days.')}</p>
        <label for="study-case">${text('Case to review')}</label><select id="study-case"></select>
        <p id="study-status" class="intervention-status"></p><p id="study-cooldown" class="intervention-status"></p>
        <div class="intervention-order"><button type="button" data-action="commission-study" aria-describedby="study-status study-cooldown study-balance"></button>
        <small id="study-balance"></small></div></section>
      ${Object.entries(DIVERSIONS).map(([id,spec]) => diversionCard(id,spec)).join('')}
    </div>
    <section class="tip-rules" aria-labelledby="tip-rules-heading"><h3 id="tip-rules-heading">${text('Facility rescue')}</h3>
      <p>${text('One discovery in six opens a Hot Swap extraction. Another one in six offers a payment to the group’s contact. Paying the quote guarantees the host.')}</p>
</section>`;
  view.replaceChildren(panel);
  const saved = { panel, language: menuLanguage(), select: panel.querySelector('select'), ids: null };
  saved.select.addEventListener('change', () => refresh(saved, saved.state));
  mounted.set(view, saved);
  return saved;
}

function setLine(field, value) {
  if (field.textContent !== value) field.textContent = value;
  field.hidden = !value;
}

function refresh(v, state) {
  v.state = state;
  const {panel, select} = v;
  const now = state.hour * 60 + state.minute;
  const campaign = state.interventions?.campaign;
  const study = state.interventions?.study;
  const cases = studyCases(state).filter(item => !item.reviewed);
  const ids = cases.map(item => item.id).join(',');
  if (ids !== v.ids) {
    v.ids = ids;
    const previous = select.value;
    const options = cases.map(item => new Option(`${regionName(item.region)} · ${item.siteName} · ${stamp(item.at)}`, String(item.id)));
    select.replaceChildren(...(options.length ? options : [new Option(text('No unreviewed Scientists cases'), '')]));
    if (options.some(option => option.value === previous)) select.value = previous;
  }
  select.disabled = !cases.length;
  const selectedId = select.value ? Number(select.value) : undefined;
  const publicQuote = publicCampaignQuote(state);
  const studyQuote = scientificStudyQuote(state, selectedId);
  const outcome = { explained: 'Explained', inconclusive: 'Inconclusive', corroborated: 'Corroborated' };
  const studyStatus = !study ? '' : [regionName(study.region), study.published
    ? text(outcome[study.outcome]) + ' · ' + text('Effect ends') + ' ' + stamp(study.expiresAt)
    : text('Report due') + ' ' + stamp(study.publishesAt)].join(' · ');
  const orders = [
    ['campaign', 'launch-campaign', 'Launch campaign', publicQuote, 'Next launch', campaign ? text('Campaign ends') + ' ' + stamp(campaign.endsAt) : ''],
    ['study', 'commission-study', 'Commission study', studyQuote, 'Next commission', studyStatus],
  ];
  for (const [id, spec] of Object.entries(DIVERSIONS)) {
    const quote = diversionQuote(state, id);
    const status = quote.endsAt > now ? text('Effect ends') + ' ' + stamp(quote.endsAt) : '';
    orders.push([id, 'launch-diversion', spec.action, quote, 'Next launch', status]);
  }
  for (const [id, action, label, quote, next, status] of orders) {
    const button = panel.querySelector('#' + id + '-heading').parentElement.querySelector('[data-action="' + action + '"]');
    const labelText = text(label) + ' · ' + money(quote.cost);
    if (button.textContent !== labelText) button.textContent = labelText;
    button.disabled = Boolean(quote.reason);
    if (id === 'study') button.dataset.caseId = select.value;
    const cooling = quote.availableAt > now;
    setLine(panel.querySelector('#' + id + '-cooldown'), cooling ? text(next) + ' · ' + stamp(quote.availableAt) : '');
    const showReason = quote.reason && !cooling && quote.reason !== DIVERSIONS[id]?.gate;
    setLine(panel.querySelector('#' + id + '-status'), status || (showReason ? text(quote.reason) : ''));
    const funds = spendableDollars(state) - quote.cost;
    setLine(panel.querySelector('#' + id + '-balance'), funds >= 0 ? text('Funds after payment') + ' · ' + money(funds) : text('Insufficient funds'));
  }
}

export function renderInterventions(view, state) {
  let saved = mounted.get(view);
  if (saved?.panel.parentElement !== view || saved.language !== menuLanguage() || saved.state !== state) saved = mount(view);
  refresh(saved, state);
}

export function createRescueDialog({ getState, act, openAudio, notify }) {
  const dialog = document.getElementById('tip-dialog');
  const area = dialog.querySelector('.rescue-round'), stage = area.querySelector('.rescue-stage');
  const controls = area.querySelector('.rescue-controls'), action = dialog.querySelector('[data-action="pay-tip"]');
  const pass = dialog.querySelector('[data-action="decline-tip"]');
  let local;
  const current = () => getState().interventions.tip;
  const send = (tip, type, other = {}) => act({type, siteId:tip.siteId, at:tip.at, ...other});
  function dispose() {
    const old = local;
    local = null;
    old?.round?.dispose();
    old?.audio?.close();
    area.hidden = true;
    stage.replaceChildren();
    controls.replaceChildren();
    area.querySelector('.rescue-status').textContent = '';
    area.querySelector('.rescue-hud').textContent = '';
  }
  function settle(tip, choice, score) {
    if (tip !== current()) return;
    if (score > tip.score) send(tip, 'extraction-progress', {score});
    dispose();
    send(tip, 'resolve-rescue', {choice});
  }
  async function start(tip) {
    if (local || tip.playing) return;
    const attempt = {tip};
    local = attempt;
    action.disabled = true;
    try {
      const [game, music] = await Promise.all([import('../arcade/prototypes/hot-swap.js'), import('../arcade/audio/library.js').catch(() => null)]);
      if (current() !== tip || local !== attempt || tip.playing) return;
      send(tip, 'begin-extraction');
      attempt.audio = openAudio('hot-swap', music);
      area.hidden = false;
      stage.inert = controls.inert = false;
      const round = createArcadeRound({
        gameId:'hot-swap',
        stage, controls, hud:area.querySelector('.rescue-hud'), status:area.querySelector('.rescue-status'),
        language:menuLanguage(), seed:tip.seed, stageId:tip.stage, variant:tip.stage, audio:attempt.audio || {},
        acceptsKeys: event => area.contains(event.target), keyRoot:dialog,
        onScore: score => {
          const wholePercent = Math.floor(score * 100) / 100;
          if (tip === current() && wholePercent > tip.score) send(tip, 'extraction-progress', {score:wholePercent});
        },
        onError: () => settle(tip, 'extract'),
        finish: (_outcome, _detail, result) => settle(tip, 'extract', result.score),
      });
      attempt.round = round;
      game.default(round.api, {shieldUnlocked:getState().interventions.chassisShield});
      stage.focus({preventScroll:true});
    } catch (error) {
      if (local !== attempt) return;
      dispose();
      update();
      notify(error.message || text('Could not load the extraction.'));
    }
  }
  function update() {
    const tip = current();
    if (local && tip !== local.tip) dispose();
    if (!tip) {
      if (dialog.open) dialog.close();
      return;
    }
    const language = menuLanguage(), es = language === 'es';
    const rescue = tip.route === 'hot-swap';
    dialog.lang = language;
    dialog.dataset.route = tip.route;
    dialog.querySelector('small').textContent = text('Facility rescue') + ' · ' + stamp(tip.at);
    dialog.querySelector('h2').textContent = rescue ? text('Extraction window') : text('Unfiled report');
    dialog.querySelector('.tip-source').textContent = [tip.siteName, placeById(tip.placeId)?.name, regionName(tip.region), translatedGroup(tip.group, language)].filter(Boolean).join(' · ');
    const role = rescueContact(tip, language);
    const description = rescue ? text('Recover the core in the assigned Hot Swap stage.') + ' · ' + tip.stage :
      es ? 'Un contacto (' + role + ') se ofrece a retirar su informe.' : 'The ' + role + ' offers to withhold the report.';
    dialog.querySelector('.tip-description').textContent = description;
    dialog.querySelector('.tip-consequence').textContent = rescue ?
      text('Your progress sets the chance to save this host. A full extraction guarantees recovery and leaves three evidence points.') :
      text('Paying the quoted fee saves this host. Declining confirms the discovery.');
    action.textContent = rescue ? tip.playing ? text('Resolve extraction') + ' · ' + Math.round(tip.score * 100) + '%' : text('Play Hot Swap') :
      text('Pay contact') + ' · ' + money(tip.price);
    action.disabled = Boolean(local && !tip.playing);
    pass.textContent = text('Accept facility loss');
    pass.hidden = tip.playing;
    dialog.querySelector('.tip-balance').textContent = rescue ? '' : text('Funds after payment') + ' · ' + money(spendableDollars(getState()) - tip.price);
    if (!dialog.open) dialog.showModal();
  }
  // The game clock remains on the discovery minute until all choices in the batch are settled.
  dialog.addEventListener('cancel', event => event.preventDefault());
  dialog.addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');
    const tip = current();
    if (!button || !tip) return;
    event.stopPropagation();
    try {
      if (button === pass) settle(tip, 'decline');
      else if (button === action && tip.route === 'bribe') settle(tip, 'pay');
      else if (button === action && tip.playing) settle(tip, 'extract', local?.round?.getScore());
      else if (button === action) void start(tip);
    } catch (error) { notify(error.message); }
  });
  return { update };
}
