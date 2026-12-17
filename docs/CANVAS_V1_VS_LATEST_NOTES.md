# Canvas (Evolving Canvas) — Updated Product & Engineering Notes (V1 vs. Latest)

- **Live Web App (GitHub Pages):** https://ccpwas.github.io/canvas/
- **GitHub Repository:** https://github.com/ccpwas/canvas
- **Tech Stack:** Next.js 16.5.1 (App Router, Static Export), TypeScript, Tailwind CSS v4, Framer Motion, Tone.js, Custom WebGL GLSL Shaders (Living Watercolor + 2.5D Parallax + Satellite Earth), MQTT over WSS + BroadcastChannel, QRCode, MediaRecorder.

---

## 1. Executive Summary: Evolution from V1 to Latest (V4)

**V1** was a tactile audio-visual prototype built around a single torn-paper canvas, basic 3-stem synthetic ambient audio, a static diary preview, and a linear evolution scrubber.

**Latest (V4)** transforms Canvas into a living, location-aware, multi-device mental health & creative sanctuary with:
- **Neighbourhood-level Hong Kong / Yuen Long watercolor presets** (including dynamic daytime vs. night/weather artwork swaps),
- **Subtle WebGL GLSL Living Motion + 2.5D Perspective Parallax + real-time Atmosphere Engine** (zero extra image generation quota),
- **Real sample-locked studio audio stems (`Chamber` — 5 exclusive MP3 stems)** alongside 4 multi-artist synthetic soundscape presets,
- **A realistic cloud-free NASA Blue Marble 3D Satellite Earth** (`World Canvas` dedicated tab with collapsible mobile/desktop city cards),
- **True multi-device live QR room sync with `Leave Room` database isolation**,
- **Layer 3 Gentle Crisis Support moderation** (with HK `18111`, Samaritans `2389 2222`, Open Up, and international helplines),
- **Diary-only `Export`** supporting **`9:16` & `3:4`**, **Static PNG**, and **30-second audio-muxed Animated Video** using each memory's saved stem mix.

---

## 2. Side-by-Side Comparison: V1 vs. Latest (V4)

| Area | V1 (Original Prototype) | Latest (V4 — Live on GitHub Pages) |
| :--- | :--- | :--- |
| **Top Navigation** | `Canvas · Live` + `Visual Diary` (2 tabs) | 3 dedicated tabs: **`Canvas`**, **`World Canvas`**, **`Visual Diary`**, plus a **direct Mute / Unmute button** straight on the top bar & dock (never buried in menus). |
| **Canvas Artwork & Location Personalization** | Global mixed scenes (London, Lisbon, etc.) regardless of user's location. | **Location-scoped patching** for the user's current city/district. Hong Kong features **元朗輕鐵 (`hk-yuenlong-lrt.jpg`)**, **南生圍 (`hk-namsangwai.jpg`)**, Victoria Harbour Dusk, and Rainy Wan Chai Tram. **Nam Sang Wai automatically swaps** between its daytime egret/bird painting (`Daylight`) and calm bird-free wetland painting (`Golden Dusk`, `Soft Rain`, `Morning Mist`, `Midnight`). |
| **Motion, Parallax & Atmosphere** | Static 2D torn-paper collage only. | **Custom WebGL GLSL Living Motion + 2.5D Perspective Parallax** (dual-phase flow clouds, shoreline-masked water ripples, slow foliage breeze, drag-to-tilt + mobile gyroscope + exponential spring damping, **zero contour glow, zero speed slider, slow meditative pacing**). **Atmosphere Engine** dynamically renders 5 weather/light moods (`Daylight`, `Golden Dusk`, `Soft Rain`, `Morning Mist`, `Midnight`) on top of 1 base painting (0 extra image gen quota). Direct **`Living` / `Static`** toggle on Canvas & Diary. |
| **World Canvas** | Linear `Live Canvas Evolution` scrubber inside Diary / Canvas. | **Scrapped old evolution scrubber.** Replaced with a dedicated **`World Canvas`** tab featuring a **realistic cloud-free 3D NASA Blue Marble Satellite Earth** (WebGL sphere with drag-to-spin, Rayleigh atmospheric rim, starfield, `All · 24h` / `Editing Now` / `Past 24h` filters, pulsing live beacons, and a **collapsible mobile bottom sheet & desktop card** so the Earth stays unobstructed). |
| **Indie Soundscape & Audio Engine** | Single artist (`Hana K.`), 3 synthesized stems. | **5 Indie Artist Presets** with selector: **`Chamber` (5 exclusive web-optimized studio MP3 stems — `Rhodes Chords`, `Sample Bed`, `Sub Bass`, `Minimal Perc`, `Vox Chops`, 113 MB WAV → 13 MB MP3, sample-locked sync)** + 4 synthesized presets (`Hana K.`, `Sora T.`, `Lukas M.`, `Elin V.` with 5 stems each). Dynamic UI renders each preset's exact instrument names. Fixed mobile popover toggle bug + added close `X`. |
| **Audio Transitions & Patching UX** | Overlapping chime chord during Patching; Canvas music bled into Visual Diary; Diary sound stayed on when switching tabs or cards. | **Clean stem soloing** at a gentle `0.55` level during Patching (zero chime clash); **smooth 0.65s fade-out** of Canvas music when entering Visual Diary; **smooth crossfade** between Collected Memories by resolved artist preset; automatic fade-out when leaving Diary. |
| **Multi-Device Sync & QR Pairing** | Single-device localStorage demo only. | **Live Cross-Device Sync** via MQTT over WSS + BroadcastChannel + QR Code room sharing (`?room=XXXXXX`). Includes **`Leave Room`** button to cleanly disconnect and mint a fresh isolated room & canvas database while preserving local Visual Diary. Future roadmap: Duo Diary (`Me` \| `Us`). |
| **Note Moderation & Mental Health Safety** | Basic abusive keyword filter only. | **Layer 1 + Layer 3 Gentle Crisis Support Card** (EN + Traditional/Simplified Chinese signals): keeps crisis notes private and displays **HK 24h `18111`**, **The Samaritans `2389 2222`**, **Open Up (24/7 Chat)**, and **`findahelpline.com`**. |
| **Visual Diary & Export** | Pre-populated demo memories; `Export Keepsake` (9:16 static PNG only, also exposed on Canvas). | **Real Day-1 empty sanctuary** (grows only from real Take & Give actions, Privacy Shield blur, Day 8+ vaulted paywall). **Export moved exclusively to Visual Diary** and renamed **`Export`**. Supports **`9:16` & `3:4`**, **`Static` / `Animated`** preview toggle, **Static PNG**, and **30-second Animated Video with muxed saved soundscape audio**. |

---

## 3. Key Architecture & Asset Highlights

### Web-Optimized Audio Stems (`public/audio/chamber/`)
- `stem_rhodes_chords.mp3` (2.6 MB, 128 kbps 44.1 kHz stereo, 166.7s)
- `stem_sample_bed.mp3` (2.6 MB)
- `stem_sub_bass.mp3` (2.6 MB)
- `stem_minimal_perc.mp3` (2.6 MB)
- `stem_vox_chops.mp3` (2.6 MB)
- *91% size reduction from 147 MB raw WAVs to 13 MB total, sample-locked via `Tone.Player` start scheduling.*

### New Visual Assets (`public/scenes/`)
- `hk-yuenlong-lrt.jpg` — Yuen Long Light Rail at golden dusk
- `hk-namsangwai.jpg` — Nam Sang Wai wetland pier with egrets (Daylight variant)
- `hk-namsangwai-calm.jpg` — Nam Sang Wai calm bird-free variant (Night / Dusk / Rain / Mist)
- `hk-harbour-dusk.jpg`, `hk-tram-rain.jpg`, `hk-peak-mist.jpg`, `hk-shek-o.jpg` — Hong Kong local collection
- `earth-day.jpg` — NASA Blue Marble 2048px satellite Earth texture (cloud-free)

### Core Modules
- `src/lib/livingShaderEngine.ts` — Subtle WebGL GLSL watercolor motion, 2.5D multi-depth parallax, and 5-mode Atmosphere Engine (with 2D fallback)
- `src/lib/earthSphereRenderer.ts` — Cloud-free WebGL satellite Earth sphere with Rayleigh rim glow
- `src/lib/audioEngine.ts` — Hybrid Tone.js synth + sample-locked studio stem engine + `MediaStreamAudioDestinationNode` capture for 30s video export
- `src/lib/collageRenderer.ts` — Torn-paper deckle compositor, atmosphere-aware image resolver, Static PNG (`9:16` / `3:4`), and 30s audio-muxed `MediaRecorder` video exporter
- `src/components/WorldGlobeView.tsx` — Dedicated 3D Earth view with collapsible mobile bottom sheet & desktop card
- `src/components/ExportKeepsakeModal.tsx` — Diary-only `Export` modal (`9:16` / `3:4`, Static PNG & 30s Animated Video with saved mix)

---

## 4. Planned Next-Phase Ideas (Post-V4 Discussion)
- **Duo Diary (`Me` | `Us` via QR Pair):** Evolve the QR room pairing feature into an intimate 1-on-1 shared sanctuary inside Visual Diary, visually separated from the strictly local `Me` personal diary, with archive-on-leave safety.
- **Lazy District Cache + Local Artist Submissions:** Scale neighbourhood personalization across all 18 HK districts (and global cities) using `(district, base_scene)` shared caching + Atmosphere Engine overlays + curated local illustrator submissions to keep image generation cost near zero.
