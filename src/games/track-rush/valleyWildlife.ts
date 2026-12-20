import { createValleyChallenges } from './valleyChallenges.ts';
import { VALLEY_BRIDGES, VALLEY_TUNNELS, VALLEY_LAP_LENGTH } from './valleyRoute.ts';

export type AnimalShape = 'deer' | 'giraffe' | 'elephant' | 'zebra' | 'camel' |
  'rhino' | 'hippo' | 'buffalo' | 'antelope' | 'horse' | 'sheep' | 'goat' |
  'llama' | 'donkey' | 'boar' | 'fox' | 'rabbit' | 'monkey' | 'lion' | 'cheetah' |
  'ostrich' | 'flamingo' | 'crane' | 'duck' | 'goose' | 'eagle' | 'parrot' |
  'owl' | 'peacock' | 'sparrow';

export interface WildlifeSpecies {
  shape: AnimalShape;
  color: [number, number, number];
  accent: [number, number, number];
  size: number;
  voice: 'low' | 'bleat' | 'chirp' | 'call' | 'rumble';
  pitch: number;
}

const species = (
  shape: AnimalShape, color: WildlifeSpecies['color'], accent: WildlifeSpecies['accent'],
  size: number, voice: WildlifeSpecies['voice'], pitch: number,
): WildlifeSpecies => ({ shape, color, accent, size, voice, pitch });

export const WILDLIFE: WildlifeSpecies[][] = [
  [
    species('deer', [.59,.36,.18], [.86,.7,.46], 1, 'call', 510),
    species('giraffe', [.81,.59,.29], [.43,.27,.13], 1.15, 'low', 115),
    species('elephant', [.48,.51,.53], [.64,.62,.59], 1.45, 'rumble', 75),
    species('zebra', [.84,.81,.73], [.17,.18,.19], 1.1, 'call', 330),
    species('camel', [.72,.49,.27], [.48,.31,.16], 1.15, 'low', 125),
    species('rhino', [.49,.52,.51], [.34,.37,.36], 1.4, 'rumble', 88),
    species('hippo', [.58,.45,.46], [.75,.59,.55], 1.3, 'low', 95),
    species('buffalo', [.3,.25,.2], [.58,.51,.39], 1.2, 'rumble', 100),
    species('antelope', [.68,.44,.22], [.91,.75,.48], .9, 'call', 420),
    species('horse', [.48,.28,.15], [.23,.17,.12], 1.05, 'call', 410),
  ],
  [
    species('sheep', [.86,.81,.68], [.46,.38,.3], .8, 'bleat', 230),
    species('goat', [.53,.46,.37], [.78,.68,.51], .85, 'bleat', 350),
    species('llama', [.73,.62,.49], [.87,.76,.59], 1, 'low', 180),
    species('donkey', [.51,.48,.42], [.76,.71,.6], .95, 'call', 290),
    species('boar', [.36,.29,.23], [.59,.49,.36], .85, 'low', 150),
    species('fox', [.76,.34,.13], [.93,.81,.63], .65, 'call', 590),
    species('rabbit', [.62,.48,.35], [.83,.72,.57], .48, 'call', 650),
    species('monkey', [.46,.33,.21], [.76,.58,.39], .7, 'call', 560),
    species('lion', [.77,.55,.27], [.48,.29,.13], 1.1, 'rumble', 90),
    species('cheetah', [.86,.64,.28], [.32,.23,.12], .9, 'call', 460),
  ],
  [
    species('ostrich', [.24,.23,.22], [.72,.52,.4], 1.05, 'low', 130),
    species('flamingo', [.96,.54,.56], [.42,.21,.26], .8, 'call', 480),
    species('crane', [.7,.73,.7], [.35,.37,.35], .85, 'call', 410),
    species('duck', [.39,.54,.39], [.82,.61,.24], .53, 'call', 520),
    species('goose', [.78,.77,.68], [.53,.36,.2], .65, 'call', 370),
    species('eagle', [.34,.23,.15], [.86,.75,.49], .72, 'chirp', 780),
    species('parrot', [.18,.64,.34], [.93,.63,.16], .48, 'chirp', 1200),
    species('owl', [.52,.4,.26], [.83,.72,.53], .55, 'low', 250),
    species('peacock', [.14,.36,.73], [.18,.61,.42], .78, 'call', 620),
    species('sparrow', [.52,.39,.26], [.76,.65,.48], .33, 'chirp', 1650),
  ],
];

export interface WildlifeGroup {
  distance: number;
  crossing: boolean;
  species: WildlifeSpecies[];
  side: number;
}

export function createWildlife(crossings: number[]): WildlifeGroup[] {
  const groups: WildlifeGroup[] = [];
  for (let lap = 0; lap < 3; lap++) {
    const crossing = crossings[lap];
    const safe = (d: number) => {
      const z = d + 9.8;
      return VALLEY_BRIDGES.every(b => Math.abs(z - b) > 48) &&
        VALLEY_TUNNELS.every(t => Math.abs(z - t) > 40) &&
        Math.abs(d - crossing) > 75;
    };
    const candidates = [90, 430, 550, 720, 200, 370, 500, 600]
      .map(d => lap * VALLEY_LAP_LENGTH + d).filter(safe);
    if (candidates.length < 2) throw new Error('Insufficient safe wildlife locations');
    const locations = [crossing, candidates[0], candidates[1]];
    const counts = [3, 3, 4];
    let index = 0;
    locations.forEach((distance, i) => {
      groups.push({ distance, crossing: i === 0, side: (lap + i) % 2 ? -1 : 1,
        species: WILDLIFE[lap].slice(index, index + counts[i]) });
      index += counts[i];
    });
  }
  return groups.sort((a, b) => a.distance - b.distance);
}

export function valleyWildlifeGroups(): WildlifeGroup[] {
  const { events } = createValleyChallenges(VALLEY_LAP_LENGTH, 3);
  return createWildlife(events.filter(e => e.kind === 'deer').map(e => e.distance));
}
