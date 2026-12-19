const TRACK_PROFILE = 'game/neon-rush';

const trackWorlds = [
  'coastal',
  'alpine',
  'arabian',
  'future',
  'candy',
  'dino',
  'sky',
  'ocean',
  'magic',
  'space',
  'city',
  'nile',
  'flowers',
  'desert',
  'snow',
  'island',
  'forest',
] as const;

type TrackWorld = (typeof trackWorlds)[number];

export function getTrackWorld(hash: string): TrackWorld | 'valley' | undefined {
  if (hash === '#' + TRACK_PROFILE + '/play') return 'valley';
  return trackWorlds.find((world) => hash === '#' + TRACK_PROFILE + '/' + world);
}

export function getTrackPlayRoute(world?: string): string {
  const match = trackWorlds.find((item) => item === world);
  return TRACK_PROFILE + '/' + (match ?? 'play');
}

export { TRACK_PROFILE };
