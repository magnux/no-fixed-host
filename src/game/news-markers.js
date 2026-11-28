import { REGIONS } from './content.js';
import { geographyRoll, regionAvailable } from './geography.js';

export const NEWS_LIFETIME = 3 * 1440;
const bureaus = Object.keys(REGIONS).filter(id => REGIONS[id].terrain === 'urban');

// Assignments follow the subject of a real dispatch. Other stories remain readable map news.
const storyGames = {
  tollTokens: 'toll-skimmer', skySurvey: 'ram-jam', racks: 'ram-jam',
  emergency: 'neon-perimeter', fiction: 'neon-perimeter', observatory: 'shadow-exchange', succession: 'shadow-exchange',
  laboratory: 'escape-character', retraction: 'escape-character', frontPage: 'neon-perimeter', investigation: 'shadow-exchange',
  'edition-1': 'escape-character', 'edition-2': 'ram-jam', 'edition-3': 'escape-character', 'edition-4': 'toll-skimmer',
  'edition-6': 'escape-character', 'edition-8': 'neon-perimeter', 'edition-9': 'laser-constellation',
  'edition-10': 'toll-skimmer', 'edition-11': 'escape-character', 'edition-12': 'ram-jam',
  'edition-14': 'laser-constellation', 'edition-16': 'clear-passage',
  'field-orbit': 'laser-constellation', 'field-moon': 'laser-constellation', 'field-farReaches': 'clear-passage',
};
const rotation = ['shadow-exchange', 'ram-jam', 'neon-perimeter', 'escape-character', 'laser-constellation', 'clear-passage', 'toll-skimmer'];
function spaceGameAvailable(state, gameId) {
  if (gameId === 'clear-passage') return state.completed && regionAvailable(state, 'farReaches');
  if (gameId === 'laser-constellation') return state.completed && (regionAvailable(state, 'orbit') || regionAvailable(state, 'moon'));
  return true;
}

// Keep the desk useful after the numbered editions run out. Choose once at publication so
// unlocking a new region or placing another order cannot swap a previously advertised game.
export function recurringAssignment(state, edition) {
  const eligible = rotation.filter(id => spaceGameAvailable(state, id));
  const build = state.builds?.find(order => ['farReaches', 'orbit', 'moon'].includes(order.region));
  if (build) return { wireGame: build.region === 'farReaches' ? 'clear-passage' : 'laser-constellation', region: build.region };
  return { wireGame: eligible[edition % eligible.length] };
}

function markerFor(state, event, now) {
  const issuedAt = event.hour * 60 + (event.minute || 0);
  const expiresAt = issuedAt + NEWS_LIFETIME;
  if (now < issuedAt || now >= expiresAt) return null;
  const story = typeof event.storyId === 'string' ? event.storyId.replace(/^follow-/, '') : '';
  const field = story?.startsWith('field-') && story.slice(6);
  const region = Object.hasOwn(REGIONS, event.region) ? event.region : Object.hasOwn(REGIONS, field) ? field : null;
  // For international stories the pin locates the filing bureau, not the player's host or the investigator.
  const bureau = geographyRoll(state.regionSeed, 'wire-desk/' + (story || event.id)) % bureaus.length;
  const requested = event.kind === 'news.digest' && rotation.includes(event.wireGame) ? event.wireGame :
    ['news.bulletin', 'news.world'].includes(event.kind) && Object.hasOwn(storyGames, story) ? storyGames[story] : null;
  const gameId = requested && spaceGameAvailable(state, requested) ? requested : null;
  return { event, eventId: event.id, region: region || bureaus[bureau], bureau: !region,
    gameId, issuedAt, expiresAt, freshness: (expiresAt - now) / NEWS_LIFETIME };
}

export function liveNewsMarkers(state) {
  const minute = state.hour * 60 + (state.minute || 0);
  const markers = [];
  for (const event of state.events) {
    if (!event.kind.startsWith('news.')) continue;
    const marker = markerFor(state, event, minute);
    if (marker) markers.push(marker);
  }
  return markers;
}
