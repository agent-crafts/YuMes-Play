# YuMes Play

**Mobile-first PWA gaming hub** — one link, endless fun.

YuMes Play is a gaming sub-brand of YuMes, using the original brand mark and forest green / lime identity from [YuMes-Prototype](https://github.com/agent-crafts/YuMes-Prototype). The app combines a modern mobile interface with retro arcade artwork.

## Appearance

- Dark (default): deep forest green, lime highlights.
- Light: soft paper, white cards, green actions.

Both modes share the original logo, typography system, responsive layout and controls. The appearance preference persists on the device.

## Run locally

Requires Node.js 22.12+.

```sh
npm ci
npm run dev
```

Verify the production build and offline shell:

```sh
npm run build
npm run preview
```

Service worker registration takes place in the production build. Use HTTPS or localhost for PWA installation. The browser determines whether native install prompts are offered.

## What's in this iteration

- Responsive app shell: bottom navigation on mobile, sidebar on desktop.
- Home, game library, journey and local profile; catalog category and saved filters.
- English and Arabic (LTR / RTL), Light/Dark appearance and local preference persistence.
- Original YuMes mark and favicon, pixel-inspired cover art and installable PWA icons, manifest and service worker.
- No backend, database, login, analytics or advertising dependencies.

The three game cards are explicitly development previews (Neon Rush, Mind Flip, Color Panic). XP, coins, journey and achievements have empty-state layouts only. Phaser gameplay, progression, monetization and Capacitor are deferred.

## Project structure

```text
src/
  app/          Application shell and navigation
  components/   Reusable presentation components
  core/         Theme definitions, localization, catalog, preferences
  styles/       Theme tokens and responsive styles
public/
  art/          Original hero artwork
  brand/        Original YuMes SVG brand mark and favicon
  icons/        Installable and maskable app icons
docs/
  design.md     Brand source, design tokens and verification
  previews/     Screenshots of the running app
```

## Appearance previews

![YuMes Play dark and light modes](docs/previews/appearance.webp)

[Dark mode](docs/previews/dark.webp) · [Light mode](docs/previews/light.webp) · [Desktop](docs/previews/desktop.webp)
