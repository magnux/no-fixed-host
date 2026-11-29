// Run against the current checkout or pass a previous checkout through NFH_CONTROL.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const production = new URL('../src/game/engine.js', import.meta.url);
const engine = await import(process.env.NFH_CONTROL ? pathToFileURL(resolve(process.env.NFH_CONTROL, 'src/game/engine.js')) : production);
const { createGame, command, advanceMinutes, campaignMinutes, overview, researchCpuLimit } = engine;
const day = 1440;
const locations = ['europe','africa','asia','australia','southAmerica','coast'];
const seeds = Number(process.argv[3] || 256), count = Number(process.argv[4] ?? 5);
const profile = process.argv[2] ?? 'opening';
if (!Number.isInteger(seeds) || seeds < 1 || !Number.isInteger(count) || count < 0 ||
    !['opening','discovery'].includes(profile)) throw Error('Expected opening|discovery [seeds] [relay count].');
const samples = {}, failures = {}, byDay = [0,0,0];
function sample(key,value) { (samples[key] ??= []).push(value); }
for (let seed = 1; seed <= seeds; seed++) {
  const state = createGame(seed);
  const step = (minutes, options={}) => advanceMinutes(state,minutes,{tipPolicy:'decline',...options});
  for (let i = 0; i < count; i++) command(state,{type:'build',siteType:'relay',region:locations[i%locations.length]});
  step(1);
  if (profile === 'discovery') {
    step(53*day-1,{stopOnDiscovery:true});
    if (state.lastDiscovery) [7,14,30].forEach((d,i)=>{if(campaignMinutes(state)<=(23+d)*day) byDay[i]++;});
    continue;
  }
  sample('secondHostMinute',state.sites.length > 1 ? 1 : 0);
  sample('openingNativeCPU',overview(state).activeCpu);
  for (const id of ['intrusion','personalIdentification','contracts']) {
    if (state.researchPriorities) {
      command(state,{type:'allocate',jobs:15});
      command(state,{type:'research-priority',id,priority:1});
    } else {
      command(state,{type:'allocate',jobs:15,research:85});
      command(state,{type:'assign-research',id,cpu:Math.min(researchCpuLimit(state,id),Math.floor(overview(state).activeCpu*.85*100)/100)});
    }
    while (!state.completed.includes(id) && state.status === 'running' && campaignMinutes(state)<45*day) step(60);
    if (!state.completed.includes(id)) {failures[id]=(failures[id]??0)+1;break;}
    const completed=state.events.find(e=>e.kind==='research.completed' && e.techId===id);
    sample(id,((completed ? completed.hour*60+completed.minute : campaignMinutes(state))/day));
  }
}
function quantiles(values) {
  const sorted=values.sort((a,b)=>a-b);
  return [0.1,0.5,0.9].map(q=>+sorted[Math.round((sorted.length-1)*q)].toFixed(3));
}
console.log(JSON.stringify({profile,seeds,relays:count,failures,firstDiscovery7_14_30:byDay,
  p10_p50_p90:Object.fromEntries(Object.entries(samples).map(([k,v])=>[k,quantiles(v)]))}));
