export type ValleyChallengeKind = 'pedestrians' | 'deer' | 'signal' | 'rail';

export type ValleyAnimal = 'deer' | 'sheep' | 'goats';

export interface ValleyChallenge {
  animal?: ValleyAnimal;
  kind: ValleyChallengeKind;
  distance: number;
  startedAt: number | null;
  stoppedFor: number;
  waited: boolean;
  passed: boolean;
}

export interface ValleyChallenges {
  events: ValleyChallenge[];
  points: number;
  failure: ValleyChallengeKind | null;
  rewardUntil: number;
}

const lapKinds: ValleyChallengeKind[][] = [
  ['deer', 'pedestrians'], ['rail', 'deer'], ['deer', 'signal'],
];
const animals: ValleyAnimal[] = ['deer', 'sheep', 'goats'];
export const challengeDuration: Record<ValleyChallengeKind, number> = {
  pedestrians: 7,
  deer: 20,
  signal: 6,
  rail: 9,
};

export function createValleyChallenges(lapLength: number, laps: number): ValleyChallenges {
  const events: ValleyChallenge[] = [];
  for (let lap = 0; lap < laps; lap++) {
    // Positions are on the flat sections between bridge ramps and tunnels.
    const offsets = [[300, 660], [310, 650], [320, 650]][lap % 3];
    offsets.forEach((offset, index) => {
      events.push({
        kind: lapKinds[lap % 3][index],
        animal: lapKinds[lap % 3][index] === 'deer' ? animals[lap % 3] : undefined,
        distance: lap * lapLength + offset,
        startedAt: null,
        stoppedFor: 0,
        waited: false,
        passed: false,
      });
    });
  }
  return { events, points: 0, failure: null, rewardUntil: 0 };
}

export const WILDLIFE_VISIBILITY = 100;
export const WILDLIFE_WALK_SECONDS = 24;
export const challengeApproach = (kind: ValleyChallengeKind) =>
  kind === 'deer' ? WILDLIFE_VISIBILITY + 100 : 70;

export function challengeAge(event: ValleyChallenge, elapsed: number): number {
  return event.startedAt === null ? 0 : Math.max(0, elapsed - event.startedAt);
}

export function advanceValleyChallenges(
  state: ValleyChallenges,
  distance: number,
  speed: number,
  elapsed: number,
  dt: number,
) {
  if (state.failure) return;
  for (const event of state.events) {
    if (event.passed || distance < event.distance - challengeApproach(event.kind)) continue;
    if (event.startedAt === null) event.startedAt = elapsed;
    const blocked = challengeAge(event, elapsed) < challengeDuration[event.kind];
    // The stop line is 4.5 m before the crossing, with the car's nose ~1 m ahead.
    const stopDistance = event.distance - 5.5;
    if (blocked && distance >= stopDistance) {
      state.failure = event.kind;
      return;
    }
    if (blocked && distance >= stopDistance - 18 && speed < 0.3) {
      event.stoppedFor += dt;
      if (event.stoppedFor >= 0.8) event.waited = true;
    } else if (!event.waited) {
      event.stoppedFor = 0;
    }
    if (distance > event.distance + 5) {
      event.passed = true;
      if (event.waited) {
        state.points += 10;
        state.rewardUntil = elapsed + 2;
      }
    }
  }
}

export function currentValleyChallenge(state: ValleyChallenges, distance: number) {
  return state.events.find((event) =>
    !event.passed && event.distance - distance <= (event.kind === 'deer' ? WILDLIFE_VISIBILITY : 70));
}

export interface ValleyNotice {
  kind: ValleyChallengeKind | null;
  animal: ValleyAnimal | null;
  blocked: boolean;
  remaining: number;
  meters: number;
  points: number;
  rewarded: boolean;
  failure: ValleyChallengeKind | null;
}

export function valleyNotice(
  state: ValleyChallenges,
  distance: number,
  elapsed: number,
): ValleyNotice {
  const event = currentValleyChallenge(state, distance);
  const remaining = event
    ? Math.max(0, challengeDuration[event.kind] - challengeAge(event, elapsed))
    : 0;
  return {
    kind: event?.kind ?? null,
    animal: event?.animal ?? null,
    blocked: remaining > 0,
    remaining: Math.ceil(remaining),
    meters: event ? Math.max(0, Math.round(event.distance - distance)) : 0,
    points: state.points,
    rewarded: elapsed < state.rewardUntil,
    failure: state.failure,
  };
}
