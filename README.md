# Evolving Canvas (V2) — Tactile Audio-Visual Mental Health Sanctuary

A high-craft, Web-First responsive web application and PWA combining a hybrid hand-painted global watercolor collage × torn-paper canvas, a strict 3-state Take → Void → Patch ritual, an inline slide-up 80 BPM Tone.js indie soundscape mixer, `1080×1920` lockscreen keepsake exports, and a Personal-First Visual Diary with an opt-in World Canvas evolution mode.

- **Live Site (GitHub Pages):** https://ccpwas.github.io/canvas/

## What's New in V2

- **2-Tab Navigation:** Clean centered liquid-glass pill (`Canvas · Live` | `Visual Diary`) plus top-right `Demo` pill.
- **Hybrid Global Artwork:** 7 hand-painted watercolor/gouache global scenes (Sunlit Window by the Sea, Mediterranean Coastal Terrace, Hokkaido Snowy Dawn Cabin, Golden Hour Lisbon Tram, Rainy Lantern Alley, Sunlit Wildflower Hills, Crescent Moon Sea) interwoven with V2 deep-indigo (`#162032`), burnt-amber (`#B87333`), and cream (`#EFE7D6`) torn-paper bridging strips.
- **Strict 3-State Take → Void → Patch State Machine (`EXPLORE` → `TEARING` → `PATCHING`):**
  - `EXPLORE`: Uncluttered full-bleed canvas with peeling focal piece and `Take Piece` button (`Patch the Canvas` is completely hidden).
  - `TEARING`: Smooth peel-to-diary animation leaving a softly pulsing warm-amber torn-edge Void.
  - `PATCHING`: `Take Piece` hides and `Patch the Canvas` slides in with 4 mixed circular swatches (3 global paintings + 1 V2 amber watercolor paper texture), 3 synced 80 BPM stems, anonymous note input, and crisp white `Give Back` CTA.
- **Slide-Up `Indie Soundscape` Popover:** Clicking the bottom-left audio bar (`Sound by Hana K. — Tokyo` + live waveform) slides open a compact liquid-glass mixer directly over the canvas (`Soft Cello`, `Warm Rhodes`, `Ambient Air` + `★ 142 Healing Plays · Supporting Indie Artists`).
- **Visual Diary (Personal Sanctuary + World Canvas Add-On):**
  - **Mode A (`PERSONAL` — Default):** Collected hand-painted piece on torn-paper backing (`Play Sound`, `Export Keepsake`, `World Canvas`), `Private Note` + instant `Privacy Shield` (`blur(14px)` on both artwork & note), and 2×2 `Collected Memories` painted grid.
  - **Mode B (`WORLD_CANVAS` — Add-On):** Opt-in full-bleed global provenance view highlighting `Your Piece` in context with `← Back to My Diary` and the bottom-center `Live Canvas Evolution` scrubber (`HK → Tokyo → London → Now`).

## Local Development

```bash
npm install
npm run dev
```

## Build & GitHub Pages Static Export

```bash
# Standard build (Node/Vercel)
npm run build

# Static export for GitHub Pages (/canvas base path)
GITHUB_PAGES=true npm run build
```
