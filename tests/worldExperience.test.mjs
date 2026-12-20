import test from 'node:test';
import assert from 'node:assert/strict';
import { WORLD_EXPERIENCES, createWorldChallenges, cachedWorldWildlife, worldStructures, worldRoad } from '../src/games/track-rush/worldExperience.ts';
import { VALLEY_BRIDGES, VALLEY_TUNNELS } from '../src/games/track-rush/valleyRoute.ts';

for (const world of ['valley', ...Object.keys(WORLD_EXPERIENCES)]) {
  test(world + ' has safe crossings and paired environmental groups', () => {
    const state = createWorldChallenges(world, 800, 3);
    const groups = cachedWorldWildlife(world);
    const structures = worldStructures(world, VALLEY_BRIDGES, VALLEY_TUNNELS);
    for (let lap = 0; lap < 3; lap++) {
      const events = state.events.filter(e => Math.floor(e.distance / 800) === lap);
      const local = groups.filter(g => Math.floor(g.distance / 800) === lap);
      assert.equal(events.length, 2);
      assert.equal(local.reduce((n,g) => n + g.species.length, 0), 10);
      for (const e of events) {
        const z = e.distance + 9.8;
        assert.ok(structures.bridges.every(b => Math.abs(z-b) > 48));
        assert.ok(structures.tunnels.every(b => Math.abs(z-b) > 25));
      }
    }
    assert.equal(cachedWorldWildlife(world), groups);
    assert.ok(Number.isFinite(worldRoad(world, 1200, z => Math.sin(z))));
  });
}
