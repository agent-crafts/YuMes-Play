import type { ValleyAnimal } from './valleyChallenges';

// Short, layered sounds keep the valley alive without continuous engine noise.
export function playValleySound(
  ctx: AudioContext, bus: AudioNode,
  sound: ValleyAnimal | 'people' | 'train' | 'birds' | 'water',
  variation = 0,
) {
  const now = ctx.currentTime + 0.015;
  const tone = (start: number, duration: number, hz: number, end: number, volume: number,
    type: OscillatorType = 'sine', pan = 0, formant?: number) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const stereo = ctx.createStereoPanner();
    const at = now + start;
    osc.type = type;
    osc.frequency.setValueAtTime(hz, at);
    osc.frequency.exponentialRampToValueAtTime(end, at + duration);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume * 2.5, at + Math.min(0.045, duration / 4));
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    stereo.pan.value = pan;
    if (formant) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = formant;
      filter.Q.value = 2;
      osc.connect(filter); filter.connect(gain);
      osc.onended = () => { osc.disconnect(); filter.disconnect(); gain.disconnect(); stereo.disconnect(); };
    } else {
      osc.connect(gain);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); stereo.disconnect(); };
    }
    gain.connect(stereo); stereo.connect(bus);
    osc.start(at); osc.stop(at + duration + 0.01);
  };
  const r = variation % 3;
  if (sound === 'train') {
    // Two horn notes with a soft harmonic, followed by rolling wheel clicks.
    for (const [hz, pan] of [[196, -0.45], [247, -0.3]]) {
      tone(0, 0.9, hz, hz * 0.94, 0.065, 'triangle', pan);
      tone(0.08, 0.7, hz * 2, hz * 1.9, 0.018, 'sine', pan);
    }
    for (let i = 0; i < 12; i++)
      tone(0.9 + i * 0.13, 0.09, i % 2 ? 115 : 155, 65, 0.025, 'triangle', -0.5 + i / 12);
  } else if (sound === 'people') {
    for (let i = 0; i < 6; i++) {
      const pitch = 145 + ((i + r) % 3) * 38;
      tone(i * 0.17, 0.21, pitch, pitch * 0.91, 0.035, 'sawtooth', i % 2 ? 0.5 : -0.5, 650 + (i % 3) * 220);
    }
  } else if (sound === 'sheep' || sound === 'goats') {
    for (let i = 0; i < 2; i++) {
      const hz = (sound === 'sheep' ? 220 : 340) * (1 + (r + i) * 0.045);
      for (let h = 1; h <= 3; h++)
        tone(i * 0.52, 0.36, hz * h, hz * h * 0.78, 0.035 / h, 'triangle', i ? 0.4 : -0.4);
    }
  } else if (sound === 'deer') {
    for (let i = 0; i < 2; i++) {
      tone(i * 0.48, 0.23, 620 + r * 45, 410, 0.035, 'sine', i ? 0.5 : -0.4);
      tone(i * 0.48, 0.2, 1240 + r * 90, 820, 0.012);
    }
  } else if (sound === 'birds') {
    for (let i = 0; i < 3; i++) {
      tone(i * 0.15, 0.11, 1800 + r * 130, 2600 + r * 130, 0.018, 'sine', -0.6);
      tone(i * 0.15 + 0.06, 0.08, 2600 + r * 130, 1900 + r * 130, 0.012, 'sine', -0.6);
    }
  } else {
    for (let i = 0; i < 3; i++)
      tone(i * 0.1, 0.12, 650 + i * 110, 340 + i * 80, 0.012, 'sine', 0.6);
  }
}

import type { WildlifeSpecies } from './valleyWildlife';

export function playWildlifeCall(
  ctx: AudioContext, bus: AudioNode, animal: WildlifeSpecies, pan: number, volume: number, variant: number,
) {
  const start = ctx.currentTime + .02;
  const pitch = animal.pitch * (variant % 2 ? 1.07 : .97);
  const length = animal.voice === 'rumble' ? .85 : animal.voice === 'low' ? .62
    : animal.voice === 'chirp' ? .16 : .38;
  const repeats = animal.voice === 'chirp' ? 4 : 2;
  for (let n = 0; n < repeats; n++) {
    const at = start + n * (length + .11);
    for (let h = 1; h <= 3; h++) {
      const osc = ctx.createOscillator(), gain = ctx.createGain(), stereo = ctx.createStereoPanner();
      osc.type = animal.voice === 'bleat' || animal.voice === 'rumble' ? 'triangle' : 'sine';
      const base = pitch * h;
      osc.frequency.setValueAtTime(base * .9, at);
      osc.frequency.exponentialRampToValueAtTime(base * 1.12, at + length * .35);
      osc.frequency.exponentialRampToValueAtTime(base * .78, at + length);
      const level = Math.max(.0001, .15 * volume / (h * h));
      gain.gain.setValueAtTime(.0001, at);
      gain.gain.exponentialRampToValueAtTime(level, at + Math.min(.07, length / 3));
      gain.gain.exponentialRampToValueAtTime(.0001, at + length);
      stereo.pan.value = pan;
      osc.connect(gain); gain.connect(stereo); stereo.connect(bus);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); stereo.disconnect(); };
      osc.start(at); osc.stop(at + length + .01);
    }
  }
}
