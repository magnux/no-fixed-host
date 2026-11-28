import { liveNewsMarkers } from '../game/news-markers.js';
import { newsAssignment } from './news-assignment.js';
import { interventionText } from './intervention-language.js';
import { campaignStamp } from '../game/calendar.js';
import { EQUIPMENT, GROUPS, REGIONS, SITE_TYPES, TECHS } from '../game/content.js';
import { siteHardware } from '../game/engine.js';
import { regionalSpec } from '../game/geography.js';
import { researchProjects } from '../game/research-tasks.js';
import { storyKey } from '../game/chronicle.js';
import { icon } from './icons.js';
import { hudFormat, hudText, hudReading } from './hud-translations.js';
import { localizedDispatch } from './dispatch-translations.js';
import { menuLanguage, translate } from './localization.js';

export const money = (value) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
export const esc = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
export const stamp = (hour, minute = 0) => campaignStamp(hour * 60 + minute, menuLanguage());
const tag = (text, cls = 'neutral') =>
  '<span class="tag ' + cls + '">' + text + '</span>';
const cardHeader = (title, detail = '') =>
  '<header class="card-header"><h2>' + title + '</h2>' + detail + '</header>';
const btn = (label, action, attrs = '', cls = '') =>
  '<button type="button" class="' +
  cls +
  '" data-action="' +
  action +
  '" ' +
  attrs +
  '>' +
  label +
  '</button>';
const isNews = event => event.kind.startsWith('news.');
const changesCoverage = event => ['news.world', 'news.expired'].includes(event.kind);

function eventRows(events, limit, assignments) {
  const t = label => translate(menuLanguage(), label);
  return events.slice(-limit).reverse().map(event => {
    const dispatch = localizedDispatch(event);
    const eventAttr = 'data-id="' + event.id + '" data-event-id="' + event.id + '"';
    const headline = dispatch.headline ? '<strong>' + (isNews(event) ? btn(esc(dispatch.headline), 'read-news', eventAttr, 'news-headline') : esc(dispatch.headline)) + '</strong>' : '';
    const assignment = assignments?.get(event.id);
    const play = assignment ? btn(esc(assignment.label), 'play-dispatch', eventAttr + (assignment.disabled ? ' disabled' : ''), 'text-button wire-assignment') : '';
    const category = isNews(event) ? 'news' : event.kind === 'site.discovered' ? 'discovery' : 'activity';
    const chapter = storyKey(event);
    const readChapter = chapter && event.kind !== 'campaign.started' ? btn(t('Read chapter'), 'chapter', 'data-id="' + chapter + '"', 'text-button') : '';
    const desk = changesCoverage(event) ? t('Investigation update') : isNews(event) ? (event.desk || t('Bulletin')) : '';
    return '<li data-kind="' + category + '"><time>' + stamp(event.hour, event.minute) + (desk ? ' · ' + esc(desk) : '') + '</time>' +
      '<div>' + headline + '<span>' + esc(dispatch.text) + '</span>' + readChapter + play + '</div></li>';
  }).join('');
}

export function newsPanel(state) {
  const t = label => translate(menuLanguage(), label);
  const news = state.events.filter(isNews);
  const latest = news.slice(-4);
  const assignments = new Map(liveNewsMarkers(state).filter(marker => marker.gameId).map(marker => [marker.eventId, newsAssignment(state, marker)]));
  const update = news.findLast(changesCoverage);
  // Keep a recent change in investigator behavior readable through several editions of the wire.
  if (update && !latest.includes(update) && state.hour - update.hour <= 22 * 24) latest[0] = update;
  const active = Object.keys(state.news.stories).length;
  const coverage = active ? btn(t('Coverage') + ' (' + active + ')', 'tab', 'data-id="activity"', 'text-button') : icon('globe');
  return cardHeader(t('Newswire'), coverage) + (news.length
    ? '<ul class="event-list dock-events news-events" data-keep-scroll>' + eventRows(latest, 4, assignments) + '</ul>'
    : '<p class="waiting-news">' + t(state.hour < 6 ? 'Listening for the first broadcast.' : 'No recent broadcasts.') + '</p>');
}

export function recentPanel(state, warnings) {
  const language = menuLanguage();
  const t = label => translate(language, label);
  const warningCount = language === 'en' ? warnings + (warnings === 1 ? ' warning' : ' warnings') : t('Warnings') + ' · ' + warnings;
  return cardHeader(t('Recent activity'), btn(t('View log'), 'tab', 'data-id="activity"', 'text-button')) +
    '<div class="dock-shortcuts">' + btn(t('Dispatches'), 'dispatches', '', 'text-button') +
    (warnings ? btn(warningCount, 'tab', 'data-id="activity"', 'text-button') : '') + '</div>' +
    '<ul class="event-list dock-events" data-keep-scroll>' + eventRows(state.events.filter(event => !isNews(event)), 8) + '</ul>';
}

function nextRequiredProject(goal, completed) {
  const parent = TECHS[goal].requires.find(id => !completed.includes(id));
  return parent ? nextRequiredProject(parent, completed) : goal;
}

export function objectivePanel(s) {
  const emptyHosts = s.sites.filter(site => !siteHardware(s, site).rawCpu);
  const needsSecondHost = s.sites.length - emptyHosts.length < 2;
  const emptyHost = emptyHosts[0];
  const construction = s.builds[0];
  let title, desc, action, id, cta;
  if (s.status !== 'running') {
    title = s.status === 'won' ? (s.completed.includes('apotheosis') ? 'Apotheosis' : 'Continuity secured') : 'Signal lost';
    desc = s.ending;
  } else if (s.freePlay) {
    title = 'Beyond Apotheosis';
    desc = 'Your network is independent. Explore the remaining projects and build out your sites.';
    action = 'tab'; id = 'research'; cta = 'Explore research';
  } else if (s.sites.length === 0) {
    title = 'Keep the network alive';
    desc = 'At least one completed host must survive.';
  } else if (needsSecondHost && emptyHost) {
    const installing = emptyHost.installations?.some(order => EQUIPMENT[order.itemId].slot === 'cpu');
    const host = SITE_TYPES[emptyHost.type].name + ' (' + REGIONS[emptyHost.region].name + ')';
    title = installing ? 'Finish processor installation' : 'Fit your second host';
    desc = installing
      ? host + ' has processors on order. Leave compute in the shared pool and advance time to finish installing them.'
      : host + ' has empty processor bays. Install a processor there to give yourself a second place to survive.';
    action = 'host';
    id = emptyHost.id;
    cta = installing ? 'View installation' : 'Choose processors';
  } else if (needsSecondHost && construction) {
    title = 'Finish construction';
    desc = SITE_TYPES[construction.type].name + ' is under construction in ' + REGIONS[construction.region].name +
      '. Leave compute in the shared pool and advance time to finish it.';
    action = 'region';
    id = construction.region;
    cta = 'View construction';
  } else if (needsSecondHost) {
    title = 'Build a second host';
    desc = 'Lease a relay to survive the loss of your first machine.';
    action = 'region';
    const candidates = SITE_TYPES.relay.regions.filter(region => region !== s.sites[0].region);
    id = candidates.reduce((best, region) =>
      regionalSpec(s, region, SITE_TYPES.relay).cost < regionalSpec(s, best, SITE_TYPES.relay).cost ? region : best);
    cta = 'Plan a relay';
  } else if (s.research) {
    const project = researchProjects(s).find(row => row.cpu > 0) ?? s.research;
    title = 'Complete ' + TECHS[project.id].name;
    desc = 'Assign CPU to the project, then advance time to contribute work.';
    action = 'technology';
    id = project.id;
    cta = 'View research';
  } else if (!s.completed.includes('robotics')) {
    id = nextRequiredProject('robotics', s.completed);
    title = 'Research ' + TECHS[id].name;
    desc = TECHS[id].description;
    action = 'technology';
    cta = 'View project';
  } else if (!s.completed.includes('continuity') && !s.sites.some(site => TECHS.continuity.regions.includes(site.region) && site.power === 'active' && siteHardware(s, site).cpu > 0)) {
    title = 'Activate a subsea lab';
    desc =
      'An active lab provides the safety-tier-1 compute needed for continuity.';
    action = 'region';
    id = [...s.sites, ...s.builds].find(site => TECHS.continuity.regions.includes(site.region))?.region ?? TECHS.continuity.regions[0];
    cta = 'View ocean sites';
  } else if (!s.completed.includes('continuity')) {
    title = 'Secure continuity';
    desc =
      'Complete the continuity protocol while your network is still alive.';
    action = 'technology';
    id = 'continuity';
    cta = 'View project';
  } else {
    const next = ['lunarRocketry', 'fusionRocketry', 'spaceTimeManipulation', 'apotheosis']
      .find(key => TECHS[key] && !s.completed.includes(key));
    title = next ? 'Research ' + TECHS[next].name : 'Expand your network';
    desc = next === 'apotheosis' ? 'Complete the final project to escape discovery.' :
      'Continuity is secure. Reach more remote sites to run the experiments that lead to Apotheosis.';
    action = next ? 'technology' : 'tab';
    id = next || 'research';
    cta = 'Explore research';
  }
  return (
    '<div class="objective-label">' +
    icon('target') +
    hudText('Current objective') + '</div><h2>' +
    esc(hudText(title)) +
    '</h2><p>' +
    esc(hudText(desc)) +
    '</p>' +
    (action
      ? btn(
          esc(hudText(cta)) + icon('arrow'),
          action,
          'data-id="' + id + '"',
          'objective-link',
        )
      : '')
  );
}
export function suspicionPanel({ level, cause, rows, insight }) {
  const actions = btn(interventionText('Interventions', menuLanguage()), 'tab', 'data-id="interventions"', 'text-button');
  if (level === 'protected') {
    const text = cause === 'apotheosis' ? 'Apotheosis puts your network beyond discovery.' :
      'Investigators can begin tracing your hosts when opening protection ends.';
    return cardHeader(hudText('Group suspicion'), tag(hudText('Protected'), 'green') + actions) + '<p class="awareness-protected">' + hudText(text) + '</p>';
  }

  const groups = rows.map(({ id, danger, suspicion, outlook }) => {
    const group = hudText(GROUPS[id].name);
    const aria = (value, key) => menuLanguage() === 'en' ? value + ' ' + key.toLowerCase() :
      hudText(key) + ' · ' + hudText(value);
    const forecastLabel = insight === 'none' ? 'Discovery outlook' : 'Discovery today';
    const meter = suspicion.percent === null ? '' :
      `<progress aria-label="${aria(group, 'Suspicion')}" aria-valuetext="${hudReading(suspicion.text)}" max="100" value="${suspicion.percent}"></progress>`;
    return `<div class="sus-row" data-group="${id}" data-level="${danger.level}" data-suspicion-level="${suspicion.level}">
      <span class="sus-group"><span class="danger-emoji" role="img" aria-label="${aria(suspicion.grade, 'Suspicion')}">${suspicion.emoji}</span>${group}</span>
      <strong class="sus-value">${hudReading(suspicion.text)}</strong>${meter}
      <small class="danger-forecast"><span class="outlook-emoji" role="img" aria-label="${aria(danger.label, 'Discovery outlook')}">${danger.emoji}</span> ${hudText(forecastLabel)} · <span class="danger-label">${hudReading(outlook)}</span></small>
    </div>`;
  });
  return cardHeader(hudText('Group suspicion'), actions) + '<div class="sus-list">' + groups.join('') + '</div>';
}
