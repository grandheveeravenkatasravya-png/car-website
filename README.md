# NOCTIS — Electric Grand Tourers

A minimal, single-page scrollytelling website for **NOCTIS**, a fictional electric car brand. Built with plain HTML, CSS, and vanilla JavaScript — zero frameworks, zero build tools, and zero external runtime libraries.

## Overview

- **Pinned Scroll-Scrubbed Canvas Sequences:** Full-viewport `<canvas>` sequences scrubbed smoothly (`lerp 0.15`, `devicePixelRatio` capped at `2`) for the Hero (`600vh`, `448` frames) and Dismantle (`350vh`, `150` frames) sections, with `cover`-fit on landscape and `contain`-fit on portrait viewports.
- **Sequential Preloader & Streaming:** Decodes Hero frames `0001`–`0040` before revealing the page, then streams remaining Hero and Dismantle frames sequentially in the background with a nearest-loaded-frame fallback.
- **Responsive Mobile Frame Sets:** Automatically selects `960×540` mobile WebP sequences below `768px` and `1600×900` desktop WebP sequences at `768px` and above.
- **Strict Flat Design System:** Near-black `#07080A` (`--asphalt`), `#121418` (`--graphite`), `#EDEAE4` (`--bone`), `#CFE3FF` (`--xenon`), `#E1251B` (`--taillight`), `1px` hairlines, and Google Fonts (`Archivo` variable width `100..125`, `Inter`, `JetBrains Mono`) — with no gradients, blur, glassmorphism, or drop shadows.
- **Interactive Lineup Accordion:** Five models (`01 GT-E`, `02 S`, `03 X`, `04 R`, `05 ONE`) with hover debounce (`80ms`), keyboard arrow navigation (`aria-expanded`), color finish swatches, and a reservation panel.
- **Global Details & Accessibility:** `8 fps` offscreen film-grain overlay, desktop-only morphing `"headlight"` cursor (`VIEW`, `RESERVE`, `OPEN`, `CONFIGURE`), scroll-direction hiding navigation bar, and `@media (prefers-reduced-motion: reduce)` static chapter fallbacks.

## Project Structure

```text
.
├── index.html                  # Semantic single-page markup
├── styles.css                  # Design tokens, sticky stage layout, accordion & reduced-motion styles
├── config.js                   # Tunable section heights, chapter ranges, frame counts, callouts & lineup data
├── main.js                     # Preloader, single-rAF canvas loop, HUD telemetry, cursor & interactions
├── assets/
│   ├── cars/                   # 1600×900 WebP studio side profiles (gt-e, s, x, r, one)
│   └── frames/
│       ├── hero/               # 448 WebP frames (1600×900, q78)
│       ├── hero-mobile/        # 448 WebP frames (960×540, q72)
│       ├── dismantle/          # 150 WebP frames (1600×900, q78)
│       └── dismantle-mobile/   # 150 WebP frames (960×540, q72)
├── clip1frame/                 # Source frames for hero clip 1 (150 JPGs)
├── clip-2frame/                # Source frames for hero clip 2 (150 JPGs)
├── clip-3frame/                # Source frames for hero clip 3 (150 JPGs)
└── flow-clipframe/             # Source frames for dismantle sequence (150 JPGs)
```

## Running Locally

Serve the repository root with any static HTTP server (for example, Python's built-in server or VS Code Live Server):

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## Configuration

All timing, scroll lengths, frame counts, asset paths, Hero telemetry ranges, Dismantle SVG callout percentage coordinates (`BODY`, `LIGHT`, `DRIVE`, `BATTERY`), and Lineup vehicle specs can be adjusted in `config.js` via `window.NOCTIS_CONFIG`.

## Notes

- `assets/cars/s.webp`, `assets/cars/r.webp`, and `assets/cars/one.webp` are studio WebP renders; `assets/cars/gt-e.webp` and `assets/cars/x.webp` currently use `assets/frames/dismantle/frame_0001.webp` as placeholders.
- **NOCTIS** is a fictional electric vehicle brand created for design and engineering demonstration.
