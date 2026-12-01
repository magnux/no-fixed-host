import { SITE_TYPES } from './content.js';
import { validCommercialProject } from './commercial-research.js';
import { researchProjects } from './research-tasks.js';
import { validOrderFunding, WORK_UNITS } from './work-order.js';
import { regionalSpec } from './geography.js';
import { recordCommercialFlow, validStatistics } from './report-accounting.js';
import { restoreTreasury, validTreasury } from './treasury.js';

function upgrade12(campaign) {
  if (!Array.isArray(campaign.sites) || !Array.isArray(campaign.events) || !campaign.interventions ||
      !validTreasury(campaign) || !validStatistics(campaign)) throw new Error('Invalid campaign.');

  // The old clock booked the site.online event in the commissioning minute.
  // Logs are bounded. For older sites that dropped out, construction start is
  // the oldest reliable timestamp available.
  const online = new Map(campaign.events.filter(e => e.kind === 'site.online')
    .map(e => [e.siteId, e.hour * 60 + (e.minute ?? 0)]));
  const deposits = [];
  function release(site, amount) {
    const ceiling = 7 * regionalSpec(campaign, site.region, SITE_TYPES[site.type]).upkeep;
    if (!Number.isFinite(amount) || amount < 0 || amount > ceiling) throw new Error('Invalid deposit.');
    deposits.push(amount);
  }
  if (campaign.standby !== undefined) {
    const {siteId, primaryId, reserve} = campaign.standby;
    const site = campaign.sites.find(s => s.id === siteId);
    if (!site || site.power !== 'sleep' || site.upkeepEscrow !== undefined ||
        siteId === primaryId || !campaign.sites.some(s => s.id === primaryId)) throw new Error('Invalid standby.');
    release(site, reserve);
    delete campaign.standby;
  }
  for (const site of campaign.sites) {
    site.onlineAt = online.get(site.id) ?? Math.round(site.startedAt * 60);
    if (site.upkeepEscrow !== undefined) {
      release(site, site.upkeepEscrow);
      delete site.upkeepEscrow;
    }
  }
  for (const amount of deposits) {
    const credited = amount - restoreTreasury(campaign, amount);
    recordCommercialFlow(campaign, 'standby', credited);
  }
  campaign.interventions.diversions = {};
}

const oldRobotics = { cost: 300, work: 980, hours: 72, safety: 0 };
const revisedRobotics = { cost: 60_000, work: 216_000 };

function upgrade13(campaign) {
  for (const project of researchProjects(campaign)) {
    // All research in format 13 used whole minutes.
    const minutes = Math.round(project.hours * 60);
    if (!Number.isSafeInteger(minutes) || minutes < 0 || minutes / 60 !== project.hours) {
      throw new Error('Invalid legacy research clock.');
    }
    if (project.id !== 'robotics') continue;
    const units = Math.round(project.work * WORK_UNITS);
    if (project.cashRequired !== oldRobotics.cost || project.workRequired !== oldRobotics.work ||
        !Number.isSafeInteger(units) || units < 0 || units / WORK_UNITS !== project.work ||
        !validOrderFunding(project) || !validCommercialProject(project, campaign, oldRobotics)) {
      throw new Error('Invalid legacy robotics order.');
    }
    // Credit the same shares of the new requirements. The treasury and rental
    // receipts still record the amounts actually paid and delivered.
    project.work = Math.round(units * revisedRobotics.work / oldRobotics.work) / WORK_UNITS;
    project.cashPaid = Math.round(project.cashPaid * revisedRobotics.cost / oldRobotics.cost);
    project.workRequired = revisedRobotics.work;
    project.cashRequired = revisedRobotics.cost;
  }
}

// Each step mutates only a freshly parsed copy of the previous format.
export const migrations = new Map([[12, upgrade12], [13, upgrade13]]);
