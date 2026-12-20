import test from 'node:test';
import { VALLEY_LAP_LENGTH, VALLEY_BRIDGES, VALLEY_BRIDGE_RAMP, VALLEY_TUNNELS, valleyRoad } from '../src/games/track-rush/valleyRoute.ts';
import assert from 'node:assert/strict';
import {
  advanceValleyChallenges,
  createValleyChallenges,
  challengeDuration,
  valleyNotice,
} from '../src/games/track-rush/valleyChallenges.ts';

for (const kind of ['pedestrians', 'deer', 'signal', 'rail']) {
  function single() {
    const state = createValleyChallenges(VALLEY_LAP_LENGTH, 3);
    state.events = [
      { kind, distance: 95, startedAt: null, stoppedFor: 0, waited: false, passed: false },
    ];
    return state;
  }
  test(kind + ': entering a blocked crossing ends the attempt', () => {
    const state = single();
    advanceValleyChallenges(state, 25, 10, 0, 0.1);
    advanceValleyChallenges(state, 90, 10, 4, 0.1);
    assert.equal(state.failure, kind);
    assert.equal(state.points, 0);
  });
  test(kind + ': stopping and waiting earns one reward after crossing', () => {
    const state = single();
    advanceValleyChallenges(state, 25, 10, 0, 0.1);
    advanceValleyChallenges(state, 85, 0, 1, 1);
    assert.equal(valleyNotice(state, 85, 1).blocked, true);
    advanceValleyChallenges(state, 85, 0, challengeDuration[kind] + 1, 1);
    advanceValleyChallenges(state, 101, 5, challengeDuration[kind] + 2, 0.1);
    assert.equal(state.failure, null);
    assert.equal(state.points, 10);
    advanceValleyChallenges(state, 110, 5, challengeDuration[kind] + 3, 0.1);
    assert.equal(state.points, 10);
  });
  test(kind + ': a cleared crossing can be passed without a reward', () => {
    const state = single();
    advanceValleyChallenges(state, 25, 10, 0, 0.1);
    advanceValleyChallenges(state, 101, 10, challengeDuration[kind] + 1, 0.1);
    assert.equal(state.failure, null);
    assert.equal(state.points, 0);
    assert.equal(state.events[0].passed, true);
  });
}

test('all four kinds appear across three laps', () => {
  const state = createValleyChallenges(VALLEY_LAP_LENGTH, 3);
  assert.equal(state.events.length, 6);
  assert.equal(new Set(state.events.map((e) => e.kind)).size, 4);
  assert.equal(new Set(state.events.map((e) => e.distance)).size, 6);
});

test('two crossings per lap, clear of bridge ramps and tunnels', () => {
  const { events } = createValleyChallenges(VALLEY_LAP_LENGTH, 3);
  for (let lap = 0; lap < 3; lap++)
    assert.equal(events.filter(e => Math.floor(e.distance / VALLEY_LAP_LENGTH) === lap).length, 2);
  for (const e of events) {
    const z = 9.8 + e.distance;
    for (const bridge of VALLEY_BRIDGES)
      assert.ok(Math.abs(z - bridge) > VALLEY_BRIDGE_RAMP + 12);
    for (const tunnel of VALLEY_TUNNELS)
      assert.ok(Math.abs(z - tunnel) > 20);
  }
});

test('laps have distinct road geometry and smooth joins', () => {
  const samples = [0, 1, 2].map(lap => [75, 180, 300, 440, 610, 730].map(z => valleyRoad(z + lap * VALLEY_LAP_LENGTH)));
  assert.equal(new Set(samples.map(s => JSON.stringify(s))).size, 3);
  for (const z of [800, 1600]) assert.ok(Math.abs(valleyRoad(z-.01) - valleyRoad(z+.01)) < .02);
});

test('each lap has a different animal group and its notice identifies it', () => {
  const state = createValleyChallenges(VALLEY_LAP_LENGTH, 3);
  const groups = state.events.filter(e => e.kind === 'deer');
  assert.deepEqual(groups.map(e => e.animal), ['deer', 'sheep', 'goats']);
  for (const group of groups) {
    const notice = valleyNotice({ ...state, events: [group] }, group.distance - 30, 0);
    assert.equal(notice.animal, group.animal);
  }
});

test('thirty species appear in pairs across safe mixed groups', async () => {
  const { valleyWildlifeGroups } = await import('../src/games/track-rush/valleyWildlife.ts');
  const groups = valleyWildlifeGroups();
  for (let lap = 0; lap < 3; lap++) {
    const local = groups.filter(g => Math.floor(g.distance / VALLEY_LAP_LENGTH) === lap);
    assert.equal(local.length, 3);
    assert.equal(local.filter(g => g.crossing).length, 1);
    assert.equal(local.reduce((n,g) => n + g.species.length, 0), 10);
    assert.equal(new Set(local.flatMap(g => g.species.map(s => s.shape))).size, 10);
    for (const g of local) {
      const z = g.distance + 9.8;
      for (const bridge of VALLEY_BRIDGES) assert.ok(Math.abs(z - bridge) > VALLEY_BRIDGE_RAMP + 12);
    }
  }
});

test('wildlife warning precedes visibility by 100 meters and walking continues after the road clears', async () => {
  const { challengeApproach, WILDLIFE_VISIBILITY, WILDLIFE_WALK_SECONDS } =
    await import('../src/games/track-rush/valleyChallenges.ts');
  assert.equal(challengeApproach('deer') - WILDLIFE_VISIBILITY, 100);
  assert.ok(WILDLIFE_WALK_SECONDS > challengeDuration.deer);
  const state = createValleyChallenges(800, 3);
  advanceValleyChallenges(state, 100, 10, 0, .1);
  assert.equal(valleyNotice(state, 100, 0).kind, null);
  assert.equal(valleyNotice(state, 199, 0).kind, null);
  assert.equal(valleyNotice(state, 200, 0).kind, 'deer');
});
