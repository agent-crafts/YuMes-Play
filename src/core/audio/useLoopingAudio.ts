import { useEffect, useRef, type RefObject } from 'react';

// Play one prepared buffer while the game is active.
export function useLoopingAudio({ enabled, soundRef, paused, finished, renderBuffer }: {
  enabled: boolean; soundRef: RefObject<boolean>; paused: RefObject<boolean>;
  finished: boolean; renderBuffer: () => Promise<AudioBuffer>;
}) {
  const context = useRef<AudioContext | null>(null);
  const gain = useRef<GainNode | null>(null);
  const source = useRef<AudioBufferSourceNode | null>(null);
  const done = useRef(finished);
  done.current = finished;

  function updateVolume() {
    const ctx = context.current, node = gain.current;
    if (!ctx || !node) return;
    node.gain.setTargetAtTime(soundRef.current && !paused.current && !done.current ? 1 : 0,
      ctx.currentTime, .04);
  }

  function unlockAudio() {
    if (!enabled || !soundRef.current) return;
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
      void renderBuffer().then(buffer => {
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
  }, [finished, soundRef.current, paused.current]);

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
