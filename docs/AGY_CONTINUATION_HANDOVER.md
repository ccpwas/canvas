# Antigravity (AGY) Continuation Handover — `Canvas`

> **Purpose:** Feed this file directly into a new local `agy` chat so it has 100% of the context, design decisions, architecture, asset inventory, user preferences, and immediate next tasks from our remote session.

---

## 1. Project Identity & Live Links
- **App Name (Site-wide & PWA):** `Canvas` (strictly `"Canvas"`, NOT `"Evolving Canvas"`).
- **Local App Directory:** `tactile-canvas/` (inside this zip).
- **GitHub Repository:** `https://github.com/ccpwas/canvas` (public, user account `ccpwas`, branches: `main` + `gh-pages`).
- **Live Deployed URL:** `https://ccpwas.github.io/canvas/` (Next.js static export with `GITHUB_PAGES=true`, `basePath: "/canvas"`, `.nojekyll`).
- **User Context:** Location Hong Kong (Yuen Long demo), bilingual Cantonese / English communication style, musician & creative industry background (has network of indie musicians & visual artists, plans to curate presets + stems).

---

## 2. What Was Built & Decided Across This Chat (Complete Chronology)

### V1 → V2 → V3 → V4 Final Feature Set (All Live & Verified)
1. **Top Navigation & Controls (`src/components/TopNav.tsx`, `CanvasLiveView.tsx`):**
   - 3 tabs: **`Canvas`** (renamed from `Canvas · Live`), **`World Canvas`**, **`Visual Diary`**.
   - Direct **Mute / Unmute** button on both top bar (`#global-mute-btn`) and bottom-left dock (`#dock-mute-btn`).
   - Direct **`Living` / `Static`** toggle button on both `Canvas` and `Visual Diary` so users choose static original watercolor vs. subtle living animation at any time.
   - **Atmosphere Engine** selector (`Daylight`, `Golden Dusk`, `Soft Rain`, `Morning Mist`, `Midnight`) on `Canvas` & inside `Patch the Canvas` — transforms 1 base painting into 5 live weather/lighting moods at **zero extra image generation quota**.

2. **Neighbourhood Personalization — Yuen Long Demo (`src/lib/types.ts`, `public/scenes/`):**
   - Patching swatches are **location-scoped** to the user's current city/district.
   - Hong Kong (`HK`) features:
     - **元朗輕鐵 (`hk-yuenlong-lrt.jpg`)**
     - **南生圍 (`hk-namsangwai.jpg` & `hk-namsangwai-calm.jpg`)**
     - **Victoria Harbour Dusk (`hk-harbour-dusk.jpg`)**
     - **Rainy Wan Chai Tram (`hk-tram-rain.jpg`)**
   - **Dynamic Nam Sang Wai Rule (`resolveSceneImagePath`):** When `atmosphere === 'natural'` (`Daylight`), displays `hk-namsangwai.jpg` (with white egrets/birds). When ANY other weather/night atmosphere is selected (`golden-dusk`, `soft-rain`, `morning-mist`, `quiet-midnight`), automatically swaps to `hk-namsangwai-calm.jpg` (calm bird-free wetland).

3. **Subtle WebGL GLSL Living Motion + 2.5D Perspective Parallax (`src/lib/livingShaderEngine.ts`, `TornPaperCanvas.tsx`):**
   - Ported from the user's `motion-logic-handover.md` with their **exact strict constraints**:
     - **NO speed slider UI anywhere.**
     - **NO contour glow** (`uGlow` completely omitted so watercolor pigment stays natural).
     - **ALL animations must stay very subtle and slow** (meditative calm pace: dual-phase flow-map advection for clouds, shoreline-masked water ripples, slow foliage breeze, gentle breathing light).
     - **2.5D Perspective Parallax**: multi-depth GLSL projection + drag-to-tilt + mobile gyroscope + exponential spring damping (`1 - Math.exp(-10 * dt)`) + double-click recenter; cleanly flattens to `0°` in `Static` mode.

4. **World Canvas — Cloud-Free NASA Blue Marble 3D Satellite Earth (`src/lib/earthSphereRenderer.ts`, `WorldGlobeView.tsx`):**
   - Scrapped the old linear `Live Canvas Evolution` scrubber and old Diary World Canvas mode.
   - Real 2048px NASA Blue Marble satellite Earth (`public/scenes/earth-day.jpg`, **cloud layer removed** per user request so continents are crystal clear) rendered on a WebGL orthographic sphere with Rayleigh blue rim scattering and subtle starfield.
   - Filter pills: `All · 24h`, `Editing Now` (pulsing emerald beacons), `Past 24h` (amber beacons).
   - **Collapsible UI**: Mobile defaults to a thin collapsed bottom peek pill so the Earth is centered and unobstructed; tapping it or any city beacon expands the full preview card (`Listen` + `Open Canvas`). Desktop card is also collapsible.

5. **Indie Soundscape + Exclusive `Chamber` 5-Stem Studio Audio (`src/lib/audioEngine.ts`, `SoundscapePopover.tsx`):**
   - 5 Artist Presets:
     - **`Chamber`** (Hong Kong) — **5 exclusive real studio MP3 stems** (compressed from 147 MB raw WAVs from user's Google Drive to 13 MB total, 128 kbps 44.1 kHz stereo, 166.7s exact matched duration, sample-locked via `Tone.Player`):
       1. `Rhodes Chords` (`public/audio/chamber/stem_rhodes_chords.mp3`)
       2. `Sample Bed` (`public/audio/chamber/stem_sample_bed.mp3`)
       3. `Sub Bass` (`public/audio/chamber/stem_sub_bass.mp3`)
       4. `Minimal Perc` (`public/audio/chamber/stem_minimal_perc.mp3`)
       5. `Vox Chops` (`public/audio/chamber/stem_vox_chops.mp3`)
     - Plus 4 synthesized presets: `Hana K.` (Tokyo), `Sora T.` (Hong Kong), `Lukas M.` (Lisbon), `Elin V.` (Reykjavik).
   - Dynamic UI renders each preset's exact instrument names.
   - **Soundscape Preset selector is also inside `Patch the Canvas`** and broadcasts `artistPresetId` + `atmosphere` + `latestMix` over live sync so recipients hear the patch exactly as User A shared it.
   - **Audio Polish:**
     - Patching stem audition cleanly **solos the selected stem at gentle `0.55` volume** with zero overlapping chime chord.
     - Entering `Visual Diary` smoothly **fades out** outside Canvas music (`0.65s`).
     - Switching between Collected Memories smoothly **crossfades** to each memory's resolved artist preset & saved mix.
     - Leaving `Visual Diary` automatically fades out Diary sound and restores Canvas audio (if unmuted).
     - Mobile Soundscape popover toggle bug fixed (`mobileAnchorRef` checked in outside-click handler + close `X`).

6. **Visual Diary & Diary-Only Native Share `Export` (`VisualDiaryView.tsx`, `ExportKeepsakeModal.tsx`, `collageRenderer.ts`):**
   - Real Day-1 empty start, Private Note + Privacy Shield blur, Collected Memories grid, Day 8+ vaulted paywall.
   - **Export exists ONLY inside Visual Diary** (removed from Canvas) and renamed **`Export`** (removed `"Keepsake"`).
   - Aspect ratio toggle: **`9:16`** (`1080×1920` PNG / `720×1280` video) and **`3:4`** (`1080×1440` PNG / `720×960` video).
   - Exports **Static PNG** and **30-second Animated Video with muxed saved soundscape audio** (uses the memory's saved mix directly — redundant stem sliders removed from Export modal).
   - **Native Mobile Share Sheet** (`navigator.share({ files })`, like Spotify → Instagram Stories) with fresh-gesture `"Open Share Menu · 30s Video"` button for iOS/Android after 30s recording, plus desktop file download fallback.
   - Exported overlay & live preview include:
     - User's personal saved thought (`memory.privateNote`, CJK + English multi-line wrapped)
     - Editable **`@username`** (persisted in `AppState.username`)
     - **Image location** (e.g., `Yuen Long, HK`) + artist sound credit
     - Bottom editorial watermark **`C A N V A S`** (`"Evolved in ..."` completely removed).

7. **Live Multi-Device Sync & Safety (`src/lib/realtimeRoom.ts`, `src/lib/storage.ts`):**
   - Cross-device MQTT over WSS (`emqx` / `hivemq`) + `BroadcastChannel` + QR code room sharing (`?room=XXXXXX`) with **`Leave Room`** button (disconnects cleanly, mints fresh 6-char room code, resets shared canvas cleanly while preserving local Visual Diary).
   - **Layer 3 Gentle Crisis Support Card** (EN + Traditional/Simplified Chinese): keeps crisis notes private and displays HK `18111`, The Samaritans `2389 2222`, Open Up, and `findahelpline.com`.

---

## 3. Running & Deploying Locally
```bash
cd tactile-canvas
npm install
npm run dev                     # Local dev at http://localhost:3000
npm run build                   # Standard production build
GITHUB_PAGES=true npm run build # Static export to out/ with basePath "/canvas"
```
> **GitHub Pages Deploy Note:** Push `out/` with an empty `.nojekyll` file at the root of `gh-pages` branch on `ccpwas/canvas`.

---

## 4. Open / Pending Next Steps for the New Local AGY Chat
1. **Upload Updated Notes to Notion:** User connected Notion and asked to create a new subpage called **`Canvas`** under their current project's Notion board containing the V1 vs. Latest comparison (`docs/CANVAS_V1_VS_LATEST_NOTES.md`).
2. **Future Product Roadmap Discussed (Not Yet Built):**
   - **Duo Diary (`Me` | `Us` via QR Pair):** Keep QR pairing as a 1-on-1 trusted Duo Diary inside Visual Diary, visually separated from the strictly local `Me` diary.
   - **Lazy District Cache + Local Illustrator Submissions:** Scale neighbourhood personalization across HK 18 districts & global cities with shared `(district, base_scene)` caching + Atmosphere Engine.
   - **Further Local Skillset Workflows:** User is moving to local `agy` to use their local skillsets on top of this codebase.
