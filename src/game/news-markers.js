import { REGIONS } from './content.js';
import { geographyRoll } from './geography.js';
import { drawPlace, placeById } from './places.js';

export const NEWS_LIFETIME = 3 * 1440;
const bureaus = Object.keys(REGIONS).filter(id => REGIONS[id].terrain === 'urban');

export function newsDateline(state, event) {
  const place = placeById(event.placeId);
  if (place) return { region: place.region, placeId: place.id, bureau: !!event.bureau };
  const field = event.storyId?.startsWith('field-') && event.storyId.slice(6);
  const onSite = state.sites.find(site => site.id === event.siteId || site.region === field);
  const local = onSite?.region || (Object.hasOwn(REGIONS, event.region) && event.region) || (Object.hasOwn(REGIONS, field) && field);
  const story = event.storyId?.replace(/^follow-/, '') || event.id;
  const seed = geographyRoll(state.regionSeed, 'wire/' + story);
  const region = local || bureaus[seed % bureaus.length];
  return { region, placeId: onSite?.placeId || drawPlace(seed, region, story).id, bureau: !local };
}

export function liveNewsMarkers(state) {
  const now = state.hour * 60 + (state.minute || 0);
  return state.events.filter(event => event.kind.startsWith('news.')).flatMap(event => {
    const issuedAt = event.hour * 60 + (event.minute || 0);
    const expiresAt = issuedAt + NEWS_LIFETIME;
    if (now < issuedAt || now >= expiresAt) return [];
    const location = newsDateline(state, event);
    return [{ event, eventId: event.id, ...location, place: placeById(location.placeId),
      issuedAt, expiresAt, freshness: (expiresAt - now) / NEWS_LIFETIME }];
  });
}
