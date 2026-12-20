import type { RefObject } from 'react';
import { useLoopingAudio } from '../../core/audio/useLoopingAudio';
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

async function renderBirdLoop(): Promise<AudioBuffer> {
  const offline = new OfflineAudioContext(2, 24000 * 3, 24000);
  playValleySound(offline, offline.destination, 'birds');
  return offline.startRendering();
}

export function useTrackAudio({ preview, soundRef, paused, hud }: AudioInputs) {
  return useLoopingAudio({ enabled: !preview, soundRef, paused, finished: hud.done, renderBuffer: renderBirdLoop });
}
