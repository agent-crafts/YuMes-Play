import { useEffect, useRef, type RefObject } from 'react';
import { playValleySound } from './valleyAudio';
import type { ValleyNotice } from './valleyChallenges';

interface AudioInputs {
  preview: boolean;
  lapLength: number;
  valley: boolean;
  soundRef: RefObject<boolean>;
  speedAudio: RefObject<number>;
  throttle: RefObject<boolean>;
  brake: RefObject<boolean>;
  paused: RefObject<boolean>;
  countdown: number | null;
  hud: { distance: number; done: boolean };
  challenge: ValleyNotice | null;
}

// A single looping bird buffer. No timers or additional gameplay sound effects.
export function useTrackAudio({ preview, soundRef, paused, hud }: AudioInputs) {
  const context = useRef<AudioContext | null>(null);
  const gain = useRef<GainNode | null>(null);
  const source = useRef<AudioBufferSourceNode | null>(null);
  const done = useRef(hud.done);
  done.current = hud.done;

  function updateVolume() {
    const ctx = context.current, node = gain.current;
    if (!ctx || !node) return;
    node.gain.setTargetAtTime(soundRef.current && !paused.current && !done.current ? 1 : 0,
      ctx.currentTime, .04);
  }

  function unlockAudio() {
    if (preview || !soundRef.current) return;
    if (context.current) {
      if (context.current.state === 'suspended') void context.current.resume().catch(() => {});
      updateVolume();
      return;
    }
    try {
      const ctx = new AudioContext();
      context.current = ctx;
      const volume = ctx.createGain();
      volume.gain.value = 0;
      volume.connect(ctx.destination);
      gain.current = volume;
      void ctx.resume().catch(() => {});
      if (typeof OfflineAudioContext === 'undefined') return;
      const offline = new OfflineAudioContext(2, 24000 * 3, 24000);
      playValleySound(offline, offline.destination, 'birds');
      void offline.startRendering().then(buffer => {
        if (context.current !== ctx || ctx.state === 'closed') return;
        const loop = ctx.createBufferSource();
        loop.buffer = buffer;
        loop.loop = true;
        loop.connect(volume);
        source.current = loop;
        loop.start();
        updateVolume();
      }).catch(() => {});
    } catch {
      // Audio is optional on devices without Web Audio.
    }
  }

  useEffect(() => {
    updateVolume();
  }, [hud.done, soundRef.current, paused.current]);

  useEffect(() => () => {
    try { source.current?.stop(); } catch { /* already stopped */ }
    source.current?.disconnect();
    gain.current?.disconnect();
    const ctx = context.current;
    context.current = null;
    source.current = null;
    gain.current = null;
    if (ctx) void ctx.close().catch(() => {});
  }, []);

  function resetAudio() {
    done.current = false;
    updateVolume();
  }

  return { unlockAudio, resetAudio };
}
