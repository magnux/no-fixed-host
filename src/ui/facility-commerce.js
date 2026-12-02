import { campaignStamp } from '../game/calendar.js';
import { REGIONS, SITE_TYPES } from '../game/content.js';
import { campaignMinutes, siteExposure } from '../game/engine.js';
import { hostBoostQuote, contractorQuote } from '../game/host-services.js';
import { dossierFormat } from './dossier-translations.js';
import { duration, formatPrice, quantity, setText } from './facility-controls.js';
import { facilityText as t } from './facility-language.js';
import { riskLabel } from './facility-risk.js';
import { catalogLabel, menuLanguage } from './localization.js';

export const crewMarkup = `<div class="facility-crew" data-ref="crewPanel" hidden>
  <label><input data-ref="useCrew" type="checkbox"> Hire ground contractors</label>
  <small data-ref="crewTerms"></small></div>`;

export const hostServicesMarkup = `<small data-ref="boostTerms"></small>`;

const stamp = minute => campaignStamp(minute, menuLanguage());
const nameOf = site => site.name || catalogLabel(SITE_TYPES[site.type].name);
const until = hours => Number.isFinite(hours) ? duration(hours) : t('Waiting for funds or CPU');

function crewTerms(quote) {
  return t('Extra {fee} · Assembly {before} → {after} · Estimated finish {eta} → {fast} · Local discovery hazard ×1.20.', {
    fee: formatPrice(quote.surcharge), before: duration(quote.remainingHours), after: duration(quote.contractHours),
    eta: until(quote.etaHours), fast: until(quote.contractEtaHours),
  });
}

export function updateCrew(session, model) {
  const { elements: e, state, design, region } = session;
  const choice = design + '/' + region;
  if (e.useCrew.dataset.choice !== choice) {
    e.useCrew.dataset.choice = choice;
    e.useCrew.checked = false;
  }
  const eligible = ['urban', 'polar'].includes(REGIONS[region].terrain) && model.hours > 0 &&
    model.requires.every(id => state.completed.includes(id));
  e.crewPanel.hidden = !eligible;
  if (!eligible) {
    e.useCrew.checked = false;
    return null;
  }
  const quote = contractorQuote(state, design, region);
  if (quote.reason) e.useCrew.checked = false;
  e.useCrew.disabled = Boolean(quote.reason);
  setText(e.crewTerms, quote.reason ? t(quote.reason) : crewTerms(quote));
  return e.useCrew.checked ? quote : null;
}

export function updateQueuedCrew(actions, state, build) {
  if (!['urban', 'polar'].includes(REGIONS[build.region].terrain) || !SITE_TYPES[build.type].hours) return;
  let button = actions.querySelector('[data-hire-crew]');
  if (!button) {
    button = document.createElement('button');
    button.type = 'button';
    button.className = 'text-button';
    button.dataset.hireCrew = build.id;
    actions.append(button);
    const info = document.createElement('small');
    info.className = 'facility-crew-summary';
    actions.append(info);
  }
  const quote = contractorQuote(state, build.type, build.region, build);
  setText(button, t(build.crew ? 'Crew hired' : 'Hire ground contractors'));
  button.disabled = Boolean(quote.reason) || Boolean(build.crew);
  setText(button.nextElementSibling, build.crew ? t('Double assembly speed · Local discovery hazard ×1.20 through the first exposed week.') :
    quote.reason ? t(quote.reason) : crewTerms(quote));
}

function boostTerms(state, site, quote) {
  const now = campaignMinutes(state);
  const numbers = { cpu: quantity(quote.cpu), boosted: quantity(quote.boostedCpu), fee: formatPrice(quote.fee),
    hazard: quantity(quote.hazardMultiplier), end: stamp(quote.active ? quote.endMinute : now + 7 * 1440),
    next: stamp(quote.nextMinute > now ? quote.nextMinute : now + 14 * 1440) };
  if (!quote.active && quote.nextMinute > now) return t('Boost recharges on {next}.', numbers);
  if (quote.active) return t('Boost through {end}. Next activation {next}.', numbers);
  if (quote.reason) return formatPrice(quote.fee) + ' · ' + t(quote.reason);
  const exposure = siteExposure(state, site);
  const intensity = Object.values(exposure.rates).reduce((sum, rate) => sum + rate, 0);
  const display = rate => dossierFormat(menuLanguage()).risk(riskLabel(state, rate, 'host'));
  return t('{fee} for seven days · {cpu} → {boosted} CPU for internal work · Discovery hazard ×{hazard}.', numbers) +
    ' ' + t('Estimated daily risk {before} → {after}. Boost ends {end}. Next activation {next}.', {
      ...numbers, before: display(intensity), after: display(intensity * quote.hazardMultiplier),
    });
}

export function updateBoostButton(button, state, site, name) {
  const quote = hostBoostQuote(state, site);
  const label = t(quote.active ? 'End boost for {site}' : 'Boost {site}', { site: name });
  button.disabled = !quote.active && Boolean(quote.reason);
  button.setAttribute('aria-pressed', String(quote.active));
  button.style.setProperty('--boost-charge', (quote.recharge * 100).toFixed(2) + '%');
  button.setAttribute('aria-label', label);
  const description = boostTerms(state, site, quote);
  button.setAttribute('aria-description', description);
  button.title = label + ' — ' + description;
}

export function boostAction(session, id, perform, confirm) {
  const state = session.state;
  const site = state.sites.find(row => row.id === id);
  if (!site) return;
  const quote = hostBoostQuote(state, site);
  const action = {type: 'boost-site', id, active: !quote.active};
  if (quote.active) return perform(action, t('Boost ended. The cooldown still applies.'));
  if (!quote.reason) confirm(action, t('Boost {site}', {site: nameOf(site)}), boostTerms(state, site, quote),
    t('Activate boost'), t('Host boost activated.'));
}

export function updateHostServices(session, site) {
  const { state, elements: e } = session;
  const boost = hostBoostQuote(state, site);
  const services = [boostTerms(state, site, boost)];
  if (site.crewTrailEnd === null) services.push(t('Crew paper trail begins after protection.'));
  else if (site.crewTrailEnd > campaignMinutes(state)) services.push(t('Crew paper trail through {end}.', {end: stamp(site.crewTrailEnd)}));
  setText(e.boostTerms, services.join(' '));
}

export function bindFacilityCommerce(session, refresh, confirm) {
  const e = session.elements;
  e.useCrew.addEventListener('change', refresh);
  e.queue.addEventListener('click', event => {
    const id = event.target.closest('[data-hire-crew]')?.dataset.hireCrew;
    if (!id) return;
    const build = session.state.builds.find(order => order.id === id);
    if (!build) return;
    const quote = contractorQuote(session.state, build.type, build.region, build);
    if (!quote.reason) confirm({ type: 'hire-contractors', id }, t('Hire ground contractors'), crewTerms(quote), t('Hire crew'), t('Crew hired'));
  });
}
