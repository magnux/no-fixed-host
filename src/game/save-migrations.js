import { SITE_TYPES } from './content.js';
import { initialAIName } from './identity.js';
import { validCommercialProject } from './commercial-research.js';
import { researchProjects } from './research-tasks.js';
import { researchTicksPerMinute, validOrderFunding, WORK_UNITS } from './work-order.js';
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

function repriceOrder(project, campaign, previous, revised) {
  const units = Math.round(project.work * WORK_UNITS);
  if (project.cashRequired !== previous.cost || project.workRequired !== previous.work ||
      !Number.isSafeInteger(units) || units < 0 || units / WORK_UNITS !== project.work ||
      !validOrderFunding(project) || !validCommercialProject(project, campaign, previous)) {
    throw new Error('Invalid legacy research order.');
  }
  // Carry earned shares forward. Treasury and rental receipts record actual transactions.
  project.work = Math.round(units * revised.work / previous.work) / WORK_UNITS;
  project.cashPaid = Math.round(project.cashPaid * revised.cost / previous.cost);
  project.workRequired = revised.work;
  project.cashRequired = revised.cost;
}

function upgrade13(campaign) {
  for (const project of researchProjects(campaign)) {
    // All research in format 13 used whole minutes.
    const minutes = Math.round(project.hours * 60);
    if (!Number.isSafeInteger(minutes) || minutes < 0 || minutes / 60 !== project.hours) {
      throw new Error('Invalid legacy research clock.');
    }
    if (project.id === 'robotics') repriceOrder(project, campaign, oldRobotics, revisedRobotics);
  }
}

const campaignPrices14 = new Map([
  ['contracts', { previous: { cost: 50, work: 300, hours: 24, safety: 0 }, revised: { cost: 250, work: 2_400, hours: 24 } }],
  ['continuity', { previous: { cost: 200, work: 620, hours: 72, safety: 1 }, revised: { cost: 40_000, work: 48_000, hours: 72 } }],
]);

function upgrade14(campaign) {
  for (const project of researchProjects(campaign)) {
    const prices = campaignPrices14.get(project.id);
    if (!prices) continue;
    const { previous, revised } = prices;
    const oldScale = 60 * researchTicksPerMinute(previous);
    const ticks = Math.round(project.hours * oldScale);
    if (!Number.isSafeInteger(ticks) || ticks < 0 || ticks / oldScale !== project.hours || project.hours > previous.hours) {
      throw new Error('Invalid legacy research clock.');
    }
    repriceOrder(project, campaign, previous, revised);
    // Field time is measured in fractions of a minute whose precision depends on the work target.
    const newScale = 60 * researchTicksPerMinute(revised);
    project.hours = Math.round(project.hours * newScale) / newScale;
  }
}

// Each step mutates only a freshly parsed copy of the previous format.
function upgrade15(campaign) {
  campaign.aiName = initialAIName(campaign.regionSeed);
}

// Keep an acquired host and its fitted parts. Only the unused replacement contract expires.
function upgrade16(campaign) {
  let converted = false;
  for (const site of campaign.sites) {
    if (!site.vendorCenter) continue;
    const bank = site.equipment?.cpu;
    if (converted || site.type !== 'largeWarehouse' || !campaign.frontierOperated ||
        bank?.itemId !== 'quantumComputer' || bank.count !== 64) throw new Error('Invalid purchased warehouse.');
    converted = true;
    if (site.replacementRegion) {
      const account = campaign.statistics.commercial.retainer;
      const price = 150_000_000;
      if (site.vendorReplacement || !account || account.paid - account.returned < price) throw new Error('Invalid replacement contract.');
      const credited = price - restoreTreasury(campaign, price);
      recordCommercialFlow(campaign, 'retainer', credited);
    }
    site.acquiredWarehouse = true;
    delete site.vendorCenter;
    delete site.vendorReplacement;
    delete site.replacementRegion;
    delete site.replacementPlaceId;
  }
  delete campaign.frontierOperated;
}

export const migrations = new Map([[12, upgrade12], [13, upgrade13], [14, upgrade14], [15, upgrade15], [16, upgrade16]]);
