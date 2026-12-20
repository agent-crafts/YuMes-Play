import { useEffect, useRef, type RefObject } from 'react';
import { RUSH_CONFIG } from './config';
import { valleyWildlifeGroups } from './valleyWildlife';
import { prepareValleySounds, playPreparedSound, type ValleySound } from './valleySoundBank';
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

export function useTrackAudio({
  preview,
  lapLength,
  valley,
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
  const soundBank = useRef(new Map<ValleySound, AudioBuffer>());
  const audioDispose = useRef<(() => void) | null>(null);
  const finished = useRef(false);
  const previousCount = useRef<number | null>(null);
  const previousLap = useRef(0);

  function unlockAudio() {
    if (preview || !soundRef.current) return;
    if (audio.current) {
      if (audio.current.state === 'suspended') void audio.current.resume().catch(() => {});
      return;
    }

    try {
      const ctx = new AudioContext();
      audio.current = ctx;
      const master = ctx.createGain();
      master.gain.value = 1.35;
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -16;
      limiter.ratio.value = 3;
      limiter.attack.value = 0.008;
      master.connect(limiter);
      limiter.connect(ctx.destination);
      const cues = ctx.createGain();
      cues.gain.value = 1.1;
      cues.connect(master);
      cueBus.current = cues;
      if (valley) void prepareValleySounds(soundBank.current);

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
        master.gain.setTargetAtTime(soundRef.current && !paused.current ? 1.35 : 0, now, 0.025);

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
        soundBank.current.clear();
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
      gain.gain.linearRampToValueAtTime(0.14, at + 0.025);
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
    if (preview || !challenge?.kind || !challenge.blocked || hud.done) return;
    const sound = challenge.kind === 'pedestrians' ? 'people'
      : challenge.kind === 'rail' ? 'train' : null;
    if (!sound) return;
    let count = 0;
    const play = () => {
      const ctx = audio.current, bus = cueBus.current;
      if (ctx?.state === 'running' && bus && soundRef.current && !paused.current)
        playPreparedSound(ctx, bus, soundBank.current, sound, 1, 0);
      count++;
    };
    play();
    const timer = window.setInterval(play, sound === 'train' ? 4000 : 2300);
    return () => window.clearInterval(timer);
  }, [preview, challenge?.kind, challenge?.animal, challenge?.blocked, hud.done, soundRef, paused]);

  const distanceRef = useRef(hud.distance);
  distanceRef.current = hud.distance;
  useEffect(() => {
    if (preview || !valley || hud.done) return;
    const groups = valleyWildlifeGroups();
    const calls = new Map<number, number>();
    const timer = window.setInterval(() => {
      const ctx = audio.current, bus = cueBus.current;
      if (!ctx || ctx.state !== 'running' || !bus || !soundRef.current || paused.current) return;
      const distance = distanceRef.current;
      const nearby = groups.filter(g => g.distance - distance < 110 && g.distance - distance > -25)
        .sort((a, b) => Math.abs(a.distance - distance - 25) - Math.abs(b.distance - distance - 25))[0];
      if (!nearby) return;
      const index = calls.get(nearby.distance) ?? 0;
      const animal = nearby.species.find(s => s.shape === 'elephant');
      if (!animal) return;
      const proximity = Math.max(.35, 1 - Math.abs(nearby.distance - distance - 20) / 130);
      playPreparedSound(ctx, bus, soundBank.current, 'elephant', proximity, nearby.side * .55);
      calls.set(nearby.distance, index + 1);
    }, 1600);
    return () => window.clearInterval(timer);
  }, [preview, valley, hud.done, soundRef, paused]);

  const noticeRef = useRef(challenge);
  noticeRef.current = challenge;
  useEffect(() => {
    if (preview || !valley || hud.done) return;
    let count = 0;
    const timer = window.setInterval(() => {
      const ctx = audio.current, bus = cueBus.current;
      const notice = noticeRef.current;
      if (ctx?.state === 'running' && bus && soundRef.current && !paused.current &&
          !finished.current && !notice?.blocked) {
        const nearPond = notice?.kind && notice.meters < 35;
        playPreparedSound(ctx, bus, soundBank.current, nearPond && count % 3 === 2 ? 'water' : 'birds', 1, 0);
        count++;
      }
    }, 3000);
    return () => window.clearInterval(timer);
  }, [preview, valley, hud.done, soundRef, paused]);

  useEffect(() => {
    if (!preview && challenge?.rewarded && !hud.done) cue([659, 784], 0.12);
  }, [preview, challenge?.rewarded, hud.done]);

  function resetAudio() {
    finished.current = false;
    previousCount.current = null;
    previousLap.current = 0;
  }

  return { unlockAudio, resetAudio };
}
