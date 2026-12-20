import { playValleySound, playWildlifeCall } from './valleyAudio';
import { WILDLIFE } from './valleyWildlife';

export type ValleySound = 'birds' | 'water' | 'elephant' | 'people' | 'train';

// Render once off the real-time audio path. Playback only creates a buffer source.
export async function prepareValleySounds(bank: Map<ValleySound, AudioBuffer>) {
  if (typeof OfflineAudioContext === 'undefined') return;
  const elephant = WILDLIFE.flat().find(s => s.shape === 'elephant');
  const sounds: [ValleySound, number][] = [
    ['birds', 1], ['elephant', 2], ['water', 1], ['people', 2], ['train', 3],
  ];
  for (const [sound, seconds] of sounds) {
    try {
      const offline = new OfflineAudioContext(2, 24000 * seconds, 24000);
      if (sound === 'elephant' && elephant)
        playWildlifeCall(offline, offline.destination, elephant, 0, 1, 0);
      else if (sound !== 'elephant')
        playValleySound(offline, offline.destination, sound);
      bank.set(sound, await offline.startRendering());
    } catch {
      // Skip unsupported effects without interrupting gameplay.
    }
  }
}

export function playPreparedSound(
  ctx: AudioContext, bus: AudioNode, bank: Map<ValleySound, AudioBuffer>,
  sound: ValleySound, volume: number, pan: number,
) {
  const buffer = bank.get(sound);
  if (!buffer || ctx.state !== 'running') return;
  const source = ctx.createBufferSource();
  const gain = ctx.createGain(), stereo = ctx.createStereoPanner();
  source.buffer = buffer;
  gain.gain.value = volume;
  stereo.pan.value = pan;
  source.connect(gain); gain.connect(stereo); stereo.connect(bus);
  source.onended = () => { source.disconnect(); gain.disconnect(); stereo.disconnect(); };
  source.start();
}
