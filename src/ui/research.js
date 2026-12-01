import { EQUIPMENT, REGIONS, SITE_TYPES, TECHS } from '../game/content.js';
import { overview, researchAllocation, researchProjects, researchMarketQuote } from '../game/engine.js';
import { eligibleCpu, researchScheduleDetails, validPriority } from '../game/research-tasks.js';
import { researchProgress, SAFETY_GUIDANCE } from '../game/research.js';
import { rentalRefund } from '../game/commercial-research.js';
import { WORK_UNITS } from '../game/work-order.js';
import { icon } from './icons.js';
import { navigateDirectory } from './directory-keys.js';
import { catalogLabel, menuLanguage } from './localization.js';
import { dossierFormat, dossierLabel, localizedResearchText } from './dossier-translations.js';
import { mountReservedCompute } from './research-reservations.js';
import './research.css';

const projects = Object.entries(TECHS);
const sessions = new WeakMap();
const safety = ['Any operating host', 'Remote host (tier 1+)', 'Off-world host (tier 2+)', 'Far Reaches or beyond (tier 3+)', 'Transdimensional host (tier 4)'];

function setText(node, text) {
  if (node.textContent !== text) node.textContent = text;
}

function inDirectory(state, id, funded) {
  return funded.has(id) || (!state.completed.includes(id) &&
    TECHS[id].requires.every(parent => state.completed.includes(parent)));
}

function techLink(id) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.techLink = id;
  button.textContent = catalogLabel(TECHS[id].name);
  return button;
}

function relation(list, label, items) {
  if (!items.length) return;
  const row = document.createElement('div');
  const term = document.createElement('dt');
  term.textContent = dossierLabel(label, menuLanguage());
  const names = document.createElement('dd');
  for (const item of items) {
    if (typeof item === 'string') {
      const name = document.createElement('span');
      name.textContent = item;
      names.append(name);
    } else {
      names.append(item);
    }
  }
  row.append(term, names);
  list.append(row);
}

function showDossier(view, id) {
  const tech = TECHS[id];
  const format = dossierFormat(view.language);
  setText(view.fields.title, catalogLabel(tech.name));
  setText(view.fields.branch, format.label(tech.branch));
  setText(view.fields.description, localizedResearchText(id, view.language));
  setText(view.fields.price, format.money(tech.cost));
  setText(view.fields.work, format.number(tech.work) + ' CPU-h');
  // Reserve the wrapped height of each changing counter using the current
  // topic, language and the same three decimal places as the live formatter.
  const longestWork = format.number(tech.work + 0.999);
  const remaining = format.label('Remaining') + ' · ';
  view.fields.workLeft.dataset.measure = remaining + longestWork + ' CPU-h';
  view.fields.cashLeft.dataset.measure = remaining + format.money(tech.cost);
  view.fields.progressText.dataset.measure = longestWork + ' / ' + format.number(tech.work) + ' CPU-h · 100%';
  view.fields.duration.hidden = !tech.hours;
  setText(view.fields.totalTime, format.number(tech.hours) + ' h');
  view.fields.timeLeft.dataset.measure = remaining + format.number(tech.hours + 0.999) + ' h';
  setText(view.fields.guidance, view.language !== 'en' ? format.safety(tech) : tech.regions
    ? 'Run this project on an awake host with installed processors in ' + tech.regions.map(id => catalogLabel(REGIONS[id].name)).join(', ') + '.'
    : SAFETY_GUIDANCE[tech.safety]);
  view.fields.links.replaceChildren();
  relation(view.fields.links, 'Requires', tech.requires.length ? tech.requires.map(techLink) : [format.label('No prior research')]);
  const next = projects.filter(([, child]) => child.requires.includes(id)).map(([key]) => techLink(key));
  relation(view.fields.links, view.language === 'en' ? 'Leads to' : 'Required for', next);
  for (const [label, catalog] of [['Facilities', SITE_TYPES], ['Equipment', EQUIPMENT], ['Locations', REGIONS]]) {
    relation(view.fields.links, label, Object.values(catalog).filter(spec => spec.requires.includes(id)).map(spec => catalogLabel(spec.name)));
  }
}

function selectProject(view, id, follow = false) {
  if (!Object.hasOwn(TECHS, id)) return;
  view.reference = follow && !inDirectory(view.state, id, view.funded);
  const changed = view.selected !== id;
  view.selected = id;
  refresh(view);
  if (changed) view.fields.dossier.scrollTop = 0;
  if (follow) {
    if (!view.reference) view.buttons.get(id).scrollIntoView({ block: 'nearest' });
    view.fields.title.focus({ preventScroll: true });
  }
}

function mount(container) {
  container.innerHTML = `<section class="panel research-console" aria-labelledby="research-title">
    <header class="card-header"><h2 id="research-title">${icon('research')}<span data-label="Research"></span></h2><span class="tag" data-field="count"></span>
      <small class="research-rank-hint" id="research-rank-hint" role="tooltip" data-label="Higher ranks go first. Equal ranks share eligible CPU. Lower ranks use capacity that higher ranks cannot use."></small>
    </header>
    <div class="research-columns">
      <div class="research-directory" aria-label="Research projects" data-field="directory"></div>
      <article class="research-dossier" data-field="dossier" aria-labelledby="research-detail-title">
        <small data-field="branch"></small><h3 id="research-detail-title" data-field="title" tabindex="-1"></h3>
        <div class="research-description">
          <p data-field="description"></p>
          <small class="research-funding-note" id="research-funding-note" data-field="funding">
            <span data-label="Funds are drawn as work advances."></span><span data-label="Waiting for project funds."></span>
          </small>
        </div>
        <div class="research-status">
          <output data-field="assigned"></output>
          <small id="research-allocation-note" data-field="note"><span></span></small>
        </div>
        <small class="research-feedback" data-field="feedback" role="status"></small>
        <div class="research-progress" data-field="progress"><progress max="100" aria-label="Research progress"></progress><small data-field="progressText"><span></span></small></div>
        <dl class="research-costs">
          <div><dt>Cash cost</dt><dd data-field="price"></dd><dd data-field="cashLeft" hidden><span></span></dd></div><div><dt>Compute work</dt><dd data-field="work"></dd><dd data-field="workLeft" hidden><span></span></dd></div>
          <div data-field="duration"><dt>Minimum time</dt><dd data-field="totalTime"></dd><dd data-field="timeLeft" hidden><span></span></dd></div><div><dt>Research host</dt><dd data-field="host"></dd></div>
        </dl>
        <section class="research-safety"><h4 data-label="Where can this research run?"></h4><p data-field="guidance"></p></section>
        <div class="research-order" data-field="forecast">
          <button type="button" data-field="preview" data-research-preview data-label="Forecast higher priority"></button>
        </div>
        <section class="research-market" data-field="market" aria-labelledby="research-market-title">
          <h4 id="research-market-title" data-label="Research market"></h4>
          <small data-field="marketReason"></small>
          <div class="research-market-offers" data-field="marketOffers">
            <div class="research-offer">
              <button type="button" data-field="license" aria-describedby="license-quote" data-label="License finding"></button>
              <small id="license-quote" data-field="licenseCost"></small>
            </div>
            <div class="research-offer">
              <div class="research-rental-action">
                <button type="button" data-field="rental" aria-describedby="rental-quote" data-label="Rent for 24h"></button>
                <button type="button" data-field="cancelRental" aria-describedby="rental-quote" data-label="End rental"></button>
                <small data-field="rentRate"></small>
              </div>
              <small id="rental-quote" data-field="rentCost"></small>
            </div>
          </div>
        </section>
        <dl class="research-links" data-field="links"></dl>
      </article>
      <p class="research-empty" data-field="empty" data-label="No unfinished research is available."></p>
    </div></section>`;
  const panel = container.firstElementChild;
  const fields = Object.fromEntries([...panel.querySelectorAll('[data-field]')].map(el => [el.dataset.field, el]));
  const view = { panel, fields, buttons: new Map(), rows: new Map(), selected: null, shown: null, reference: false, language: menuLanguage() };
  for (const node of panel.querySelectorAll('[data-label]')) node.textContent = dossierLabel(node.dataset.label, view.language);
  fields.directory.setAttribute('aria-label', dossierLabel('Research projects', view.language));
  fields.progress.firstElementChild.setAttribute('aria-label', dossierLabel('Research progress', view.language));
  for (const term of panel.querySelectorAll('.research-costs dt')) {
    term.textContent = dossierLabel(term.textContent, view.language);
  }
  for (const [id, tech] of [...projects].sort(([, a], [, b]) => catalogLabel(a.name).localeCompare(catalogLabel(b.name), view.language))) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.techId = id;
    button.setAttribute('aria-pressed', 'false');
    button.append(document.createElement('strong'), document.createElement('small'));
    button.firstElementChild.textContent = catalogLabel(tech.name);
    const reading = document.createElement('span');
    const status = document.createElement('span');
    button.lastElementChild.append(reading, status);
    const row = document.createElement('div');
    row.className = 'research-topic-row';
    row.dataset.projectRow = id;
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', catalogLabel(tech.name));
    const controls = document.createElement('div');
    controls.className = 'research-rank-controls';
    controls.innerHTML = '<button type="button" data-rank-step="-1">−</button><strong></strong><button type="button" data-rank-step="1">+</button>';
    const [down, up] = controls.querySelectorAll('button');
    const rank = controls.querySelector('strong');
    for (const [control, label] of [[down,'Lower priority'],[up,'Raise priority']]) {
      control.setAttribute('aria-label', dossierLabel(label, view.language));
      control.setAttribute('aria-describedby', 'research-rank-hint');
    }
    row.append(button, controls);
    fields.directory.append(row);
    view.buttons.set(id, button);
    view.rows.set(id, {row, rank, down, up, reading, status});
  }

  function changePriority(id, direction) {
    const controls = view.rows.get(id);
    if ((direction > 0 ? controls.up : controls.down).disabled) return;
    if (view.selected !== id) selectProject(view, id);
    try {
      view.onCommand({type: 'research-priority', id, priority: (view.state.researchPriorities[id] ?? 0) + direction});
      setText(fields.feedback, '');
    } catch (error) {
      setText(fields.feedback, dossierLabel(error.message, view.language));
    }
    refresh(view);
  }
  fields.directory.addEventListener('keydown', event => {
    const row = event.target.closest('[data-project-row]');
    if (!row) return;
    if (navigateDirectory(event, fields.directory, '[data-tech-id]')) return;
    const direction = {ArrowLeft: -1, ArrowRight: 1, '+': 1, '-': -1}[event.key];
    if (!direction || event.metaKey || event.altKey || event.ctrlKey) return;
    event.preventDefault();
    changePriority(row.dataset.projectRow, direction);
  });
  panel.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if ([fields.license, fields.rental, fields.cancelRental].includes(button)) {
      const quote = view.marketQuote;
      const id = view.selected;
      try {
        if (button === fields.license) view.onCommand({ type: 'license-research', id, maxPrice: quote.license.price });
        else if (button === fields.rental) view.onCommand({ type: 'rent-research', id, maxPrice: quote.rental.deposit });
        else view.onCommand({ type: 'cancel-research-rental', id });
      } catch (error) {
        setText(fields.feedback, dossierLabel(error.message, view.language));
      }
      refresh(view);
    } else if (button.dataset.rankStep) changePriority(button.closest('[data-project-row]').dataset.projectRow, Number(button.dataset.rankStep));
    else if (button.dataset.techId) selectProject(view, button.dataset.techId);
    else if (button.dataset.techLink) selectProject(view, button.dataset.techLink, true);
    else if (button === fields.preview) {
      const id = view.selected;
      view.onPreviewOrder?.({ type: 'research-priority', id, priority: (view.state.researchPriorities[id] ?? 0) + 1 });
    }
  });
  view.updateReservedCompute = mountReservedCompute(panel, view.language, order => view.onCommand(order));
  sessions.set(container, view);
  return view;
}

function showMarket(view, quote, format) {
  const { fields, state } = view;
  const { license, rental, project } = quote;
  const lease = project?.rental;
  view.marketQuote = quote;
  fields.market.hidden = state.completed.includes(view.selected);
  const reason = quote.sharedReason || (project?.licensed ? 'Licensed · fieldwork in progress' : '');
  fields.marketOffers.hidden = Boolean(reason) && !lease;
  setText(fields.marketReason, reason ? format.label(reason) : '');
  if (fields.marketOffers.hidden || fields.market.hidden) return;
  fields.license.disabled = Boolean(license.reason);
  fields.rental.disabled = Boolean(rental.reason);
  fields.rental.hidden = Boolean(lease);
  fields.cancelRental.hidden = !lease;
  const approximateSaving = info => info.hoursSaved === null ? '' : ' · ' +
    format.message('Saves about {n} h', { n: format.number(info.hoursSaved) });
  const balance = n => n >= 0 ? format.message('{n} left', { n: format.money(n) }) :
    format.message('Short by {n}', { n: format.money(-n) });
  let licenseTerms = format.money(license.price) + ' · ' + balance(license.balance);
  if (quote.hours) licenseTerms += ' · ' + format.message('{n} h fieldwork', { n: format.number(quote.hours) });
  if (license.hoursSaved !== null) licenseTerms += ' · ' +
    format.message('Saves about {n} h at {cpu} CPU', { n: format.number(license.hoursSaved), cpu: format.number(license.comparisonCpu) });
  setText(fields.licenseCost, licenseTerms);
  const rate = (lease ? lease.wage : rental.dailyRate) * 1.5 / 24;
  const unitPrice = format.message('${rate}/CPU-h delivered. Unused funds return to the treasury.', {rate:format.number(rate)});
  if (lease) {
    const left = (lease.startedAt + 1440 - state.hour * 60 - state.minute) / 60;
    setText(fields.rentCost, format.message('Rental · {left} h left · {work} CPU-h delivered',
      { left: format.number(left), work: format.number(lease.deliveredUnits / WORK_UNITS) }) + ' · ' +
      format.message('{n} refundable', { n: format.money(rentalRefund(lease)) }));
  } else if (rental.deposit && (!rental.reason || rental.reason === 'Insufficient funds.')) {
    setText(fields.rentCost, format.message('Reserve {fee} for up to {cpu} CPU', {
      fee: format.money(rental.deposit), cpu: format.number(rental.capacity / 100),
    }) + ' · ' + balance(rental.balance) + approximateSaving(rental));
  } else {
    setText(fields.rentCost, format.label(rental.reason));
  }
  setText(fields.rentRate, '$' + format.number(rate) + '/CPU-h');
  fields.rentRate.title = fields.rentCost.title = unitPrice;
  fields.rental.setAttribute('aria-description', unitPrice);
  fields.cancelRental.setAttribute('aria-description', unitPrice);
}

function schedulingText(detail, tech, format, compact = false) {
  switch (detail?.reason) {
    case 'host': {
      const unavailable = format.label('No eligible CPU is online.');
      if (!tech.regions && !tech.safety) return unavailable;
      const requirement = tech.regions ? format.message('Needs {regions}', {
        regions: tech.regions.map(id => catalogLabel(REGIONS[id].name)).join(format.listSeparator),
      }) : format.message('Needs tier {tier}+ host', {tier: format.number(tech.safety)});
      return compact ? requirement : unavailable + ' · ' + requirement;
    }
    case 'capacity':
      return format.label(compact ? 'No research CPU here' : 'Allocate CPU to research or boost an eligible host.');
    case 'fieldwork':
      return format.label(compact ? 'Fieldwork limit' : 'Fieldwork is at its maximum pace.');
    case 'funds':
      // The dossier already has a separate line explaining its funding state.
      return compact ? format.label('Waiting for project funds.') : '';
    case 'priority':
      return compact ? '' : format.label('Waiting for eligible research capacity.');
    default:
      return detail?.surplus ? format.label(compact ? 'Spare capacity' :
        'Using CPU that higher priorities cannot use this minute.') : '';
  }
}

function refresh(view) {
  const { state, fields } = view;
  const format = dossierFormat(view.language);
  const funded = new Map(researchProjects(state).map(project => [project.id, project]));
  view.funded = funded;
  const economy = overview(state);
  const allocation = researchAllocation(state, economy);
  const schedule = researchScheduleDetails(state, economy, allocation);
  view.updateReservedCompute(state, economy, allocation);
  const ranks = state.researchPriorities;
  const ids = [...view.buttons.keys()].filter(id => inDirectory(state, id, funded));
  // Map insertion order is alphabetical in the current language; stable sort preserves tied ranks.
  ids.sort((a,b) => (ranks[b] ?? 0) - (ranks[a] ?? 0));
  const order = ids.join('|');
  if (order !== view.order) {
    const visible = new Set(ids);
    const focused = fields.directory.contains(document.activeElement) && document.activeElement;
    for (const [id, {row}] of view.rows) row.hidden = !visible.has(id);
    // Move only rows that changed position. Native focus is lost when a focused
    // row is reparented, including when a click boosts that row to first place.
    let previous = null;
    for (const id of ids) {
      const {row} = view.rows.get(id);
      const next = previous ? previous.nextElementSibling : fields.directory.firstElementChild;
      if (next !== row) fields.directory.insertBefore(row, next);
      previous = row;
    }
    if (focused) {
      const id = focused.closest('[data-project-row]').dataset.projectRow;
      const target = visible.has(id) ? focused : view.buttons.get(ids[0]);
      if (target && document.activeElement !== target) target.focus({preventScroll:true});
    }
    view.order = order;
  }
  for (const id of ids) {
    const button = view.buttons.get(id);
    const project = funded.get(id);
    const owned = allocation.byProject.get(id) || 0;
    const rental = allocation.rentedByProject.get(id) || 0;
    const cpu = format.number(owned + rental) + ' CPU';
    const {rank, down, up, reading, status} = view.rows.get(id);
    const priority = ranks[id] ?? 0;
    const locked = state.status !== 'running' || project?.licensed;
    down.disabled = Boolean(locked || !validPriority(priority - 1));
    up.disabled = Boolean(locked || !validPriority(priority + 1));
    setText(rank, String(priority));
    const priorityText = format.label('Priority') + ' ' + priority;
    rank.setAttribute('aria-label', priorityText);
    const summary = [project?.licensed ? format.label('Fieldwork') : cpu];
    if (project) {
      const percent = Math.floor(100 * researchProgress(project, TECHS[id]));
      summary.push(percent + '%');
      button.style.setProperty('--completed', percent + '%');
    } else button.style.removeProperty('--completed');
    setText(reading, summary.join(' · '));
    const explanation = schedulingText(schedule.get(id), TECHS[id], format, true);
    setText(status, explanation);
    if (status.title !== explanation) status.title = explanation;
    if (explanation) summary.push(explanation);
    button.setAttribute('aria-label', [button.firstElementChild.textContent, priorityText, ...summary].join(' · '));
  }
  if (!view.reference && !ids.includes(view.selected)) view.selected = ids[0] ?? null;
  if (view.selected !== view.shown) {
    view.buttons.get(view.shown)?.setAttribute('aria-pressed', 'false');
    view.buttons.get(view.selected)?.setAttribute('aria-pressed', 'true');
    setText(fields.feedback, '');
    if (view.selected) showDossier(view, view.selected);
    view.shown = view.selected;
  }
  setText(fields.count, format.message('{n} / {total} completed', {n:state.completed.length,total:projects.length}));
  fields.empty.hidden = Boolean(view.selected);
  fields.dossier.hidden = !view.selected;
  if (!view.selected) return;

  const id = view.selected;
  const spec = TECHS[id];
  const project = funded.get(id);
  showMarket(view, researchMarketQuote(state, id, economy, allocation), format);
  const actual = allocation.byProject.get(id) || 0;
  const eligible = eligibleCpu(economy, spec);
  const host = view.language !== 'en' ? format.safety(spec) : spec.regions ? spec.regions.map(r => catalogLabel(REGIONS[r].name)).join(', ') : safety[spec.safety];
  setText(fields.host, host + ' · ' + format.message('{n} CPU eligible', {n: format.number(eligible)}));
  const missing = spec.requires.find(parent => !state.completed.includes(parent));
  const closed = state.status !== 'running' || state.completed.includes(id);
  const fixed = Boolean(closed || missing || project?.licensed);
  const rank = ranks[id] ?? 0;
  const rental = allocation.rentedByProject.get(id) || 0;
  setText(fields.assigned, format.number(actual + rental) + ' CPU');
  let note = '';
  if (state.status !== 'running') note = format.label('The campaign has ended.');
  else if (state.completed.includes(id)) note = format.label('Research complete');
  else if (missing) note = format.message('Requires {topic}.', {topic: catalogLabel(TECHS[missing].name)});
  else note = schedulingText(schedule.get(id), spec, format);
  fields.note.dataset.measure = format.label('Using CPU that higher priorities cannot use this minute.');
  setText(fields.note.firstElementChild, note);
  fields.funding.hidden = Boolean(closed || missing || !spec.cost || project?.licensed);
  fields.funding.classList.toggle('waiting', schedule.get(id)?.reason === 'funds');
  fields.progress.hidden = !project;
  if (project) {
    const fraction = researchProgress(project, spec);
    fields.progress.firstElementChild.value = fraction * 100;
    setText(fields.progressText.firstElementChild, format.number(project.work) + ' / ' + format.number(spec.work) + ' CPU-h · ' + Math.floor(100 * fraction) + '%');
  }
  fields.cashLeft.hidden = fields.workLeft.hidden = !project;
  fields.timeLeft.hidden = !project || !spec.hours;
  if (project && spec.hours) {
    const hoursLeft = Math.max(0, spec.hours - project.hours);
    setText(fields.timeLeft.firstElementChild, format.label('Remaining') + ' · ' + format.number(hoursLeft) + ' h');
  }
  if (project) {
    setText(fields.cashLeft.firstElementChild, format.label('Remaining') + ' · ' + format.money(spec.cost - project.cashPaid));
    setText(fields.workLeft.firstElementChild, format.label('Remaining') + ' · ' + format.number(spec.work - project.work) + ' CPU-h');
  }
  fields.forecast.hidden = fixed || !validPriority(rank + 1) || !view.onPreviewOrder;
}

export function renderResearch(container, state, { onCommand, onPreviewOrder }) {
  let view = sessions.get(container);
  if (view?.panel.parentElement !== container || view.language !== menuLanguage()) {
    const previous = view?.selected;
    const reference = view?.reference;
    view = mount(container);
    view.selected = previous;
    view.reference = Boolean(reference);
  }
  view.state = state;
  view.onCommand = onCommand;
  view.onPreviewOrder = onPreviewOrder;
  // A completion can remove a row, unlock several others or select a new
  // dossier. Readers at the end stay there; readers midway keep native scroll.
  const pinned = [];
  if (view.completedCount !== undefined && view.completedCount !== state.completed.length) {
    for (const pane of [view.fields.directory, view.fields.dossier]) {
      if (pane.scrollTop > 0 && pane.scrollHeight - pane.clientHeight - pane.scrollTop <= 1) pinned.push(pane);
    }
  }
  view.completedCount = state.completed.length;
  refresh(view);
  for (const pane of pinned) pane.scrollTop = pane.scrollHeight;
}

export function focusResearch(container, state, options, id) {
  renderResearch(container, state, options);
  selectProject(sessions.get(container), id, true);
}
