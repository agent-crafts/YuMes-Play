import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceValleyChallenges,
  createValleyChallenges,
  challengeDuration,
  valleyNotice,
} from '../src/games/track-rush/valleyChallenges.ts';

for (const kind of ['pedestrians', 'deer', 'signal', 'rail']) {
  function single() {
    const state = createValleyChallenges(400, 3);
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
  const state = createValleyChallenges(400, 3);
  assert.equal(state.events.length, 9);
  assert.equal(new Set(state.events.map((e) => e.kind)).size, 4);
  assert.equal(new Set(state.events.map((e) => e.distance)).size, 9);
});
