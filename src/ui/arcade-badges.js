import { icon, lineIcon } from './icons.js';

const categoryIcons = {
  money: icon('cash'),
  research: icon('research'),
  compute: icon('cpu'),
  concealment: icon('shield'),
  construction: lineIcon('<path d="m3 20 9-9a6 6 0 0 1 7-8l-4 4 2 2 4-4a6 6 0 0 1-7 8l-8 9z"/>'),
  rescue: lineIcon('<path d="M9 4h6v5h5v6h-5v5H9v-5H4V9h5z"/>'),
};

export const categoryIcon = category => categoryIcons[category];

export function rankLabel(rank, language) {
  return language.startsWith('es') ? 'Rango ' + rank + ' de 3' : 'Rank ' + rank + ' of 3';
}

// All three ranks occupy the same space so title text and category icons line up.
export function rankGlyph(rank) {
  const chevrons = Array.from({ length: rank }, (_, i) =>
    '<path d="M2 ' + (11 - (rank - 1) * 2.5 + i * 5) + 'l5-3.5 5 3.5"/>');
  return '<svg class="arcade-rank" viewBox="0 0 14 20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
    chevrons.join('') + '</svg>';
}
