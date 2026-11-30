import { bountyFor } from '../game/news-bounties.js';
import { placeById } from '../game/places.js';
import { REGIONS } from '../game/content.js';
import { catalogTranslation } from './catalog-languages.js';
import { translate } from './localization.js';

const translations = {
  tollTokens: { de:'Mautmarken', fr:'jetons', gd:'bhuinn', it:'gettoni', pt:'fichas', ru:'жетоны', sv:'vägtullspolletter',
    ja:'通行用トークン', ko:'통행권', 'zh-Hans':'通行代币', 'yue-HK':'路費代幣', 'ar-SA':'قسائم' },
  skySurvey: { de:'Motte', fr:'papillon de nuit', gd:'leòman', it:'falena', pt:'mariposa', ru:'бабочкой', sv:'nattfjäril',
    ja:'蛾', ko:'나방', 'zh-Hans':'飞蛾', 'yue-HK':'飛蛾', 'ar-SA':'عثّة' },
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
  const editionWords = translations[event.storyId];
  const anchor = editionWords?.[language] ?? editionWords?.[base] ?? bounty[base];
  const words = text === event.text || !anchor ? [bounty.word] : [anchor, bounty.word];
  for (const word of words) {
    // The editor chose this exact word in the translated article. It can touch an
    // adjacent ideograph or Korean particle without a space between them.
    const joined = word === anchor && /[\p{Script=Han}\p{Script=Katakana}\p{Script=Hiragana}\p{Script=Hangul}]/u.test(word);
    const index = joined ? text.indexOf(word) : wordIndex(text, word);
    if (index === -1) continue;
    return escape(text.slice(0,index)) + '<button type="button" class="news-keyword" data-action="claim-bounty" data-event-id="' +
      Number(event.id) + '">' + escape(word) + '</button>' + escape(text.slice(index + word.length));
  }
  return escape(text);
}
