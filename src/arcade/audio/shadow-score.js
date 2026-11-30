// Original 32-bar electric-noir cue. Each eight-bar phrase has its own harmony.
// The pickup in the reeds leaves beats two and four open for the rhythm section.
const changes = [
  [42,0],[42,0],[38,1],[37,2],[42,0],[45,1],[40,0],[37,2],
  [47,0],[47,0],[43,1],[42,2],[47,0],[50,1],[45,0],[42,2],
  [38,1],[40,0],[42,0],[42,0],[38,1],[40,0],[37,2],[37,2],
  [42,0],[42,0],[38,1],[37,2],[47,0],[43,1],[37,2],[42,0],
];
const head = [
  [[0,0,.63],[.75,3,.19],[1.5,7,.85],[3.25,6,.43]],
  [[.25,7,.44],[1,10,.66],[2,9,.31],[2.75,7,.74]],
  [[0,3,.38],[.5,2,.33],[1.5,0,1.1],[3,7,.45]],
  [[.5,5,.45],[1.25,4,.24],[2,1,1.3]],
  [[0,0,.3],[.5,3,.3],[1,7,.33],[1.75,10,.75],[3.25,9,.4]],
  [[0,7,.8],[1.5,5,.22],[2,3,1.35]],
  [[0,2,.34],[.75,5,.45],[1.5,7,.45],[2.5,9,.68]],
  [[.25,8,.31],[.75,5,.27],[1.5,1,.74],[3,0,.7]],
];

function writeScore() {
  const bass=[], reed=[], brass=[], tremolo=[], mallets=[], kick=[], snare=[];
  changes.forEach(([root,quality],bar)=>{
    const start=4*bar, verse=Math.floor(bar/8), measure=bar%8;
    const note=(part,at,pitch,duration)=>part.push([start+at,pitch,duration]);
    const minor=quality===0, third=minor?3:4, seventh=quality===1?11:10;
    const tonic=verse===1?71:66;
    const bassLine=verse===2 ? [[0,0,1.25],[1.75,7,.36],[3,12,.5]] :
      [[0,0,.46],[.75,12,.21],[1.5,7,.30],[2,0,.39],[2.75,third,.22],[3.5,measure%2?11:7,.29]];
    for (const [at,p,l] of bassLine) note(bass,at,root+p,l);
    if (verse!==2) {
      for (const [at,p,l] of head[measure]) note(reed,at,tonic+p,l);
      for (const at of (measure%2?[.5,2.5]:[1.25,3])) {
        for (const p of [third, seventh]) note(brass,at,root+12+p,.19);
      }
      for (const beat of [0,1.5,2.75]) note(kick,beat,33,.15);
      for (const beat of [1,3]) note(snare,beat,57,.12);
      if (measure===3 || measure===7) for (const beat of [3.5,3.75]) note(snare,beat,67,.07);
    } else {
      for (const [at,p,l] of [[0,0,1.35],[2.25,third,.62],[3,7,.75]]) note(reed,at,root+24+p,l);
      for (const p of [third,seventh]) note(tremolo,.25,root+12+p,2.5);
      note(kick,0,32,.21); note(snare,3,82,.075);
    }
    const arpeggio = verse===1 || verse===3 ? [0,third,7,seventh,7,third] : [7,seventh];
    arpeggio.forEach((p,i)=>note(mallets,arpeggio.length===2 ? 2.5+i*.5 : .25+i*.5,root+24+p,.2));
  });
  return {
    title:'Midnight on the Up Line', bpm:138, beats:128,
    voices:[
      {wave:'triangle',gain:.19,cutoff:900,attack:.006,release:.07,notes:bass},
      {wave:'sawtooth',gain:.072,cutoff:1550,attack:.031,release:.09,notes:reed},
      {wave:'square',gain:.047,cutoff:1300,attack:.018,release:.06,notes:brass},
      {wave:'triangle',gain:.096,attack:.25,release:.22,notes:tremolo},
      {wave:'sine',gain:.104,attack:.007,release:.15,notes:mallets},
      {wave:'sine',gain:.16,attack:.006,release:.055,notes:kick},
      {wave:'noise',gain:.052,cutoff:3600,attack:.003,release:.027,notes:snare},
    ],
    effects:{
      jump:[[0,53,69,.09,'triangle',.20]], pulse:[[0,79,43,.07,'square',.10],[.02,67,48,.065,'noise',.07]],
      pickup:[[0,71,73,.085,'triangle',.19],[.09,78,80,.11,'sine',.2]],
      damage:[[0,56,32,.14,'sawtooth',.12],[.08,51,39,.10,'noise',.14]],
      silence:[[0,74,47,.11,'triangle',.15],[.045,68,59,.065,'noise',.07]],
    },
  };
}
export const shadowScore = writeScore();
