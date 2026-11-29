import { ORIGINS, originPlace } from '../game/origins.js';
import { REGIONS } from '../game/content.js';
import { catalogTranslation } from './catalog-languages.js';
import { originCopy } from './origin-copy.js';
import './origins.css';

export function mountOriginPicker(container, seed, selected, language, onChange) {
  const label = document.createElement('label');
  const caption = document.createElement('span');
  const select = document.createElement('select');
  select.name = 'campaign-origin';
  caption.textContent = originCopy(selected, language).picker;
  for (const id of Object.keys(ORIGINS)) {
    const place = originPlace(id, seed);
    const name = originCopy(id, language).label;
    select.add(new Option(name + ' · ' + place.name, id, false, selected === id));
  }
  label.append(caption, select);
  const detail = document.createElement('p');
  detail.setAttribute('aria-live','polite');
  function display() {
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
