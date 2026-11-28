import { minigames } from '../arcade/catalog.js';
import { dispatchAvailability } from '../game/engine.js';
import { menuLanguage, translate } from './localization.js';

const titles = new Map(minigames.map(game => [game.id, game.title]));

export function newsAssignment(state, marker, language = menuLanguage()) {
  if (!marker?.gameId) return null;
  const { reason } = dispatchAvailability(state, marker);
  const label = translate(language, reason === 'used' ? 'Assignment played' : reason === 'cooldown' ? 'On cooldown' :
    reason ? 'Unavailable' : 'Play');
  return { title: titles.get(marker.gameId), label: label + ' · ' + titles.get(marker.gameId), disabled: !!reason };
}
