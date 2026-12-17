# Canvas — Updated Product & Engineering Notes (V1 vs. Latest)

- **App Name (Site-Wide & PWA):** `Canvas`
- **Live Web App (GitHub Pages):** https://ccpwas.github.io/canvas/
- **GitHub Repository:** https://github.com/ccpwas/canvas
- **Tech Stack:** Next.js 16.5.1 (App Router, Static Export), TypeScript, Tailwind CSS v4, Framer Motion, Tone.js, Custom WebGL GLSL Shaders (Living Watercolor + 2.5D Parallax + Cloud-Free Satellite Earth), MQTT over WSS + BroadcastChannel, QRCode, MediaRecorder, Web Share API (`navigator.share`).

---

## 1. Executive Summary: Evolution from V1 to Latest

**V1** was a tactile audio-visual prototype built around a single torn-paper canvas, basic 3-stem synthetic ambient audio, a static diary preview, and a linear evolution scrubber.

**Latest (`Canvas`)** transforms the app into a living, neighbourhood-aware, multi-device mental health & creative sanctuary with:
- **Site-wide & PWA rebrand strictly to `Canvas`** (browser tab, Apple Web App title, PWA manifest, export watermark `C A N V A S`, and filenames).
- **Hong Kong / Yuen Long local watercolor presets** (`元朗輕鐵` & `南生圍`), including **automatic daytime vs. night/weather artwork switching** (Nam Sang Wai shows egrets/birds in `Daylight`, and swaps to the calm bird-free wetland painting in `Golden Dusk`, `Soft Rain`, `Morning Mist`, and `Midnight`).
- **Subtle WebGL GLSL Living Motion + 2.5D Perspective Parallax + real-time Atmosphere Engine** (zero extra image generation quota, zero contour glow, zero speed slider, slow meditative pacing, drag-to-tilt + mobile gyroscope + exponential spring damping) + direct **`Living` / `Static`** view toggle.
- **5 Indie Artist Soundscape Presets** including **`Chamber` (5 exclusive web-optimized studio MP3 stems — `Rhodes Chords`, `Sample Bed`, `Sub Bass`, `Minimal Perc`, `Vox Chops`, compressed 91% from 147 MB WAVs to 13 MB MP3s, sample-locked sync)** + Soundscape Preset selector right inside **`Patch the Canvas`** (synced live to all peers).
- **Realistic cloud-free NASA Blue Marble 3D Satellite Earth** on its own **`World Canvas`** tab with a **collapsible mobile bottom sheet (default collapsed peek pill)** and collapsible desktop card.
- **Clean musical audio UX**: gentle solo stem audition (`0.55`, zero chime clash) during Patching, smooth fade-out of Canvas audio when entering Visual Diary, smooth crossfade when switching Collected Memories, and automatic fade-out when leaving Diary.
- **Diary-only `Export`** featuring **`9:16` & `3:4`** aspect ratios, **Static PNG** & **30-second Animated Video with muxed saved soundscape audio**, **native mobile Share Sheet** (like Spotify → Instagram Stories), **user's personal saved thought**, **`@username` attribution**, **image location**, and **`C A N V A S`** bottom watermark (with `"Evolved in ..."` removed).
- **Live QR multi-device room sync with `Leave Room`** database isolation and **Layer 3 Gentle Crisis Support moderation** (HK `18111`, Samaritans `2389 2222`, Open Up, `findahelpline.com`).

---

## 2. Side-by-Side Comparison: V1 vs. Latest (`Canvas`)

| Area | V1 (Original Prototype) | Latest (`Canvas` — Live on GitHub Pages) |
| :--- | :--- | :--- |
| **Branding & PWA** | `Evolving Canvas` | Cleanly renamed site-wide & PWA-wide to **`Canvas`** (`layout.tsx`, `manifest.ts`, share sheet, `C A N V A S` watermark). |
| **Top Navigation** | `Canvas · Live` + `Visual Diary` (2 tabs) | 3 dedicated tabs: **`Canvas`**, **`World Canvas`**, **`Visual Diary`**, plus a **direct Mute / Unmute button** straight on the top bar & dock. |
| **Canvas Artwork & Location Personalization** | Mixed global scenes regardless of user's location. | **Location-scoped patching** for the user's city/district. HK features **元朗輕鐵 (`hk-yuenlong-lrt.jpg`)**, **南生圍 (`hk-namsangwai.jpg` / `hk-namsangwai-calm.jpg`)**, Victoria Harbour Dusk, and Rainy Wan Chai Tram. **Nam Sang Wai automatically swaps** between its daytime egret/bird painting (`Daylight`) and calm bird-free painting for night/rain/mist/dusk. |
| **Motion, Parallax & Atmosphere** | Static 2D torn-paper collage only. | **Custom WebGL GLSL Living Motion + 2.5D Perspective Parallax** (dual-phase flow clouds, shoreline-masked water ripples, slow foliage breeze, drag-to-tilt + mobile gyroscope + exponential spring damping; **zero contour glow, zero speed slider, slow meditative pacing**). **Atmosphere Engine** renders 5 live weather/light moods (`Daylight`, `Golden Dusk`, `Soft Rain`, `Morning Mist`, `Midnight`) on 1 base painting. Direct **`Living` / `Static`** toggle on Canvas & Diary. |
| **World Canvas** | Linear `Live Canvas Evolution` scrubber inside Diary. | **Scrapped old evolution scrubber.** Dedicated **`World Canvas`** tab with a **cloud-free 3D NASA Blue Marble Satellite Earth** (WebGL sphere, Rayleigh rim glow, starfield, `All · 24h` / `Editing Now` / `Past 24h` filters, pulsing beacons, and **collapsible mobile bottom sheet & desktop card**). |
| **Indie Soundscape & Studio Stems** | Single artist (`Hana K.`), 3 synthesized stems. | **5 Artist Presets**: **`Chamber` (5 exclusive web-optimized studio MP3 stems: `Rhodes Chords`, `Sample Bed`, `Sub Bass`, `Minimal Perc`, `Vox Chops`)** + 4 synth presets (`Hana K.`, `Sora T.`, `Lukas M.`, `Elin V.`). Dynamic sliders named to each preset's instruments. **Soundscape Preset picker also inside `Patch the Canvas`** and broadcast live with each patch. Fixed mobile popover toggle bug + close `X`. |
| **Audio Transitions & Patching UX** | Overlapping chime chord during Patching; Canvas music bled into Diary; Diary sound didn't pause/switch cleanly. | **Clean solo stem audition (`0.55`, zero chime clash)** during Patching; **smooth 0.65s fade-out** of Canvas music entering Diary; **smooth crossfade** across Collected Memories by resolved artist preset; automatic fade-out leaving Diary. |
| **Multi-Device Sync & QR Pairing** | Single-device localStorage demo only. | **Live Cross-Device Sync** via MQTT over WSS + BroadcastChannel + QR Code room sharing (`?room=XXXXXX`). Includes **`Leave Room`** to mint a fresh isolated room & canvas database while keeping local Visual Diary intact. |
| **Moderation & Safety** | Basic abusive keyword filter only. | **Layer 1 + Layer 3 Gentle Crisis Support Card** (EN + Traditional/Simplified Chinese): keeps crisis notes private and displays **HK `18111`**, **The Samaritans `2389 2222`**, **Open Up (24/7 Chat)**, and **`findahelpline.com`**. |
| **Visual Diary & Export / Share** | Pre-populated demo memories; `Export Keepsake` (9:16 static PNG only, also exposed on Canvas). | **Real Day-1 empty sanctuary** (grows only from real Take & Give actions, Privacy Shield blur, Day 8+ vaulted paywall). **Export exists ONLY in Visual Diary** and is renamed **`Export`**. Supports **`9:16` & `3:4`**, **Static PNG** & **30-second Animated Video with muxed saved soundscape audio**, **native mobile Share Sheet** (like Spotify → Instagram Stories), **user's personal saved thought**, **`@username`**, **image location** (e.g., `Yuen Long, HK`), and **`C A N V A S`** watermark (removed `"Evolved in ..."`). |

---

## 3. Core Architecture & Assets

- **`src/lib/livingShaderEngine.ts`** — Subtle WebGL GLSL watercolor motion, 2.5D multi-depth parallax, and 5-mode Atmosphere Engine (with 2D fallback).
- **`src/lib/earthSphereRenderer.ts`** — Cloud-free WebGL NASA Blue Marble satellite Earth sphere with Rayleigh rim glow.
- **`src/lib/audioEngine.ts`** — Hybrid Tone.js synth + sample-locked studio MP3 stem engine + `MediaStreamAudioDestinationNode` capture for 30s audio-muxed video export.
- **`src/lib/collageRenderer.ts`** — Torn-paper deckle compositor, atmosphere-aware image resolver (`resolveSceneImagePath`), Static PNG (`9:16` / `3:4`), and 30s audio-muxed `MediaRecorder` video exporter with CJK/English text wrapping, `@username`, image location, and `C A N V A S` watermark.
- **`src/lib/realtimeRoom.ts`** — Cross-device MQTT over WSS + BroadcastChannel sync (syncs patches, `artistPresetId`, `atmosphere`, `latestMix`, and presence).
- **`public/audio/chamber/`** — 5 web-optimized 128 kbps stereo MP3 stems (2.6 MB each, 166.7s exact matched duration).
- **`public/scenes/`** — Yuen Long LRT, Nam Sang Wai (daytime bird + calm weather variants), 4 HK scenes, 7 global scenes, and NASA `earth-day.jpg`.

---

## 4. Planned Next-Phase Ideas Discussed
1. **Duo Diary (`Me` | `Us` via QR Pair):** Keep the QR pairing feature as an intimate 1-on-1 shared sanctuary inside Visual Diary, visually separated from the strictly local `Me` personal diary, with archive-on-leave safety.
2. **Lazy District Cache + Local Artist Submissions:** Scale neighbourhood personalization across all 18 HK districts & global cities using `(district, base_scene)` shared caching + Atmosphere Engine overlays + curated local illustrator submissions to keep image generation cost near zero.
3. **Notion Sync:** Upload this comparison note under the user's current Notion project board as a new subpage called **`Canvas`**.
