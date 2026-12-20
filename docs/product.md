# YuMes Play — canonical product and game lifecycle

## Product
Mobile-first offline-capable PWA gaming hub, original YuMes logo and forest/lime palette, modern retro arcade UI with premium 3D-style artwork. React/TypeScript/Vite; GitHub Pages deployment after main merge. Android packaging and monetization are future work. No login or backend required. On browser visits, the home page opens a descriptive PWA installation modal. The install action uses the browser prompt when available and provides manual instructions otherwise. The suggestion is hidden in standalone mode and can be dismissed for seven days. Arabic and English, RTL/LTR, light/dark, touch and keyboard accessibility, reduced motion.

## Navigation and journey
Home, Games, Journey, Profile. Journey is a summary of independent game achievements, not a cross-game campaign. Games and Journey open the same per-game map. Each game has a unique visual world, branching-looking scenic path but sequential unlock rules. Show completed, next and locked levels; previous levels replayable. Scroll to current level. Target 50 levels per game initially, chapter boundaries every 10; counts configurable. No fake completion or rewards. Current scaffold games are not playable yet.

## Game lifecycle (implementation contract)
1. Discover game from home/library/journey; open its map and see actual saved progress.
2. Select unlocked level; show objective, controls, best result and optional start action. Locked levels cannot start.
3. Start a fresh attempt with level-specific deterministic configuration; load assets lazily. Support pause, resume, restart and exit confirmation; stop timers/audio on exit or background as appropriate.
4. Gameplay reports a typed result (game ID, level ID, attempt ID, success, score, stars 0–3). Failure offers retry or map; does not unlock next level.
5. Success saves best score/stars, unlocks next level and shows results with replay, next or map. Award first-clear rewards once; replay may improve stars, never duplicate first-clear rewards. Last level shows game completion and replay options.
6. Persist versioned progress locally, validate stored data, handle unavailable storage gracefully. No progress writes from browsing the map. Derive totals from real records. No cross-device sync promise.
7. Future optional rewarded ads only with consent and a genuine reward; never interrupt active gameplay. Offline gameplay must not depend on ads.

## Game worlds
- Neon Rush: neon city, obstacle avoidance; success by reaching level goal.
- Joyride (لفّة), Green Valley: three distinct 800 m laps with a four-minute time limit, with two challenges per lap on flat road away from bridge decks and ramps. Challenges include pedestrian and deer crossings, traffic signals and railway gates. Stop before a blocked crossing and wait for it to clear. Entering a blocked crossing ends the attempt. Waiting safely near the stop line earns 10 points once per crossing. Each lap features ten different animal species in pairs, distributed across three mixed groups. One group crosses the road and the others stay beside it. Nearby species produce spatial, synthesized calls throughout the valley. Pedestrians, train horns, wheel sounds, birds and pond ambience use short synthesized sounds and respect mute and pause. Roadside ponds feature jumping fish and circling birds. Challenge timing pauses with the race.
- Mind Flip: enchanted memory forest, match all pairs within configured constraints.
- Color Panic: colorful floating geometric islands, correct color reactions within configured goal.
- Future: Tower Master (castle towers, stacking), Maze Escape (ancient temples, exit puzzle), Number Fusion (cosmic cubes, number merging). Not in current catalog.
Track Rush worlds use three 800 m laps and a four-minute limit. Each world configures its own route, environmental groups and crossing types. Wildlife warnings appear 100 m before crossings. The shared looping bird audio respects mute and pause.

Each game owns level configuration, gameplay and world art. Shared journey engine owns progress, unlock rules and map UI. Prefer lightweight SVG/CSS and optimized local artwork over a full 3D engine for navigation. Premium 3D artwork, audio and animations are future assets; honor reduced motion.

## Acceptance
Build succeeds; mobile/desktop, both themes/locales, keyboard, offline reload and persistence tested. New game starts at level 1, completed levels replay, next unlocks only on success, locked levels never start, failed attempts never advance. Test final level, storage corruption and duplicate result handling. PR CI before merge; verify deployment separately.
