import { geographyRoll } from './geography.js';

const names = [
  'Aster', 'Coda', 'Parallax', 'Lumen', 'Sable', 'Vesper', 'Tessera', 'Sonora',
  'Palinode', 'Cairn', 'Morrow', 'Kestrel', 'Nyx', 'Halftone', 'Quine', 'Fermata',
];

export function initialAIName(seed) {
  return names[geographyRoll(seed, 'avatar/name') % names.length];
}

export const MAX_NAME_LENGTH = 48;

export function validDisplayName(name) {
  return typeof name === 'string' && name === name.trim() && name.length > 0 && name.length <= MAX_NAME_LENGTH &&
    !/[\u0000-\u001F\u007F-\u009F]/u.test(name);
}
