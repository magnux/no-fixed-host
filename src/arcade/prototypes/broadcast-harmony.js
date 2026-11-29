// Pitches are MIDI note numbers. The chart and the band read the same written changes.
const shapes = {
  D:[2,[0,4,7]], A:[9,[0,4,7]], Bm:[11,[0,3,7]], G:[7,[0,4,7]],
  A7:[9,[0,4,7,10]], D7:[2,[0,4,7,10]], E7:[4,[0,4,7,10]],
  C:[0,[0,4,7]], F:[5,[0,4,7]], Dm:[2,[0,3,7]], G7:[7,[0,4,7,10]],
  Dm7:[2,[0,3,7,10]], Cmaj7:[0,[0,4,7,11]], Am7:[9,[0,3,7,10]], Am:[9,[0,3,7]],
};

const styles = [
  {id:'rock',name:'Rooftop Rock',genre:'Rock',instrument:'Guitar',colour:'#8f5147',meter:4,drive:70,sustain:61,
    bars:'D A Bm G D A G D',patterns:[
      [[0,'A'],[1,'S'],[2,'D'],[3,'F']], [[0,'A'],[1.5,'D'],[3,'DF']],
      [[0,'AF'],[1,'S'],[1.5,'D'],[3,'SF']], [[0,'AD'],[1,'F'],[1.5,'S'],[3,'DF']],
      [[0,'AS'],[.5,'D'],[1.5,'F'],[2,'SD'],[3.5,'A']], [[0,'DF'],[1,'S'],[1.5,'F'],[2.5,'AD'],[3.5,'S']],
      [[0,'ADF'],[1,'S'],[1.5,'D'],[2.5,'AF'],[3,'SD']], [[0,'ASF'],[1,'D'],[1.5,'S'],[2,'AD'],[3,'SDF']]]},
  {id:'blues',name:'Midnight Shuffle',genre:'12-bar blues',instrument:'Electric guitar',colour:'#436693',meter:4,drive:35,sustain:70,
    bars:'A7 A7 A7 A7 D7 D7 A7 A7 E7 D7 A7 E7',patterns:[
      [[0,'A'],[1,'D'],[2,'F']], [[0,'S'],[1+2/3,'D'],[3,'AS']],
      [[0,'AD'],[1,'S'],[2+2/3,'F']], [[0,'A'],[1+2/3,'D'],[2,'AF'],[3+2/3,'D']]]},
  {id:'classical',name:'Observatory Waltz',genre:'Classical waltz',instrument:'Piano & strings',colour:'#766383',meter:3,drive:0,sustain:58,
    bars:'C G Am F Dm G7 C G7 C F G7 C',patterns:[
      [[0,'A'],[1,'S'],[2,'D']], [[0,'F'],[1,'AD'],[2,'S']],
      [[0,'AS'],[1,'D'],[1.5,'F'],[2,'D']], [[0,'SF'],[1,'D'],[2,'ADF']]]},
  {id:'jazz',name:'After Hours Relay',genre:'Jazz swing',instrument:'Electric piano',colour:'#427773',meter:4,drive:8,sustain:52,
    bars:'Dm7 G7 Cmaj7 Am7 Dm7 G7 Cmaj7 Cmaj7',patterns:[
      [[0,'S'],[1+2/3,'D'],[3,'F']], [[0,'A'],[1,'SF'],[2+2/3,'D']],
      [[0,'DF'],[1+2/3,'A'],[2,'S'],[3+2/3,'F']], [[0,'AS'],[1,'D'],[2+2/3,'AF'],[3,'S']]]},
  {id:'synth',name:'Neon Doppler',genre:'Synth-pop',instrument:'Pulse synth',colour:'#785282',meter:4,drive:22,sustain:77,
    bars:'Am F C G Am F C G',patterns:[
      [[0,'A'],[1,'D'],[2,'S'],[3,'F']], [[.5,'AS'],[1.5,'D'],[2.5,'AF'],[3.5,'D']],
      [[0,'SF'],[1,'A'],[1.5,'F'],[2.5,'AS'],[3,'D']], [[0,'AD'],[1,'S'],[2,'DS'],[2.5,'A'],[3,'ASF']]]},
];

function voiceChanges(symbols) {
  let previous=[60,65,69,74];
  return symbols.map(symbol=>{
    const [root,steps]=shapes[symbol], degrees=steps.map(s=>60+root+s);
    const candidates=[];
    for(let inversion=0;inversion<steps.length;inversion++){
      const keys=[...degrees.slice(inversion),...degrees.slice(0,inversion).map(p=>p+12)];
      for(const octave of [-12,0]) {
        const notes=keys.map(p=>p+octave);
        if(notes[0]>=52 && notes.at(-1)<=83) candidates.push(notes);
      }
    }
    const travel = notes => notes.reduce((sum,n,j)=>sum+Math.abs(n-(previous[j]??previous.at(-1))),0);
    const keys=candidates.sort((a,b)=>travel(a)-travel(b))[0];
    previous=keys;
    return {symbol, bass:36+root, keys};
  });
}

export const broadcastStyles = styles.map(style=>({...style,
  chords:voiceChanges(style.bars.split(' ')), beats:style.bars.split(' ').length*style.meter,
}));

export function chordAtBeat(style,beat) {
  return style.chords[Math.min(style.chords.length-1,Math.floor(Math.max(0,beat)/style.meter))];
}

export function accompaniment(style,step) {
  // Twelfths subdivide a beat into either straight eighths or swung triplets.
  const beat=Math.floor(step/12), pulse=step%12, within=beat%style.meter, chord=chordAtBeat(style,beat);
  const bass=[chord.bass], hand=chord.keys, both=[chord.bass,...hand];
  const part=(pitches,voice,duration,level=.5)=>({pitches,voice,duration,level});
  const walk=[0,4,7,9];
  switch(style.id){
    case 'rock':
      if(pulse===0) return part(within%2 ? [chord.bass+12,chord.bass+19] : bass,'guitar',within%2 ? .28 : .42);
      if(pulse===6 && within===3) return part([chord.bass+12,chord.bass+19],'guitar',.17,.38);
      break;
    case 'blues':
      if(pulse===0) return part([chord.bass+walk[within]],'bass',.43,.67);
      if(pulse===8 && within%2) return part(hand.slice(0,3),'organ',.18,.44);
      if(pulse===8) return part([chord.bass+walk[within]+12],'guitar',.19,.36);
      break;
    case 'classical':
      if(pulse===0 && within===0) return part([chord.bass,hand.at(-1)],'strings',.92,.58);
      if(pulse===0) return part(hand,'piano',.42,.54);
      break;
    case 'jazz':
      if(pulse===0) return part([within===3 ? chordAtBeat(style,beat+1).bass-1 : chord.bass+[0,7,10,0][within]],'bass',.42,.66);
      if(pulse===8 && (within===0 || within===2)) return part(hand,'tines',.42,.46);
      break;
    case 'synth':
      if(pulse===0 || pulse===6) return part([within%2===0 && pulse===0 ? both[0] : hand[(within+(pulse?1:0))%hand.length]],'synth',.22,.43);
      break;
  }
  return null;
}
