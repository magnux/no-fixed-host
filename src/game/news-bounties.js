import { TECHS } from './content.js';
import { geographyRoll } from './geography.js';
import { eligibleCpu, newResearchProject, researchProjects, trackResearch } from './research-tasks.js';
import { creditTreasury } from './treasury.js';
import { WORK_UNITS } from './work-order.js';

// Words come from the editorial copy. The story instance, never the translated word, owns the claim.
export const bountyStories = {
  tollTokens: { kind: 'cash', word: 'tokens', es: 'fichas' },
  skySurvey: { kind: 'research', word: 'moth', es: 'polilla' },
  'edition-4': { kind: 'cash', word: 'postage', es: 'envío' },
  'edition-6': { kind: 'research', word: 'workbench', es: 'mesa' },
  'edition-8': { kind: 'evidence', group: 'public', word: 'salt', es: 'sal' },
  'follow-investigation': { kind: 'evidence', group: 'news', word: 'oven', es: 'horno' },
  'wire-fibre': { kind: 'research', word: 'cap', es: 'tapón' },
  'wire-two-ledgers': { kind: 'cash', word: 'pallets', es: 'palés' },
  'wire-custody': { kind: 'evidence', group: 'covert', word: 'mailbox', es: 'buzón' },
  'wire-lunar-bill': { kind: 'cash', word: 'receipt', es: 'recibo' },
  'field-moon': { kind: 'cash', word: 'glove', es: 'guante' },
};
export function bountyFor(event) {
  return event?.kind === 'news.bulletin' && Object.hasOwn(bountyStories, event.storyId) ? bountyStories[event.storyId] : undefined;
}

export function claimNewsBounty(state, eventId, economy, log) {
  const story = state.events.find(event => event.id === eventId);
  const bounty = bountyFor(story);
  if (!bounty || story.bountyClaimed) throw new Error('This clipping has no unclaimed find.');
  const seed = geographyRoll(state.regionSeed, 'clipping/' + eventId);
  const detail = { sourceEventId: eventId, placeId: story.placeId, region: story.region, bountyType: bounty.kind };
  let text;
  if (bounty.kind === 'cash') {
    const dollars = 50 + seed % 151;
    const amount = dollars - creditTreasury(state, dollars);
    Object.assign(detail, { amount, cashFlow: amount });
    text = 'A clipping paid $' + amount + '.';
  } else if (bounty.kind === 'evidence') {
    const amount = Math.min(10, state.suspicion[bounty.group]);
    state.suspicion[bounty.group] -= amount;
    Object.assign(detail, { amount, group: bounty.group });
    // The public receipt quotes the cap, since the exact clamped amount could reveal hidden evidence.
    text = 'A correction reduced evidence by up to 0.1 percentage point.';
  } else {
    const projects = researchProjects(state);
    const supply = economy(state);
    const candidates = Object.entries(TECHS).filter(([id, tech]) => !state.completed.includes(id) && tech.work > 0 &&
      tech.requires.every(req => state.completed.includes(req)) && eligibleCpu(supply, tech) > 0 &&
      (projects.find(p => p.id === id)?.work || 0) < tech.work);
    if (!candidates.length) throw new Error('Keep this clipping until an eligible research topic opens.');
    const [id, tech] = candidates[seed % candidates.length];
    let project = projects.find(row => row.id === id);
    if (!project) { project = newResearchProject(id); trackResearch(state, project); }
    const units = Math.round(project.work * WORK_UNITS);
    const grant = Math.min(Math.floor(tech.work * WORK_UNITS / 10_000), Math.round(tech.work * WORK_UNITS) - units);
    project.work = (units + grant) / WORK_UNITS;
    Object.assign(detail, { techId: id, amount: grant / WORK_UNITS });
    text = 'A clipping contributed ' + detail.amount.toLocaleString('en-US', {maximumFractionDigits: 5}) + ' CPU-h to ' + tech.name + '.';
  }
  story.bountyClaimed = true;
  return log(state, 'campaign.bounty', text, detail);
}
