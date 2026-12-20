import { createValleyChallenges, type ValleyChallengeKind } from './valleyChallenges.ts';
import { valleyRoad } from './valleyRoute.ts';
import { valleyWildlifeGroups, WILDLIFE, type WildlifeGroup, type AnimalShape, type WildlifeSpecies } from './valleyWildlife.ts';

type Environment = 'forest' | 'desert' | 'water' | 'snow' | 'meadow' | 'city' | 'space' | 'magic' | 'candy' | 'dino' | 'sky';
interface Experience {
  environment: Environment;
  species: AnimalShape[];
  stops: ValleyChallengeKind[];
  seed: number;
}
const forest: AnimalShape[] = ['deer','rabbit','fox','owl','sparrow','boar','goat','parrot','eagle','sheep'];
const desert: AnimalShape[] = ['camel','antelope','goat','horse','eagle','donkey','fox','ostrich','owl','buffalo'];
const water: AnimalShape[] = ['duck','goose','flamingo','crane','sparrow','hippo','elephant','buffalo','eagle','deer'];
const snow: AnimalShape[] = ['deer','fox','rabbit','owl','eagle','goat','horse','sheep','crane','sparrow'];
const meadow: AnimalShape[] = ['deer','rabbit','horse','sheep','goat','duck','parrot','sparrow','fox','donkey'];
const fantasy: AnimalShape[] = ['deer','giraffe','elephant','zebra','camel','rhino','hippo','buffalo','antelope','horse'];
const make = (environment: Environment, species: AnimalShape[], seed: number, stops: ValleyChallengeKind[] =
  ['pedestrians','rail','signal']): Experience => ({ environment, species, seed, stops });

export const WORLD_EXPERIENCES: Record<string, Experience> = {
  forest: make('forest', forest, 1, ['pedestrians','signal','rail']),
  island: make('water', water, 2, ['pedestrians','signal','rail']),
  desert: make('desert', desert, 3, ['signal','pedestrians','rail']),
  snow: make('snow', snow, 4, ['rail','signal','pedestrians']),
  flowers: make('meadow', meadow, 5),
  city: make('city', fantasy, 6, ['signal','rail','pedestrians']),
  nile: make('water', water, 7),
  coastal: make('water', water, 8, ['signal','pedestrians','rail']),
  alpine: make('snow', snow, 9),
  arabian: make('desert', desert, 10),
  future: make('space', fantasy, 11, ['signal','rail','pedestrians']),
  candy: make('candy', fantasy, 12),
  dino: make('dino', ['deer','rhino','elephant','buffalo','hippo','boar','ostrich','crane','goat','eagle'], 13),
  sky: make('sky', fantasy, 14),
  ocean: make('water', water, 15, ['signal','rail','pedestrians']),
  magic: make('magic', fantasy, 16),
  space: make('space', fantasy, 17, ['signal','rail','pedestrians']),
};

export function worldRoad(world: string, z: number, original: (z: number) => number) {
  const profile = WORLD_EXPERIENCES[world];
  if (!profile) return original(z);
  // Preserve each world's curvature while varying the route across all three laps.
  const taper = Math.min(1, Math.abs(z) / 35);
  return original(z) * .45 + valleyRoad(z) * (.65 + (profile.seed % 4) * .08) * taper;
}

export function createWorldChallenges(world: string, lapLength: number, laps: number) {
  const state = createValleyChallenges(lapLength, laps);
  const profile = WORLD_EXPERIENCES[world];
  if (profile) {
    let stop = 0;
    for (const event of state.events)
      if (event.kind !== 'deer') event.kind = profile.stops[stop++ % profile.stops.length];
  }
  return state;
}

const catalog = WILDLIFE.flat();
export function worldWildlifeGroups(world: string): WildlifeGroup[] {
  const groups = valleyWildlifeGroups();
  const profile = WORLD_EXPERIENCES[world];
  if (!profile) return groups;
  return groups.map(group => {
    const lap = Math.min(2, Math.floor(group.distance / 800));
    const local = groups.filter(g => Math.floor(g.distance / 800) === lap);
    const index = local.indexOf(group);
    const start = local.slice(0, index).reduce((n, g) => n + g.species.length, 0);
    const species = profile.species.slice(start, start + group.species.length)
      .map(shape => catalog.find(s => s.shape === shape)!)
      .filter((s): s is WildlifeSpecies => Boolean(s));
    return { ...group, species };
  });
}

export function worldEnvironment(world: string): Environment | undefined {
  return WORLD_EXPERIENCES[world]?.environment;
}

export function worldStructures(world: string, bridges: number[], tunnels: number[]) {
  const seed = WORLD_EXPERIENCES[world]?.seed ?? 0;
  const shift = (z: number, i: number) => Math.round(z + Math.sin(seed * 1.7 + i * 2.3) * 12);
  const crossings = createValleyChallenges(800, 3).events.map(e => e.distance + 9.8);
  const safeBridge = (z: number) => {
    for (const crossing of crossings)
      if (Math.abs(z - crossing) < 49) z = Math.round(crossing + (z < crossing ? -49 : 49));
    return z;
  };
  return { bridges: seed ? bridges.map(shift).map(safeBridge) : bridges, tunnels: seed ? tunnels.map(shift) : tunnels };
}

const wildlifeCache = new Map<string, WildlifeGroup[]>();
export function cachedWorldWildlife(world: string) {
  let groups = wildlifeCache.get(world);
  if (!groups) {
    groups = worldWildlifeGroups(world);
    wildlifeCache.set(world, groups);
  }
  return groups;
}
