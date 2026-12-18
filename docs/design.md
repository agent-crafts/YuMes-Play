# YuMes Play — Modern Retro Arcade

## Brand source

The master brand is YuMes; Play is the gaming sub-brand.

- [Original mark](https://github.com/agent-crafts/YuMes-Prototype/blob/main/assets/images/yumes-mark.svg) — blob `a1eda990fa9571a621fc1990579307be31779340`. Copied without modification as `public/brand/mark.svg`.
- [Original favicon](https://github.com/agent-crafts/YuMes-Prototype/blob/main/assets/images/favicon.svg) — blob `697f142ded7b0218c35320bdd6cb3f5665d5cce0`. Copied without modification.
- [Original visual tokens](https://github.com/agent-crafts/YuMes-Prototype/blob/main/assets/css/site.css) — blob `4a1496aac8efd53e31b6667468bb851e055d8f1a`.

| Original token | Value |
| --- | --- |
| Forest | #13231d |
| Ink | #192923 |
| Green | #256e4b |
| Lime | #ceef90 |
| Paper | #f5f7f2 |
| Muted | #61726b |
| Line | #dce3dc |

The logo remains lime in both modes on a forest tile. The Play wordmark extension is a product-specific label; the original symbol remains unchanged. PWA PNG icons use the original mark on the forest background, with extra safe-zone padding on the maskable icon.

## Design constraints

- Product UI rather than a marketing landing page; quick navigation and a game catalog.
- Mobile-first bottom navigation, responsive desktop sidebar, safe-area spacing, 44px controls.
- Shared semantic tokens for light and dark appearances, compact rounded rectangles, pixel-inspired artwork, monospace English display headings and readable Segoe UI body copy. Arabic uses Tahoma/Arial.
- Native browser dialog, visible keyboard focus, reduced-motion support, local preferences.
- Existing catalog, saved games, navigation, localization and offline behavior preserved.
- No fabricated scores, rankings or active gameplay; future game and progression content is labeled as coming soon.

## Appearance

Theme definitions live in `src/core/themes.ts`; resolved semantic colors in `src/styles/theme.css`. Dark is the default. Legacy Solar Pop preferences migrate to light and other old visual drafts to dark; saved games and locale are retained. Old theme imagery remains in Git history.

The hero is original AI-generated pixel-art imagery. Game-card previews use original CSS illustrations, not gameplay screenshots.

## Boundaries

No production ad unit, external analytics, user accounts, backend, database, APK or published store listing is included.

## Verification

- Original source SVG and favicon verified by Git blob hash.
- TypeScript and production Vite build passed; Workbox generated the offline service worker.
- Chromium smoke checks passed for dark/light mode, theme-color updates, persistence, legacy preference migration (saved games retained), catalog and bookmarks, dialog dismissal, Arabic RTL, offline reload and PWA manifest/icon retrieval.
- Responsive overflow checks passed at widths 320, 390, 768, and 1440 CSS px. Preview screenshots are from the production build.
- Android/iOS native installation and physical-device testing remain future work.
