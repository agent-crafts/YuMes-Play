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
  const cueBus = useRef<GainNode | null>(null);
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

      // Soft, seamless airflow instead of a pitched engine drone.
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let smooth = 0;
      for (let i = 0; i < data.length; i++) {
        smooth = 0.88 * smooth + 0.12 * (Math.random() * 2 - 1);
        data[i] = smooth;
      }
      const fade = Math.floor(ctx.sampleRate * 0.08);
      for (let i = 0; i < fade; i++) {
        data[i] *= i / fade;
        data[data.length - 1 - i] *= i / fade;
      }

      function createAirLayer(frequency: number, q: number) {
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = frequency;
        filter.Q.value = q;
        const gain = ctx.createGain();
        gain.gain.value = 0;
        source.connect(filter);
        filter.connect(gain);
        gain.connect(master);
        source.start();
        return { filter, gain };
      }

      const wind = createAirLayer(420, 0.45);
      const boost = createAirLayer(760, 0.55);
      const braking = createAirLayer(340, 0.65);
      const cues = ctx.createGain();
      cues.gain.value = 0.65;
      cues.connect(master);
      cueBus.current = cues;
      let wasBraking = false;
      let brakeStarted = 0;
      let brakeStrength = 0;

      function updateAudio() {
        const speed = Math.max(0, Math.min(1, speedAudio.current / RUSH_CONFIG.maxSpeed));
        const active = soundRef.current && !paused.current && !finished.current;
        const accelerating = throttle.current && !brake.current;
        const now = ctx.currentTime;
        const isBraking = active && brake.current && speed > 0.025;

        if (isBraking && !wasBraking) {
          brakeStarted = now;
          brakeStrength = speed;
        }
        wasBraking = isBraking;

        // A brief soft swish on braking, never a sustained squeal.
        const brakeEnvelope = isBraking ? Math.exp(-(now - brakeStarted) / 0.22) : 0;
        master.gain.setTargetAtTime(soundRef.current && !paused.current ? 0.75 : 0, now, 0.04);
        wind.filter.frequency.setTargetAtTime(300 + speed * 450, now, 0.2);
        wind.gain.gain.setTargetAtTime(active ? speed * 0.32 : 0, now, 0.18);
        boost.filter.frequency.setTargetAtTime(500 + speed * 500, now, 0.15);
        boost.gain.gain.setTargetAtTime(active && accelerating ? 0.22 + speed * 0.12 : 0, now, 0.12);
        braking.gain.gain.setTargetAtTime(brakeEnvelope * brakeStrength * 0.65, now, 0.035);
      }

      updateAudio();
      const timer = window.setInterval(updateAudio, 40);
      audioDispose.current = () => {
        clearInterval(timer);
        void ctx.close().catch(() => {});
        audio.current = null;
        cueBus.current = null;
      };
      void ctx.resume().catch(() => {});
    } catch {
      // Audio may be unavailable on the device.
    }
  }

  function cue(notes: number[], duration = 0.13) {
    const ctx = audio.current;
    const bus = cueBus.current;
    if (!ctx || !bus || !soundRef.current || ctx.state !== 'running') return;
    notes.forEach((hz, i) => {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      const at = ctx.currentTime + i * duration;
      oscillator.type = 'sine';
      oscillator.frequency.value = hz;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(0.075, at + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, at + duration);
      oscillator.connect(gain);
      gain.connect(bus);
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
