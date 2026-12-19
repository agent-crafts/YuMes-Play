import { useEffect, useRef, type RefObject } from 'react';
import { RUSH_CONFIG } from './config';

interface AudioInputs {
  preview: boolean;
  soundRef: RefObject<boolean>;
  speedAudio: RefObject<number>;
  throttle: RefObject<boolean>;
  brake: RefObject<boolean>;
  paused: RefObject<boolean>;
  countdown: number | null;
  hud: { distance: number; done: boolean };
}

export function useTrackAudio({
  preview,
  soundRef,
  speedAudio,
  throttle,
  brake,
  paused,
  countdown,
  hud,
}: AudioInputs) {
  const audio = useRef<AudioContext | null>(null);
  const audioDispose = useRef<(() => void) | null>(null);
  const finished = useRef(false);
  const previousCount = useRef<number | null>(null);
  const previousLap = useRef(0);

  function unlockAudio() {
    if (preview || !soundRef.current) return;
    if (audio.current) {
      void audio.current.resume().catch(() => {});
      return;
    }

    try {
      const ctx = new AudioContext();
      audio.current = ctx;
      const master = ctx.createGain();
      master.gain.value = 0.85;
      const limiter = ctx.createDynamicsCompressor();
      master.connect(limiter);
      limiter.connect(ctx.destination);

      // Engine synthesis.
      const engine = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const engineGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      engine.type = 'sawtooth';
      harmonic.type = 'triangle';
      filter.type = 'lowpass';
      engineGain.gain.value = 0;
      engine.connect(filter);
      harmonic.connect(filter);
      filter.connect(engineGain);
      engineGain.connect(master);
      engine.start();
      harmonic.start();

      // Brake noise.
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      const brakeFilter = ctx.createBiquadFilter();
      const brakeGain = ctx.createGain();
      noise.buffer = buffer;
      noise.loop = true;
      brakeFilter.type = 'bandpass';
      brakeFilter.frequency.value = 1050;
      brakeFilter.Q.value = 0.7;
      brakeGain.gain.value = 0;
      noise.connect(brakeFilter);
      brakeFilter.connect(brakeGain);
      brakeGain.connect(master);
      noise.start();

      function updateAudio() {
        const speedRatio = speedAudio.current / RUSH_CONFIG.maxSpeed;
        const active = soundRef.current && !paused.current && !finished.current;
        const accelerating = throttle.current && !brake.current;
        const now = ctx.currentTime;
        engine.frequency.setTargetAtTime(65 + speedRatio * 95 + (accelerating ? 18 : 0), now, 0.09);
        harmonic.frequency.setTargetAtTime(130 + speedRatio * 190, now, 0.09);
        filter.frequency.setTargetAtTime(
          accelerating ? 950 + speedRatio * 1500 : 180 + speedRatio * 350,
          now,
          0.1,
        );
        engineGain.gain.setTargetAtTime(
          active ? (accelerating ? 0.85 + speedRatio * 0.25 : 0.012 + speedRatio * 0.035) : 0,
          now,
          0.08,
        );
        brakeGain.gain.setTargetAtTime(
          active && brake.current && speedRatio > 0.01
            ? Math.min(0.48, 0.12 + speedRatio * 0.65)
            : 0,
          now,
          0.04,
        );
      }

      const timer = window.setInterval(updateAudio, 40);
      audioDispose.current = () => {
        clearInterval(timer);
        void ctx.close().catch(() => {});
        audio.current = null;
      };
      void ctx.resume().catch(() => {});
    } catch {
      // Audio may be unavailable on the device.
    }
  }

  function cue(notes: number[], duration = 0.13) {
    const ctx = audio.current;
    if (!ctx || !soundRef.current || ctx.state !== 'running') return;
    notes.forEach((hz, i) => {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      const at = ctx.currentTime + i * duration;
      oscillator.type = 'sine';
      oscillator.frequency.value = hz;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(0.055, at + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, at + duration);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start(at);
      oscillator.stop(at + duration + 0.02);
    });
  }

  useEffect(() => {
    finished.current = hud.done;
  }, [hud.done]);
  useEffect(
    () => () => {
      audioDispose.current?.();
    },
    [],
  );

  useEffect(() => {
    if (preview) return;
    if (countdown !== null) cue([440]);
    else if (previousCount.current !== null) cue([660, 880], 0.16);
    previousCount.current = countdown;
  }, [countdown, preview]);

  useEffect(() => {
    const lap = Math.floor(hud.distance / RUSH_CONFIG.lapLength);
    if (lap > previousLap.current && !hud.done) cue([523, 659, 784]);
    previousLap.current = lap;
  }, [hud.distance, hud.done]);

  useEffect(() => {
    if (hud.done) {
      cue(
        hud.distance >= RUSH_CONFIG.lapLength * RUSH_CONFIG.laps
          ? [523, 659, 784, 1047]
          : [440, 330],
        0.22,
      );
    }
  }, [hud.done]);

  function resetAudio() {
    finished.current = false;
    previousCount.current = null;
    previousLap.current = 0;
  }

  return { unlockAudio, resetAudio };
}
