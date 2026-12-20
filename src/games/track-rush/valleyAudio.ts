import type { ValleyAnimal } from './valleyChallenges';

// Short, layered sounds keep the valley alive without continuous engine noise.
export function playValleySound(
  ctx: BaseAudioContext, bus: AudioNode,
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
    gain.gain.exponentialRampToValueAtTime(volume * (sound === 'birds' || sound === 'water' ? 4 : 2.5), at + Math.min(0.045, duration / 4));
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
  ctx: BaseAudioContext, bus: AudioNode, animal: WildlifeSpecies, pan: number, volume: number, variant: number,
) {
  const start = ctx.currentTime + .02;
  const pitch = animal.pitch * (variant % 2 ? 1.07 : .97);
  // Birds retain their bright chirps. Mammals use breath and resonant calls.
  if (animal.shape === 'elephant') {
    // A rising trumpet with a breathy attack and moving resonances.
    const duration = 1.15;
    for (let h = 1; h <= 7; h++) {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      const formant = ctx.createBiquadFilter(), stereo = ctx.createStereoPanner();
      const hz = 210 * h;
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(hz * .75, start);
      osc.frequency.exponentialRampToValueAtTime(hz * 1.55, start + .38);
      osc.frequency.exponentialRampToValueAtTime(hz * 1.13, start + duration);
      formant.type = 'bandpass';
      formant.frequency.setValueAtTime(720, start);
      formant.frequency.exponentialRampToValueAtTime(1450, start + .4);
      formant.frequency.exponentialRampToValueAtTime(850, start + duration);
      formant.Q.value = 1.1;
      gain.gain.setValueAtTime(.0001, start);
      gain.gain.exponentialRampToValueAtTime(.11 * volume / h, start + .16);
      gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
      stereo.pan.value = pan;
      osc.connect(formant); formant.connect(gain); gain.connect(stereo); stereo.connect(bus);
      osc.onended = () => { osc.disconnect(); formant.disconnect(); gain.disconnect(); stereo.disconnect(); };
      osc.start(start); osc.stop(start + duration + .01);
    }
    return;
  }
  if (animal.voice !== 'chirp') {
    const duration = animal.voice === 'rumble' ? .95 : animal.voice === 'low' ? .68 : .42;
    for (let n = 0; n < 2; n++) {
      const at = start + n * (duration + .22);
      const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      const breath = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
      const gain = ctx.createGain(), panNode = ctx.createStereoPanner();
      breath.buffer = noise;
      filter.type = 'bandpass';
      filter.Q.value = 1.2;
      filter.frequency.setValueAtTime(pitch * 2.4, at);
      filter.frequency.exponentialRampToValueAtTime(pitch * 1.4, at + duration);
      panNode.pan.value = pan;
      gain.gain.setValueAtTime(.0001, at);
      gain.gain.exponentialRampToValueAtTime(.12 * volume, at + duration * .2);
      gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
      breath.connect(filter); filter.connect(gain); gain.connect(panNode); panNode.connect(bus);
      breath.onended = () => { breath.disconnect(); filter.disconnect(); gain.disconnect(); panNode.disconnect(); };
      breath.start(at); breath.stop(at + duration + .01);
      for (let h = 1; h <= 4; h++) {
        const osc = ctx.createOscillator(), envelope = ctx.createGain();
        const resonance = ctx.createBiquadFilter(), stereo = ctx.createStereoPanner();
        osc.type = 'triangle';
        const base = pitch * h;
        osc.frequency.setValueAtTime(base * .82, at);
        osc.frequency.exponentialRampToValueAtTime(base * 1.1, at + duration * .3);
        osc.frequency.exponentialRampToValueAtTime(base * .76, at + duration);
        resonance.type = 'bandpass';
        resonance.frequency.setValueAtTime(pitch * 2.5, at);
        resonance.frequency.exponentialRampToValueAtTime(pitch * 1.8, at + duration);
        resonance.Q.value = .7;
        envelope.gain.setValueAtTime(.0001, at);
        envelope.gain.exponentialRampToValueAtTime(.22 * volume / (h * h), at + duration * .2);
        envelope.gain.exponentialRampToValueAtTime(.0001, at + duration);
        stereo.pan.value = pan;
        osc.connect(resonance); resonance.connect(envelope); envelope.connect(stereo); stereo.connect(bus);
        osc.onended = () => { osc.disconnect(); resonance.disconnect(); envelope.disconnect(); stereo.disconnect(); };
        osc.start(at); osc.stop(at + duration + .01);
      }
    }
    return;
  }
  for (let n = 0; n < 4; n++) {
    const at = start + n * .15;
    for (let layer = 0; layer < 2; layer++) {
      const osc = ctx.createOscillator(), gain = ctx.createGain(), stereo = ctx.createStereoPanner();
      const base = pitch * (layer ? 1.5 : 1);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, at);
      osc.frequency.exponentialRampToValueAtTime(base * 1.45, at + .055);
      osc.frequency.exponentialRampToValueAtTime(base * 1.1, at + .12);
      gain.gain.setValueAtTime(.0001, at);
      gain.gain.exponentialRampToValueAtTime(.09 * volume / (layer + 1), at + .02);
      gain.gain.exponentialRampToValueAtTime(.0001, at + .12);
      stereo.pan.value = pan;
      osc.connect(gain); gain.connect(stereo); stereo.connect(bus);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); stereo.disconnect(); };
      osc.start(at); osc.stop(at + .13);
    }
  }

}
