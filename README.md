# YuMes Play

**Mobile-first PWA gaming hub** — one link, endless fun.

This is the first UI foundation, not a playable game release. Four visual directions are available through the palette button. They share the same app shell, accessible controls and catalog so the final identity can be selected without rewriting the product.

## Visual directions

| Theme | Primary palette | Direction |
| --- | --- | --- |
| Midnight Neon (initial preview) | Purple / cyan | Cinematic arcade |
| Solar Pop | Coral / warm cream | Friendly casual games |
| Pixel Lab | Lime / dark green | Retro arcade |
| Deep Orbit | Blue / mint | Futuristic gaming |

The selection is persisted on the device and is not a final brand decision.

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
- English and Arabic (LTR / RTL), four theme token sets and local preference persistence.
- Original illustrative game covers and hero image, app mark, installable manifest, app icons and service worker.
- No backend, database, login, analytics or advertising dependencies.

The three game cards are explicitly development previews (Neon Rush, Mind Flip, Color Panic). XP, coins, journey and achievements have empty-state layouts only. Phaser gameplay, progression, monetization and Capacitor are deferred until the identity/layout is approved.

## Project structure

```text
src/
  app/          Application shell and navigation
  components/   Reusable presentation components
  core/         Theme definitions, localization, catalog, preferences
  styles/       Theme tokens and responsive styles
public/
  art/          Optimized original hero artwork
  brand/        Draft brand mark
  icons/        Installable and maskable app icons
docs/
  design.md     Design direction and decisions
```

## Assets

The hero is original AI-generated artwork optimized as WebP; the logo is a draft vector mark, and the game preview illustrations are original CSS artwork.

### Theme previews

Select any direction using the palette button in the actual app.

![Four visual themes, left to right: Midnight Neon, Solar Pop, Pixel Lab, Deep Orbit](docs/previews/themes.webp)

[Midnight Neon](docs/previews/midnight.webp) · [Solar Pop](docs/previews/solar.webp) · [Pixel Lab](docs/previews/pixel.webp) · [Deep Orbit](docs/previews/ocean.webp)
