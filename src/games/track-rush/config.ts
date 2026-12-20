import { VALLEY_LAP_LENGTH } from './valleyRoute';

// Distances are in meters, speeds in meters per second, and times in seconds.
export const RUSH_CONFIG = {
  durationSeconds: 120,
  segmentLength: 180,
  laps: 3,
  lapLength: 400,
  maxSpeed: 60 / 3.6,
  acceleration: 4,
  deceleration: 3,
};

export const trackLapLength = (world: string) =>
  world === 'valley' ? VALLEY_LAP_LENGTH : RUSH_CONFIG.lapLength;
export const trackDuration = (world: string) =>
  world === 'valley' ? 270 : RUSH_CONFIG.durationSeconds;
