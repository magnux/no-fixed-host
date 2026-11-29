import { bountyFor } from '../game/news-bounties.js';
import { placeById } from '../game/places.js';
import { REGIONS } from '../game/content.js';
import { catalogTranslation } from './catalog-languages.js';
import { translate } from './localization.js';

const translations = {
  tollTokens: { de:'Mautmarken', fr:'jetons', gd:'bhuinn', it:'gettoni', pt:'fichas', ru:'жетоны', sv:'vägtullspolletter' },
  skySurvey: { de:'Motte', fr:'papillon de nuit', gd:'leòman', it:'falena', pt:'mariposa', ru:'бабочкой', sv:'nattfjäril' },
};
export function datelineText(event, language) {
  const place = placeById(event.placeId);
  if (!place) return '';
  const region = translate(language, catalogTranslation(language, REGIONS[place.region].name));
  return [event.bureau && translate(language, 'Filing bureau'), place.name, region].filter(Boolean).join(' · ');
}

const wordCharacter = /[\p{L}\p{M}\p{N}]/u;
function wordIndex(text, phrase) {
  let index = text.indexOf(phrase);
  while (index !== -1) {
    if (!wordCharacter.test(text[index - 1] || '') && !wordCharacter.test(text[index + phrase.length] || '')) return index;
    index = text.indexOf(phrase, index + phrase.length);
  }
  return -1;
}

export function articleHtml(event, text, language, escape) {
  const bounty = bountyFor(event);
  if (!bounty || event.bountyClaimed) return escape(text);
  const base = language.split('-')[0];
  // Editions without a translation retain the original prose. A translation such as
  // Spanish “sal” must not split the English word “salt” into two elements.
  const words = text === event.text ? [bounty.word] : [translations[event.storyId]?.[base], bounty[base], bounty.word].filter(Boolean);
  for (const word of words) {
    const index = wordIndex(text, word);
    if (index === -1) continue;
    return escape(text.slice(0,index)) + '<button type="button" class="news-keyword" data-action="claim-bounty" data-event-id="' +
      Number(event.id) + '">' + escape(word) + '</button>' + escape(text.slice(index + word.length));
  }
  return escape(text);
}
