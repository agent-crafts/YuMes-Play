import { useEffect, useRef, type RefObject } from 'react';
import { RUSH_CONFIG } from './config';
import type { ValleyNotice } from './valleyChallenges';

interface AudioInputs {
  preview: boolean;
  lapLength: number;
  soundRef: RefObject<boolean>;
  speedAudio: RefObject<number>;
  throttle: RefObject<boolean>;
  brake: RefObject<boolean>;
  paused: RefObject<boolean>;
  countdown: number | null;
  hud: { distance: number; done: boolean };
  challenge: ValleyNotice | null;
}

export function useTrackAudio({
  preview,
  lapLength,
  soundRef,
  speedAudio,
  throttle,
  brake,
  paused,
  countdown,
  hud,
  challenge,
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
      master.gain.value = 0.75;
      const limiter = ctx.createDynamicsCompressor();
      master.connect(limiter);
      limiter.connect(ctx.destination);
      const cues = ctx.createGain();
      cues.gain.value = 0.65;
      cues.connect(master);
      cueBus.current = cues;

      // Noise is played only for short gestures. There is no looping audio.
      const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.5), ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

      function swish(duration: number, from: number, to: number, volume: number) {
        const now = ctx.currentTime;
        const source = ctx.createBufferSource();
        source.buffer = noise;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = 0.65;
        filter.frequency.setValueAtTime(from, now);
        filter.frequency.exponentialRampToValueAtTime(to, now + duration);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(volume, now + duration * 0.28);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        source.connect(filter);
        filter.connect(gain);
        gain.connect(cues);
        source.onended = () => {
          source.disconnect();
          filter.disconnect();
          gain.disconnect();
        };
        source.start(now);
        source.stop(now + duration + 0.01);
      }

      let wasAccelerating = false;
      let wasBraking = false;
      let previousSpeed = 0;
      let lastAccelerationCue = -Infinity;

      function updateAudio() {
        const now = ctx.currentTime;
        const speed = Math.max(0, Math.min(1, speedAudio.current / RUSH_CONFIG.maxSpeed));
        const active = soundRef.current && !paused.current && !finished.current && ctx.state === 'running';
        const accelerating = active && throttle.current && !brake.current;
        const braking = active && brake.current && speed > 0.025;
        master.gain.setTargetAtTime(soundRef.current && !paused.current ? 0.75 : 0, now, 0.025);

        if (accelerating && !wasAccelerating && now - lastAccelerationCue > 0.3) {
          swish(0.24, 260 + speed * 100, 850 + speed * 250, 0.15);
          lastAccelerationCue = now;
        } else if (
          accelerating && speed > previousSpeed && now - lastAccelerationCue > 0.8 &&
          [0.25, 0.52, 0.8].some((threshold) => previousSpeed < threshold && speed >= threshold)
        ) {
          swish(0.14, 360 + speed * 120, 900 + speed * 220, 0.09);
          lastAccelerationCue = now;
        }
        if (braking && !wasBraking) swish(0.3, 680, 190, 0.18 * speed);

        wasAccelerating = accelerating;
        wasBraking = braking;
        previousSpeed = speed;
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
      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
      };
      oscillator.start(at);
      oscillator.stop(at + duration + 0.02);
    });
  }

  useEffect(() => {
    finished.current = hud.done;
  }, [hud.done]);
  useEffect(() => () => audioDispose.current?.(), []);

  useEffect(() => {
    if (preview) return;
    if (countdown !== null) cue([440]);
    else if (previousCount.current !== null) cue([660, 880], 0.16);
    previousCount.current = countdown;
  }, [countdown, preview]);

  useEffect(() => {
    if (preview) return;
    const lap = Math.floor(hud.distance / lapLength);
    if (lap > previousLap.current && !hud.done) cue([523, 659, 784]);
    previousLap.current = lap;
  }, [hud.distance, hud.done, preview, lapLength]);

  useEffect(() => {
    if (!preview && hud.done) {
      cue(
        hud.distance >= lapLength * RUSH_CONFIG.laps
          ? [523, 659, 784, 1047]
          : [440, 330],
        0.22,
      );
    }
  }, [hud.done, hud.distance, preview, lapLength]);

  useEffect(() => {
    if (preview || !challenge || hud.done) return;
    if (challenge.rewarded) cue([659, 784], 0.12);
    else if (challenge.kind) cue(challenge.blocked ? [440, 554] : [554, 659], 0.11);
  }, [preview, challenge?.kind, challenge?.blocked, challenge?.rewarded, hud.done]);

  function resetAudio() {
    finished.current = false;
    previousCount.current = null;
    previousLap.current = 0;
  }

  return { unlockAudio, resetAudio };
}
