// Scale degrees can cross the octave in either direction, including during inversion.
function pitch(tonic, mode, degree) {
  return tonic + 12 * Math.floor(degree / 7) + mode[((degree % 7) + 7) % 7];
}

const dorian = [0, 2, 3, 5, 7, 9, 10];
const lydian = [0, 2, 4, 6, 7, 9, 11];
const minor = [0, 2, 3, 5, 7, 8, 10];
const movements = [
  { title: 'Borrowed Hours', bars: 88, tonic: 50, mode: dorian, progression: [0,3,1,4,5,3,6,4],
    subject: [0,4,3,1,2,-1,0,4], attacks: [0,.75,1.5,2.75], pulse: [0,4,7,2], lead: 'triangle' },
  { title: 'The Long Receiver', bars: 80, tonic: 48, mode: lydian, progression: [0,1,5,3,0,4,2,1],
    subject: [2,4,7,6,3,2,-1,1], attacks: [.5,1.5,2.25,3.5], pulse: [0,2,5,4], lead: 'sine' },
  { title: 'Copies Across Water', bars: 96, tonic: 52, mode: minor, progression: [0,5,3,6,2,4,1,4],
    subject: [0,2,5,4,1,3,2,-2], attacks: [0,1.25,2,3.5], pulse: [0,4,2,7], lead: 'triangle' },
];
const built = new Map();

function arrange(parts) {
  const voices = [];
  let offset = 0;
  for (const part of parts) {
    const voice = (wave, gain, attack, release, timbre = {}) => {
      const v = {wave, gain, attack, release, notes: [], ...timbre};
      voices.push(v);
      return v.notes;
    };
    const melody = voice(part.lead, .086, .045, .15, {cutoff:2200});
    const answer = voice('sine', .054, .12, .22);
    const bass = voice('triangle', .107, .024, .1, {cutoff:560});
    const pad = voice('sawtooth', .029, .38, .58, {cutoff:740});
    const pulse = voice('square', .027, .016, .09, {cutoff:1350});
    const tick = voice('noise', .026, .008, .045, {intensity:1});
    const overtone = voice('sine', .031, .04, .24, {intensity:2});
    for (let bar=0; bar<part.bars; bar++) {
      const at = offset + 4 * bar;
      const section = Math.min(4, Math.floor(5 * bar / part.bars));
      const chord = part.progression[(Math.floor(bar / 2) + (section === 2 ? 3 : 0)) % 8];
      const tone = (deg, octave = 0) => pitch(part.tonic, part.mode, deg) + octave * 12;
      const last = bar === part.bars - 1;
      const root = last ? 0 : chord;
      if (bar % 2 === 0 || last) {
        pad.push([at,tone(root),last ? 3.65 : 7.75],[at+.12,tone(root+4),last ? 3.45 : 7.55]);
      }
      bass.push([at,tone(root,-1),section === 2 ? 2.8 : 1.18]);
      if (section !== 2 && !last) bass.push([at+2.5,tone(root + (bar%4 === 3 ? -1 : 4), -1),.72]);
      if (last) { melody.push([at,tone(0,1),3.6]); continue; }
      for (const [i, beat] of part.attacks.entries()) {
        const index = (4 * bar + i) % part.subject.length;
        // The middle eight stretches the subject and turns its intervals upside-down.
        const degree = section === 2 ? -part.subject[index] : part.subject[index];
        if (section !== 2 || i%2 === 0)
          melody.push([at+beat,tone(degree + (bar%4 >= 2 ? 2 : 0),1),section === 2 ? 1.35 : .41 + .18 * (i % 2)]);
        if (section === 1 || section === 3)
          answer.push([at+beat+.25,tone(part.subject[(index+6)%8] + (bar%4 >= 2 ? 2 : 0)),.55]);
      }
      if (section !== 2) {
        const steps = section === 0 && bar < 4 ? 2 : section === 3 ? 8 : 4;
        for (let i=0;i<steps;i++) pulse.push([at+4*i/steps,tone(root+part.pulse[(bar+i)%4]),.18]);
      }
      tick.push([at+1,63,.105],[at+3,68,.08]);
      if (bar%2 === 1) overtone.push([at+3.5,tone(root+4,2),.37]);
    }
    offset += part.bars * 4;
  }
  return {title:parts.map(p=>p.title).join(' / '), bpm:96, beats:offset, voices, effects:{}};
}

export function campaignScore(mode) {
  if (!built.has(mode)) {
    let parts = movements;
    if (mode === 'victory') parts = [{...movements[1], title:'A Signal of Our Own', bars:32, tonic:55, subject:[0,2,4,7,6,4,1,0]}];
    if (mode === 'defeat') parts = [{...movements[2], title:'The Last Receiver', bars:24, tonic:46, subject:[7,5,4,2,3,1,0,-2]}];
    built.set(mode, arrange(parts));
  }
  return built.get(mode);
}
