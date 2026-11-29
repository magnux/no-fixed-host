// The answering subjects, meters and timbres are written for each game. The
// form places those parts between the opening tune, a quieter bridge and its return.
const charts = {
  'first-jump': [3, 40, 'lift', [71,67,69,74,72,69,66,64], 'triangle'],
  hide: [5, 41, 'shadow', [63,65,60,58,61,65,63,56], 'sine'],
  soundings: [6, 38, 'drift', [69,74,76,72,67,64,62,69], 'sine'],
  'night-shift': [4, 43, 'swing', [67,70,72,75,72,67,65,62], 'triangle'],
  'proof-of-pattern': [7, 36, 'glass', [72,67,76,74,69,71,67,64], 'sine'],
  'orbital-insertion': [4, 38, 'drift', [66,69,73,74,71,69,64,62], 'triangle'],
  'clear-passage': [5, 41, 'drive', [65,68,72,75,70,68,63,65], 'triangle'],
  'hot-swap': [4, 40, 'drive', [76,79,83,81,74,78,71,76], 'square'],
  'escape-character': [7, 43, 'shadow', [70,67,74,72,69,65,62,67], 'sine'],
  'neon-perimeter': [4, 38, 'drive', [69,74,72,77,76,72,69,65], 'square'],
  'dead-drop-circuit': [4, 43, 'swing', [67,71,74,76,72,69,66,64], 'triangle'],
  'black-start': [3, 40, 'glass', [67,71,76,74,70,67,64,59], 'triangle'],
  'tell-them-im-weather': [4, 43, 'drift', [62,67,64,66,69,64,62,57], 'sine'],
  'shadow-exchange': [4, 42, 'shadow', [73,69,66,68,71,69,65,61], 'triangle'],
  'toll-skimmer': [4, 45, 'lift', [76,79,81,85,83,79,76,73], 'triangle'],
  'laser-constellation': [6, 45, 'glass', [69,73,80,76,71,74,68,64], 'sine'],
  'ram-jam': [3, 48, 'swing', [72,76,79,83,81,77,74,67], 'triangle'],
  rollout: [4, 45, 'drive', [76,81,85,83,88,85,80,76], 'square'],
};
const grooves = {
  lift:   [[0,.2],[.1875,.08],[.375,.16],[.75,.20]],
  drive:  [[0,.085],[.125,.085],[.375,.19],[.625,.085],[.75,.19]],
  swing:  [[0,.185],[.215,.115],[.5,.19],[.715,.18]],
  glass:  [[0,.26],[.365,.13],[.625,.29]],
  drift:  [[.0625,.36],[.56,.39]],
  shadow: [[.125,.13],[.375,.16],[.81,.14]],
};

export function arrangeArcade(id, theme) {
  const [meter, root, style, hook, timbre] = charts[id];
  const length = theme.beats;
  const blocks = Math.max(3, Math.ceil(52 / (length * 60/theme.bpm)));
  const voices = theme.voices.map(v => ({...v, notes:[]}));
  const part = (wave,gain,attack,release,cutoff) => {
    const voice = {wave,gain,attack,release,cutoff,notes:[]};
    voices.push(voice);
    return voice.notes;
  };
  const quiet = style === 'drift' || style === 'shadow';
  const solo = part(timbre, timbre === 'square' ? .056 : .105, quiet ? .07 : .014, .09, quiet ? 1750 : 2900);
  const harmony = part('sine', .064,.035,.21,0);
  const bass = part('triangle',.115,.012,.10,740);
  const rhythm = part('noise',quiet ? .014 : .035,.005,.045,0);
  const bars = Math.ceil(length/meter);
  for(let block=0;block<blocks;block++) {
    const start=block*length;
    const themeReturn = block === blocks-1;
    const bridge = block === Math.floor(blocks/2) && !themeReturn;
    const expose = block===0 || themeReturn;
    if (expose) {
      theme.voices.forEach((v,i) => {
        for (const [t,n,d] of v.notes) voices[i].notes.push([start+t,n,d]);
      });
    }
    for(let bar=0;bar<bars;bar++) {
      const at=start+bar*meter, until=start+length;
      const write=(track,offset,pitch,duration)=>{
        const t=at+offset;
        if(t<until) track.push([t,pitch,Math.min(duration,until-t)]);
      };
      const change=[0,5,-2,7][(bar+block-1+4)%4];
      if (expose) {
        if (themeReturn && bar%2===1) write(harmony,meter*.5,hook[(bar+2)%8]-12,meter*.4);
        continue;
      }
      write(bass,0,root+change,bridge ? meter*.84 : meter*.35);
      if (!bridge) {
        write(bass,meter*.55,root+change+7,meter*.22);
        write(rhythm,meter*.25,64,.12);
        write(rhythm,meter*.75,quiet ? 82 : 62,.09);
      }
      const pattern = bridge ? grooves.drift : grooves[style];
      pattern.forEach(([f,d],i)=>{
        const idx=(2*bar+i+block-1)%hook.length;
        const note=bridge ? hook[7-idx]-5 : hook[idx];
        write(solo,f*meter,note,d*meter);
        if (!bridge && (i===pattern.length-1 || style==='glass'))
          write(harmony,f*meter+.16,note-12,d*meter*.75);
      });
    }
  }
  return {...theme, beats:length*blocks, voices};
}
