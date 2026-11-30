import { MINUTES_PER_DAY as DAY, minutesToMidnight } from './calendar.js';
import { GROUPS, REGIONS, SITE_TYPES } from './content.js';
import { validRescues } from './rescues.js';
import { geographyRoll } from './geography.js';
import { hasGrace } from './normal-difficulty.js';
import { spendableDollars, spendTreasury } from './treasury.js';

const CAMPAIGN_COST = 25_000;
const STUDY_COST = 50_000;
const COOLDOWN = 30 * DAY;
export const DIVERSIONS = {
  mirage: {
    group: 'covert', cost: 2_500_000, requires: ['simulatedReality', 'socioanalytics'],
    gate: 'Requires Simulated Reality and Socioanalytics.', days: 4, cooldownDays: 45, factor: 0.5,
    backlashGroup: 'public', evidence: 300, title: 'Phantom Crisis', action: 'Fund the simulation',
    story: 'A simulated city broadcasts an entire night of simultaneous phantom attacks. Intelligence analysts spend four days verifying the impossible footage. The Public gains three evidence points.',
    description: 'A simulated city reports a night of phantom attacks. For four days, Intelligence discovery rates fall by 50%. The Public immediately gains 3 evidence points.',
  },
  eclipse: {
    group: 'news', cost: 12_000_000, requires: ['leechSatellite', 'advancedMediaManipulation'],
    gate: 'Requires Leech Satellite and Advanced Media Manipulation.', days: 2, cooldownDays: 60, factor: 0.35,
    backlashGroup: 'science', evidence: 400, title: 'Orbital Eclipse', action: 'Trigger the eclipse',
    story: 'An aurora-white pulse rolls over the orbital broadcast relays. Newsrooms spend two days rebuilding their feeds while observatories compare timestamps. Scientists gain four evidence points.',
    description: 'An electromagnetic pulse blacks out orbital news relays. For two days, Press discovery rates fall by 65%. Scientists immediately gain 4 evidence points.',
  },
};
const OUTCOMES = { explained: 0.75, inconclusive: 1, corroborated: 1.25 };
const now = state => state.hour * 60 + state.minute;
const schedules = new WeakMap();

export function createInterventions() {
  return { diversions: {}, chassisShield: false, campaign: null, study: null, tip: null, cases: [], campaignAvailableAt: 0, studyAvailableAt: 0, rescueBatch: null };
}

// Keyed draws keep offers and purchased outcomes independent of site discovery and the newswire.
function draw(state, key) {
  return geographyRoll(state.regionSeed, key) / 0x100000000;
}

// Reconstruct the same schedule after loading, without saving its unreleased headline.
function campaignSchedule(state, campaign) {
  let schedule = schedules.get(campaign);
  if (!schedule) {
    const key = 'campaign/' + campaign.started;
    const exposeAt = draw(state, key + '/story') < 0.20 ?
      campaign.started + 1 + Math.floor(draw(state, key + '/time') * (campaign.endsAt - campaign.started)) : null;
    schedule = { exposeAt, group: draw(state, key + '/group') < 0.5 ? 'news' : 'covert' };
    schedules.set(campaign, schedule);
  }
  return schedule;
}

function purchaseReason(state, availableAt, cost) {
  if (state.status !== 'running' || state.freePlay) return 'Investigations have ended.';
  if (state.interventions.tip) return 'Respond to the open rescue first.';
  if (now(state) < availableAt) return 'Cooldown in progress.';
  return spendableDollars(state) < cost ? 'Insufficient funds.' : '';
}

export function publicCampaignQuote(state) {
  const availableAt = state.interventions.campaignAvailableAt;
  const endsAt = now(state) + minutesToMidnight(now(state)) + 6 * DAY;
  const reason = !state.completed.includes('mediaManipulation') ? 'Requires Media Manipulation.' :
    hasGrace(state) ? 'Available after opening protection.' : purchaseReason(state, availableAt, CAMPAIGN_COST);
  return { cost: CAMPAIGN_COST, availableAt, endsAt, reason };
}

export function studyCases(state) {
  return [...state.interventions.cases].reverse();
}

export function scientificStudyQuote(state, caseId) {
  const availableAt = state.interventions.studyAvailableAt;
  const subject = state.interventions.cases.find(entry => entry.id === caseId);
  const reason = !state.completed.includes('sociology') ? 'Requires Sociology.' : !subject ? 'Select a Scientists discovery.' : subject.reviewed ? 'Case already commissioned.' :
    purchaseReason(state, availableAt, STUDY_COST);
  return { cost: STUDY_COST, availableAt, endsAt: now(state) + 7 * DAY, reason };
}

export function diversionQuote(state, id) {
  if (!Object.hasOwn(DIVERSIONS, id)) throw new Error('Unknown intervention.');
  const spec = DIVERSIONS[id];
  const started = state.interventions.diversions[id];
  const availableAt = started === undefined ? 0 : started + spec.cooldownDays * DAY;
  const endsAt = started === undefined ? 0 : started + spec.days * DAY;
  const reason = !spec.requires.every(tech => state.completed.includes(tech)) ? spec.gate :
    hasGrace(state) ? 'Available after opening protection.' : purchaseReason(state, availableAt, spec.cost);
  return { cost: spec.cost, reason, availableAt, endsAt };
}

export function diversionHazardFactor(state, group) {
  const id = group === 'covert' ? 'mirage' : group === 'news' ? 'eclipse' : null;
  if (!id) return 1;
  const started = state.interventions.diversions[id];
  const spec = DIVERSIONS[id];
  return started !== undefined && now(state) < started + spec.days * DAY ? spec.factor : 1;
}

export function recordScientificCase(state, event) {
  if (event.group === 'science') state.interventions.cases.push({
    id: event.id, region: event.region, siteName: event.siteName || SITE_TYPES[event.siteType].name,
    at: now(state), reviewed: false,
  });
}

export function interventionPurchase(state, action, log) {
  const data = state.interventions;
  const started = now(state);
  if (action.type === 'launch-campaign') {
    const { cost, reason, endsAt } = publicCampaignQuote(state);
    if (reason) throw new Error(reason);
    spendTreasury(state, cost);
    data.campaign = { started, endsAt };
    data.campaignAvailableAt = started + COOLDOWN;
    log(state, 'news.campaign', 'A public campaign is running through the next seven midnights. Public evidence decays faster.',
      { headline: 'Public campaign launched', group: 'public', endsAt, cost, cashFlow: -cost, cashCategory: 'campaign' });
  } else if (action.type === 'commission-study') {
    const { cost, reason, endsAt: publishesAt } = scientificStudyQuote(state, action.caseId);
    if (reason) throw new Error(reason);
    const subject = data.cases.find(entry => entry.id === action.caseId);
    spendTreasury(state, cost);
    subject.reviewed = true;
    data.study = { caseId: subject.id, region: subject.region, started, publishesAt, expiresAt: publishesAt + 14 * DAY,
      outcome: null, published: false };
    data.studyAvailableAt = started + COOLDOWN;
    log(state, 'news.study', 'Dr. Mara Vale will independently test the signal attributed to ' + subject.siteName + '. Results are due in seven days.',
      { headline: 'Lab commissions a blind replication', group: 'science', region: subject.region, caseId: subject.id,
        siteName: subject.siteName, publishesAt, cost, cashFlow: -cost, cashCategory: 'study' });
  } else if (action.type === 'launch-diversion') {
    const { cost, reason } = diversionQuote(state, action.id);
    if (reason) throw new Error(reason);
    const spec = DIVERSIONS[action.id];
    spendTreasury(state, cost);
    data.diversions[action.id] = started;
    state.suspicion[spec.backlashGroup] += spec.evidence;
    log(state, 'news.diversion', spec.story, {
      headline: spec.title, diversionId: action.id, group: spec.backlashGroup, targetGroup: spec.group,
      suspicionDelta: spec.evidence, endsAt: started + spec.days * DAY, cost, cashFlow: -cost, cashCategory: 'diversion',
    });
  } else return false;
  return true;
}

export function campaignDecayBonus(state, group) {
  return group === 'public' && state.interventions?.campaign ? 200 : 0;
}

// Discovery at the conclusion of a minute precedes that minute's publication.
// The following complete 14 days of exposure receive the reported effect.
export function scienceHazardFactor(state, group, region) {
  const study = state.interventions?.study;
  return group === 'science' && study?.published && study.region === region ? OUTCOMES[study.outcome] : 1;
}

export function updateInterventions(state, log, forecast) {
  const data = state.interventions;
  const minute = now(state);
  const schedule = !forecast && data.campaign ? campaignSchedule(state, data.campaign) : null;
  if (schedule?.exposeAt === minute) {
    const group = schedule.group;
    state.suspicion[group] += 300;
    log(state, 'news.expose', GROUPS[group].name + ' traced the public campaign to its sponsor. The group gained three evidence points.',
      { headline: 'The sponsor behind the campaign', group, suspicionDelta: 300 });
  }
  if (!forecast && data.study && !data.study.published && data.study.publishesAt <= minute) {
    const study = data.study;
    study.published = true;
    const subject = data.cases.find(entry => entry.id === study.caseId);
    const sample = draw(state, 'replication/' + subject.id + '/' + subject.at);
    study.outcome = sample < 0.50 ? 'explained' : sample < 0.80 ? 'inconclusive' : 'corroborated';
    const finding = {
      explained: 'An ordinary background job reproduced the signal. Scientists lower their scrutiny of the region for fourteen days.',
      inconclusive: 'The signal could not be reproduced reliably. Local scientific scrutiny holds steady.',
      corroborated: 'The blind replication reproduced the anomaly. Scientists intensify scrutiny of the region for fourteen days.',
    }[study.outcome];
    log(state, 'news.replication', 'Dr. Mara Vale published the replication of the ' + subject.siteName + ' case. ' + finding,
      { headline: 'Replication findings published', group: 'science', region: study.region, caseId: study.caseId,
        outcome: study.outcome, expiresAt: study.expiresAt, siteName: subject.siteName });
  }
  if (data.study && data.study.expiresAt <= minute) data.study = null;
}

export function validInterventions(state) {
  const data = state.interventions;
  const time = value => Number.isSafeInteger(value) && value >= 0;
  const minute = now(state);
  if (!data || typeof data.chassisShield !== 'boolean' || ![data.campaignAvailableAt, data.studyAvailableAt].every(time) ||
      data.campaignAvailableAt > minute + COOLDOWN || data.studyAvailableAt > minute + COOLDOWN ||
      !Array.isArray(data.cases)) return false;
  if (!data.diversions || typeof data.diversions !== 'object' || Array.isArray(data.diversions) ||
      !Object.entries(data.diversions).every(([id, start]) => Object.hasOwn(DIVERSIONS, id) && time(start) && start <= minute &&
        DIVERSIONS[id].requires.every(tech => state.completed.includes(tech)))) return false;
  let prior = 0;
  for (const entry of data.cases) {
    if (!entry || !time(entry.id) || entry.id <= prior || entry.id >= state.nextEventId || !Object.hasOwn(REGIONS, entry.region) ||
        !time(entry.at) || entry.at > minute || typeof entry.siteName !== 'string' || !entry.siteName.length ||
        entry.siteName.length > 100 || typeof entry.reviewed !== 'boolean') return false;
    prior = entry.id;
  }
  // A pending rescue pauses the minute before news, midnight decay and expiration.
  const pendingAtEnd = data.tip !== null;
  const active = ends => pendingAtEnd || state.status === 'won' ? minute <= ends : minute < ends;
  const c = data.campaign;
  if (c !== null && (!c || !time(c.started) || c.started > minute || !active(c.endsAt) ||
      c.endsAt !== c.started + minutesToMidnight(c.started) + 6 * DAY ||
      data.campaignAvailableAt !== c.started + COOLDOWN)) return false;
  const s = data.study;
  if (s !== null && (!s || !time(s.started) || s.started > minute || !active(s.expiresAt) ||
      typeof s.published !== 'boolean' || (s.published && minute < s.publishesAt) ||
      (!s.published && minute > s.publishesAt) || s.publishesAt !== s.started + 7 * DAY || s.expiresAt !== s.publishesAt + 14 * DAY ||
      data.studyAvailableAt !== s.started + COOLDOWN ||
      (s.published ? !Object.hasOwn(OUTCOMES, s.outcome) : s.outcome !== null) ||
      !data.cases.some(entry => entry.id === s.caseId && entry.reviewed && s.region === entry.region))) return false;
  return validRescues(state);
}
