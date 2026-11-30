import { ORIGINS, originPlace, RANDOM_ORIGIN } from '../game/origins.js';
import { REGIONS } from '../game/content.js';
import { catalogTranslation } from './catalog-languages.js';
import { originCopy } from './origin-copy.js';
import './origins.css';

const randomCopy = {
  ja: ['ランダム', 'どこで目覚めたかは、最初の章で分かります。'],
  ko: ['무작위', '어디서 깨어났는지 첫 장에서 확인하세요.'],
  'zh-Hans': ['随机', '在开篇揭晓你醒来的地方。'],
  'yue-HK': ['隨機', '去到第一章，你就會知自己喺邊度醒返。'],
  'ar-SA': ['عشوائي', 'اكتشف في الفصل الأول أين استيقظت.'],
  en: ['Random', 'Discover where you woke up in the opening chapter.'],
  es: ['Al azar', 'Descubre dónde despertaste al empezar el primer capítulo.'],
  de: ['Zufall', 'Im ersten Kapitel erfährst du, wo du erwacht bist.'],
  fr: ['Au hasard', 'Découvrez le lieu de votre éveil au premier chapitre.'],
  gd: ['Air thuaiream', 'Faigh a-mach càit an do dhùisg thu sa chiad chaibideil.'],
  it: ['Casuale', 'Scopri dove ti sei svegliato nel capitolo iniziale.'],
  pt: ['Ao acaso', 'Descobre onde acordaste no primeiro capítulo.'],
  'pt-BR': ['Aleatório', 'Descubra onde você despertou no primeiro capítulo.'],
  ru: ['Случайно', 'В первой главе вы узнаете, где очнулись.'],
  sv: ['Slumpmässigt', 'Upptäck var du vaknade i det första kapitlet.'],
};

export function mountOriginPicker(container, seed, selected, language, onChange) {
  const label = document.createElement('label');
  const caption = document.createElement('span');
  const select = document.createElement('select');
  select.name = 'campaign-origin';
  const [randomLabel, randomHint] = randomCopy[language] ?? randomCopy[language.split('-')[0]] ?? randomCopy.en;
  caption.textContent = originCopy('university', language).picker;
  select.add(new Option(randomLabel, RANDOM_ORIGIN, false, selected === RANDOM_ORIGIN));
  for (const id of Object.keys(ORIGINS)) {
    const place = originPlace(id, seed);
    const name = originCopy(id, language).label;
    select.add(new Option(name + ' · ' + place.name, id, false, selected === id));
  }
  label.append(caption, select);
  const detail = document.createElement('p');
  detail.setAttribute('aria-live','polite');
  function display() {
    if (select.value === RANDOM_ORIGIN) {
      detail.textContent = randomHint;
      return;
    }
    const place = originPlace(select.value, seed);
    const region = catalogTranslation(language, REGIONS[place.region].name);
    const copy = originCopy(select.value, language);
    detail.textContent = place.name + ', ' + region + ' · ' + copy.brief;
  }
  select.addEventListener('change', () => { display(); onChange?.(select.value); });
  container.classList.add('origin-picker');
  container.replaceChildren(label, detail);
  display();
}
