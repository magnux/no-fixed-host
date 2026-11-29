import { advanceMinutes, command, createGame } from '../../src/game/engine.js';
import { rescueTerms } from '../../src/game/rescues.js';

// A real relay with the next positive hazard guaranteed by the campaign RNG.
// Return the minute before its discovery so Chromium exercises the live clock.
export function beforeDiscovery(route = 'loss') {
  for (let seed = 1; seed <= 256; seed++) {
    const s = createGame(seed);
    if (s.sites[0].region === 'asia') continue;
    command(s, {type:'build', region:'asia', siteType:'relay', name:'Égide'});
    advanceMinutes(s, 1);
    const relay = s.sites.find(site => site.type === 'relay');
    s.sites = [relay, ...s.sites.filter(site => site !== relay)];
    s.hour = 25 * 24;
    s.cash = 10_000;
    s.minute = 1;
    if (rescueTerms(s, relay, 'news').route !== route) continue;
    s.minute = 0;
    s.rng = 634785765;
    return s;
  }
  throw new Error('No deterministic discovery for route ' + route);
}
