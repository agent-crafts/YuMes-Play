# YuMes Play — UI identity exploration

## Design constraints

- Product UI rather than a marketing landing page; quick navigation and a game catalog.
- Android and iOS-friendly mobile viewport, safe areas, 44px interaction targets, responsive desktop sidebar.
- Theme-driven semantic palette, radius and typography; four selectable drafts. Midnight Neon is the initial default, not a final identity.
- Native browser dialog, visible keyboard focus, reduced-motion support, local preferences.
- English/Arabic localization and RTL layout. Game titles remain English as brand names.
- No fabricated scores, rankings or active gameplay; future game and progression content is labeled as coming soon.

## Tokens

| Token family | Role |
| --- | --- |
| bg, surface, surface-alt, border | Layout and elevation |
| text, muted | Content hierarchy |
| accent, accent-strong, accent-ink, accent-soft | Primary interaction and active states |
| secondary, gold | Game status and virtual currency |
| radius, shadow | Visual character |

Theme definitions live in `src/core/themes.ts`; resolved colors and appearance in `src/styles/theme.css`. Controls use semantic tokens rather than per-component hard-coded brand colors, except game art, hero imagery, and the draft logo.

## Identity assets

The draft logo combines a Y monogram with a play triangle. The hero artwork depicts an original floating purple arcade gamepad with cyan details, rendered via ImageGen for local use; it is hue-adjusted for the alternate visual themes. The CSS game-card art is original and deliberately illustrative rather than a screenshot of unavailable gameplay.

## Boundaries

This iteration establishes layout and identity choices. No production ad unit, external analytics, user accounts, backend, database, APK or published store listing is included.

## Verification in the initial iteration

- Production TypeScript/Vite build and service worker generation passed.
- Chromium smoke test at 390×844 and 1440×1000: all themes applied, reload persistence, game save and filter, keyboard dialog dismissal, Arabic RTL, offline reload after service worker activation, no horizontal overflow, no page errors.
- Theme previews were captured from the actual running production build. Native Android packaging and device testing remain future work.
