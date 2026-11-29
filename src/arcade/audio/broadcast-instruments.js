// The lead and the accompaniment share a patch, but travel through separate faders.
const instruments = {
  guitar:  { wave:'sawtooth', partial:'triangle', ratio:1.002, mix:.46, attack:.008, cutoff:3200, tail:1000 },
  piano:   { wave:'triangle', partial:'sine', ratio:2.002, mix:.43, attack:.006, cutoff:4600, tail:1500 },
  tines:   { wave:'sine', partial:'sine', ratio:3.004, mix:.42, attack:.009, cutoff:5800, tail:2700 },
  strings: { wave:'sawtooth', partial:'sawtooth', ratio:1.004, mix:.56, attack:.10, cutoff:1800, tail:1500 },
  organ:   { wave:'sine', partial:'sine', ratio:2, mix:.60, attack:.02, cutoff:4000, tail:3000 },
  bass:    { wave:'triangle', partial:'sine', ratio:.5, mix:.40, attack:.008, cutoff:950, tail:400 },
  synth:   { wave:'sawtooth', partial:'square', ratio:1.003, mix:.33, attack:.018, cutoff:2800, tail:800 },
};
const curves = new Map();

function overdrive(drive) {
  const index = Math.round(drive / 5);
  if (!curves.has(index)) {
    const gain = 1 + index * .35;
    curves.set(index, Float32Array.from({length:512}, (_, i) =>
      Math.tanh(gain * (2 * i / 511 - 1)) / Math.tanh(gain)));
  }
  return curves.get(index);
}

export function playBroadcastNotes(context, bus, owners, pitches, instrument, duration, velocity, mixer) {
  const patch = instruments[instrument];
  const sustain = mixer.sustain / 100;
  const length = duration * (.65 + sustain * .85);
  for (const [i,midi] of pitches.entries()) {
    // A guitar strums across its strings; keyboard and bowed voices sound in unison.
    const start = context.currentTime + (instrument === 'guitar' ? i * .011 : 0);
    const frequency = 440 * 2 ** ((midi - 69) / 12);
    const amplitude = velocity * .16 / Math.sqrt(pitches.length);
    for (const partial of [false, true]) {
      const source = context.createOscillator(), envelope = context.createGain();
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(patch.cutoff, start);
      filter.frequency.exponentialRampToValueAtTime(patch.tail, start + length);
      source.type = partial ? patch.partial : patch.wave;
      source.frequency.setValueAtTime(frequency * (partial ? patch.ratio : 1), start);
      const strength = amplitude * (partial ? patch.mix : 1);
      const attack = Math.min(length * .22, patch.attack);
      const end = start + length;
      const hold = start + length * (.35 + .41 * sustain);
      envelope.gain.setValueAtTime(.0001, start);
      envelope.gain.exponentialRampToValueAtTime(strength, start + attack);
      envelope.gain.exponentialRampToValueAtTime(strength * (.22 + .56 * sustain), hold);
      envelope.gain.exponentialRampToValueAtTime(.0001, end);
      source.connect(filter);
      let distortion;
      if (mixer.drive > 0) {
        distortion = context.createWaveShaper();
        distortion.curve = overdrive(mixer.drive);
        filter.connect(distortion).connect(envelope);
      } else filter.connect(envelope);
      envelope.connect(bus);
      const voice = {source, envelope};
      owners.add(voice);
      source.onended = () => {
        owners.delete(voice);
        source.disconnect();
        filter.disconnect();
        distortion?.disconnect();
        envelope.disconnect();
      };
      source.start(start);
      source.stop(end + .01);
    }
  }
}
