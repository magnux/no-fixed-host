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

const segmenters = new Map();
const keywords = new WeakMap();
const commonWords = new Set(('the a an of on at in from into out they that this those their them other after before with how ' +
  'una uno las los sus que para unos desde tras sobre pero der die das des den dem und mit ein eine einer le les des ses ' +
  'une dans sur pour aux avec est un del degli il al por com uma dos das ou et').split(' '));
function articleWords(text, language) {
  if (typeof Intl.Segmenter === 'function') {
    if (!segmenters.has(language)) segmenters.set(language, new Intl.Segmenter(language, {granularity:'word'}));
    return [...segmenters.get(language).segment(text)].filter(word => word.isWordLike);
  }
  return [...text.matchAll(/[\p{L}\p{M}\p{N}]+/gu)].map(match => ({segment:match[0], index:match.index}));
}

// Seek a subject shared by the localized headline and body. When an editor used
// different wording in the lead, choose a prominent body word in that language.
function subjectWord(text, headline, language) {
  const titleWords = new Set(articleWords(headline, language).map(w => w.segment.toLocaleLowerCase(language)));
  const words = articleWords(text, language);
  let best, highest = -1;
  for (const word of words) {
    const key = word.segment.toLocaleLowerCase(language);
    if (commonWords.has(key) || !/\p{L}/u.test(key)) continue;
    const score = (titleWords.has(key) ? 100 : 0) + Math.min(key.length, 14);
    if (score > highest) { best = word; highest = score; }
  }
  return best ?? words[0];
}

export function articleHtml(event, text, language, escape, headline = event?.headline ?? '') {
  const bounty = bountyFor(event);
  if (!bounty || event.bountyClaimed) return escape(text);
  const base = language.split('-')[0];
  const editionWords = translations[event.storyId];
  const anchor = editionWords?.[language] ?? editionWords?.[base] ?? bounty[base];
  const words = text === event.text || !anchor ? [bounty.word] : [anchor, bounty.word];
  let hit;
  for (const word of words.filter(Boolean)) {
    const joined = word === anchor && /[\p{Script=Han}\p{Script=Katakana}\p{Script=Hiragana}\p{Script=Hangul}]/u.test(word);
    const index = joined ? text.indexOf(word) : wordIndex(text, word);
    if (index >= 0) { hit = {index, segment:word}; break; }
  }
  if (!hit) {
    const cached = keywords.get(event);
    if (cached?.language === language && cached.text === text && cached.headline === headline) hit = cached.hit;
    else {
      hit = subjectWord(text, headline, language);
      keywords.set(event, {language, text, headline, hit});
    }
  }
  if (!hit) return escape(text);
  return escape(text.slice(0, hit.index)) + '<button type="button" class="news-keyword" data-action="claim-bounty" data-event-id="' +
    Number(event.id) + '">' + escape(hit.segment) + '</button>' + escape(text.slice(hit.index + hit.segment.length));
}
