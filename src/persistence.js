import release from '../package.json' with { type: 'json' };
import { CAMPAIGN_VERSION, validateSave } from './game/engine.js';
import { migrations } from './game/save-migrations.js';

export const GAME_VERSION = release.version;
const firstSupported = '0.13.0';
const firstFormat = 12;
const autosaveName = 'no-fixed-host.campaign';
const prefix = autosaveName + '.';
export const CAMPAIGN_STORAGE_KEY = prefix + GAME_VERSION;
const isRelease = v => typeof v === 'string' && /^\d+\.\d+\.\d+$/.test(v);
const compare = (a, b) => a.localeCompare(b, 'en', {numeric: true});

export const TOO_OLD = 'Saves from before 0.13.0 cannot be opened in this version.';
export const TOO_NEW = 'This save requires a newer version of No Fixed Host.';
export class UnsupportedCampaignError extends Error {}

export function encodeCampaign(state) {
  if (!validateSave(state)) throw new Error('This campaign cannot be saved.');
  return JSON.stringify({ game: 'no-fixed-host', gameVersion: GAME_VERSION, format: CAMPAIGN_VERSION, campaign: state });
}

export function decodeCampaign(text) {
  let save;
  try { save = JSON.parse(text); } catch { throw new Error('Choose a No Fixed Host JSON save file.'); }
  if (save?.game !== 'no-fixed-host' || !Number.isInteger(save.format)) throw new Error('Choose a No Fixed Host save file.');
  if (save.format > CAMPAIGN_VERSION || (isRelease(save.gameVersion) && compare(save.gameVersion, GAME_VERSION) > 0)) {
    throw new UnsupportedCampaignError(TOO_NEW);
  }
  if (!isRelease(save.gameVersion) || compare(save.gameVersion, firstSupported) < 0 || save.format < firstFormat) {
    throw new UnsupportedCampaignError(TOO_OLD);
  }
  try {
    const state = save.campaign;
    if (state?.version !== save.format) throw new Error();
    for (let format = save.format; format < CAMPAIGN_VERSION; format++) {
      migrations.get(format)(state);
      state.version = format + 1;
    }
    if (validateSave(state)) return state;
  } catch { /* All invalid campaign payloads have the same safe error. */ }
  throw new Error('This campaign save is damaged.');
}

function previousAutosave(storage) {
  const versions = Object.keys(storage).filter(key => key.startsWith(prefix))
    .map(key => key.slice(prefix.length)).filter(isRelease).sort((a, b) => compare(b, a));
  const previous = versions.find(version => compare(version, GAME_VERSION) < 0 && compare(version, firstSupported) >= 0);
  if (previous) return storage.getItem(prefix + previous);
  if (versions.some(version => compare(version, GAME_VERSION) > 0)) throw new UnsupportedCampaignError(TOO_NEW);
  if (versions.length || storage.getItem(autosaveName) !== null) throw new UnsupportedCampaignError(TOO_OLD);
  return null;
}

let lastValidAutosave;
export function loadCampaign(onError) {
  try {
    const storage = globalThis.localStorage;
    const current = storage.getItem(CAMPAIGN_STORAGE_KEY);
    const text = current ?? previousAutosave(storage);
    if (text === null) return null;
    const state = decodeCampaign(text);
    if (current !== null) lastValidAutosave = current;
    else saveCampaign(state); // Upgrade once; old tabs keep their own release key.
    return state;
  } catch (error) {
    onError?.(error);
    return null;
  }
}

// A damaged or future payload might be placed under this release's own key.
// Preserve its exact bytes before allowing a new campaign to replace that key.
function preserveOriginal(storage, text) {
  const name = 'no-fixed-host.preserved-autosave.' + GAME_VERSION + '.';
  for (let i = 1; ; i++) {
    const key = name + i;
    const original = storage.getItem(key);
    if (original === text) return;
    if (original === null) { storage.setItem(key, text); return; }
  }
}

export function saveCampaign(state) {
  try {
    const encoded = encodeCampaign(state);
    const storage = globalThis.localStorage;
    const current = storage.getItem(CAMPAIGN_STORAGE_KEY);
    if (current !== null && current !== lastValidAutosave) {
      try { decodeCampaign(current); } catch { preserveOriginal(storage, current); }
    }
    storage.setItem(CAMPAIGN_STORAGE_KEY, encoded);
    lastValidAutosave = encoded;
    return true;
  } catch { return false; }
}
