# Evolving Canvas — Tactile Audio-Visual Mental Health Sanctuary

A high-craft, Web-First responsive web application and PWA combining a living torn-paper collage canvas, a modular 80 BPM Tone.js indie soundscape, `1080×1920` lockscreen keepsake exports, and a privacy-protected Visual Diary.

- **Live Site (GitHub Pages):** https://ccpwas.github.io/canvas/

## Core Features

- **Canvas · Live:** Full-bleed procedural HTML5 `<canvas>` torn-paper collage with organic deckle edges, `Take Piece` peel-off animation, glowing cutout preview, texture swatches, indie stem layers, anonymous note moderation, and multi-tab `BroadcastChannel` realtime sync.
- **Indie Soundscape:** Zero-dependency 80 BPM Tone.js synthesizer (`Soft Cello`, `Warm Rhodes`, `Ambient Air`) with drag-to-shape filter/reverb atmosphere controls, audio-reactive concentric rings, and live Healing Plays attribution.
- **Visual Diary:** 7-day reverse trial (`Day 3 of 7`) featuring a `Live Canvas Evolution` scrubber (`HK → Tokyo → London → Now`), inline-editable private notes protected by `Privacy Shield` (`visibilitychange` auto-blur), and a calm Day 8+ `Safely Archived` vaulted paywall.
- **Export Keepsake:** Lossless `1080×1920` PNG wallpaper and Story card export with city evolution and artist attribution watermarks.
- **HKSTP Pitch Demo Controls:** Floating `Demo` popover to toggle trial/paywall state, simulate incoming global stranger patches, mute/unmute audio, or reset seeded state.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Build & GitHub Pages Static Export

Standard production build (Node/Vercel):

```bash
npm run build
```

Static export for GitHub Pages (`/canvas` base path):

```bash
GITHUB_PAGES=true npm run build
```
