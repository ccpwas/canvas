import * as Tone from 'tone';
import {
  ArtistPreset,
  ArtistPresetId,
  assetPath,
  getArtistPreset,
  StemId,
  StemMix,
} from './types';

interface LoadedCustomStem {
  id: StemId;
  player: Tone.Player;
  gain: Tone.Gain;
}

/**
 * Modular Multi-Artist Tone.js Ambient Soundscape Engine.
 * Supports both:
 * 1. Real sample-locked studio audio stems (e.g., Chamber — 4 exclusive synced MP3 stems)
 * 2. Synthesized 5-stem ambient presets (Hana K., Sora T., Lukas M., Elin V.)
 */
class TactileAudioEngine {
  private initialized = false;
  private initializing: Promise<void> | null = null;
  private isPlaying = false;
  private isMuted = false;

  private masterGain: Tone.Gain | null = null;
  private synthBus: Tone.Gain | null = null;
  private customBus: Tone.Gain | null = null;
  private exportBus: Tone.Gain | null = null;
  private exportDest: MediaStreamAudioDestinationNode | null = null;
  private masterFilter: Tone.Filter | null = null;
  private masterReverb: Tone.Reverb | null = null;
  private analyser: Tone.Analyser | null = null;

  private stemGains: Record<StemId, Tone.Gain | null> = {
    cello: null,
    rhodes: null,
    air: null,
    guitar: null,
    rain: null,
  };

  private celloSynth: Tone.PolySynth | null = null;
  private rhodesSynth: Tone.PolySynth | null = null;
  private guitarSynth: Tone.PolySynth | null = null;
  private airNoise: Tone.Noise | null = null;
  private rainNoise: Tone.Noise | null = null;
  private chimeSynth: Tone.PolySynth | null = null;

  private loops: Tone.Loop[] = [];
  private activePreset: ArtistPreset = getArtistPreset('sora-hk');
  private currentMix: StemMix = { ...this.activePreset.defaultMix };
  private filterNorm = 0.65;
  private reverbNorm = 0.52;

  // Cached real audio stems per custom preset ID
  private customPresetCache = new Map<ArtistPresetId, LoadedCustomStem[]>();
  private activeCustomPresetId: ArtistPresetId | null = null;
  private loadingStems = false;
  private loadingListeners = new Set<(loading: boolean) => void>();

  public subscribeLoading(listener: (loading: boolean) => void): () => void {
    this.loadingListeners.add(listener);
    listener(this.loadingStems);
    return () => {
      this.loadingListeners.delete(listener);
    };
  }

  private setLoadingStems(loading: boolean) {
    this.loadingStems = loading;
    this.loadingListeners.forEach((fn) => fn(loading));
  }

  public async ensureStarted(): Promise<boolean> {
    if (typeof window === 'undefined') return false;
    try {
      await Tone.start();
      if (!this.initialized) {
        if (!this.initializing) {
          this.initializing = this.setupGraph();
        }
        await this.initializing;
      }
      if (!this.isPlaying) {
        this.startTransport();
      }
      if (this.activePreset.customStems?.length) {
        await this.activateCustomStems(this.activePreset);
      }
      return true;
    } catch {
      return false;
    }
  }

  public getAudioCaptureStream(): MediaStream | null {
    return this.exportDest?.stream ?? null;
  }

  public async prepareExportAudio(
    presetId: ArtistPresetId,
    mix: StemMix
  ): Promise<MediaStream | null> {
    const ok = await this.ensureStarted();
    if (!ok) return null;
    this.activePreset = getArtistPreset(presetId);
    this.setMix(mix);
    Tone.getTransport().bpm.rampTo(this.activePreset.bpm, 0.2);

    if (this.activePreset.customStems?.length) {
      await this.activateCustomStems(this.activePreset);
    } else {
      this.customBus?.gain.rampTo(0, 0.15);
      this.stopAllCustomStems();
      this.synthBus?.gain.rampTo(1, 0.2);
    }
    this.setMix(mix);
    return this.exportDest?.stream ?? null;
  }

  private async setupGraph(): Promise<void> {
    const transport = Tone.getTransport();
    transport.bpm.value = this.activePreset.bpm;

    this.analyser = new Tone.Analyser('fft', 32);
    this.masterGain = new Tone.Gain(0).toDestination();
    this.masterGain.connect(this.analyser);

    // Dedicated MediaStream tap for muxing live stem audio into exported animated video
    this.exportBus = new Tone.Gain(0.9);
    try {
      const rawCtx = Tone.getContext().rawContext as AudioContext;
      if (typeof rawCtx.createMediaStreamDestination === 'function') {
        this.exportDest = rawCtx.createMediaStreamDestination();
        this.exportBus.connect(this.exportDest as unknown as Tone.InputNode);
      }
    } catch {
      this.exportDest = null;
    }

    // Clean dedicated bus for real mastered audio stems (e.g., Chamber)
    this.customBus = new Tone.Gain(0).connect(this.masterGain);
    this.customBus.connect(this.exportBus);

    // Synth bus with warm reverb + lowpass
    this.synthBus = new Tone.Gain(1).connect(this.masterGain);
    this.synthBus.connect(this.exportBus);

    this.masterReverb = new Tone.Reverb({
      decay: 5.2,
      preDelay: 0.04,
      wet: 0.45,
    }).connect(this.synthBus);

    this.masterFilter = new Tone.Filter({
      type: 'lowpass',
      frequency: 1950,
      rolloff: -12,
      Q: 0.8,
    }).connect(this.masterReverb);

    // 5 Synth Stem gains
    this.stemGains.cello = new Tone.Gain(this.currentMix.cello * 0.4).connect(this.masterFilter);
    this.stemGains.rhodes = new Tone.Gain(this.currentMix.rhodes * 0.34).connect(this.masterFilter);
    this.stemGains.guitar = new Tone.Gain(this.currentMix.guitar * 0.32).connect(this.masterFilter);
    this.stemGains.air = new Tone.Gain(this.currentMix.air * 0.14).connect(this.masterFilter);
    this.stemGains.rain = new Tone.Gain(this.currentMix.rain * 0.15).connect(this.masterFilter);

    // 1. Soft Cello
    this.celloSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'fatsawtooth', count: 3, spread: 18 },
      envelope: { attack: 1.5, decay: 0.8, sustain: 0.75, release: 2.8 },
    });
    const celloWarmth = new Tone.Filter({ type: 'lowpass', frequency: 660, rolloff: -24 });
    this.celloSynth.connect(celloWarmth);
    celloWarmth.connect(this.stemGains.cello);

    // 2. Warm Rhodes
    this.rhodesSynth = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 2,
      modulationIndex: 1.35,
      oscillator: { type: 'sine' },
      modulation: { type: 'triangle' },
      envelope: { attack: 0.05, decay: 1.4, sustain: 0.32, release: 2.2 },
      modulationEnvelope: { attack: 0.04, decay: 0.6, sustain: 0.1, release: 1.2 },
    });
    const rhodesChorus = new Tone.Chorus({
      frequency: 0.45,
      delayTime: 3.2,
      depth: 0.42,
      wet: 0.32,
    }).start();
    this.rhodesSynth.connect(rhodesChorus);
    rhodesChorus.connect(this.stemGains.rhodes);

    // 3. Acoustic Guitar
    this.guitarSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.015, decay: 1.1, sustain: 0.08, release: 1.6 },
    });
    const guitarBody = new Tone.Filter({ type: 'lowpass', frequency: 1450, rolloff: -12 });
    this.guitarSynth.connect(guitarBody);
    guitarBody.connect(this.stemGains.guitar);

    // 4. Ambient Air
    this.airNoise = new Tone.Noise('pink');
    const airFilter = new Tone.AutoFilter({
      frequency: 0.08,
      baseFrequency: 240,
      octaves: 2.2,
      filter: { type: 'bandpass', Q: 1.2, rolloff: -12 },
    }).start();
    this.airNoise.connect(airFilter);
    airFilter.connect(this.stemGains.air);

    // 5. Rain & Vinyl
    this.rainNoise = new Tone.Noise('brown');
    const rainHP = new Tone.Filter({ type: 'highpass', frequency: 620, rolloff: -12 });
    const rainLP = new Tone.Filter({ type: 'lowpass', frequency: 3400, rolloff: -12 });
    this.rainNoise.connect(rainHP);
    rainHP.connect(rainLP);
    rainLP.connect(this.stemGains.rain);

    // Tactile Chime (always connected to masterGain via gentle reverb)
    const chimeReverb = new Tone.Reverb({ decay: 3.2, wet: 0.38 }).connect(this.masterGain);
    this.chimeSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'sine' },
      envelope: { attack: 0.02, decay: 1.2, sustain: 0.1, release: 2.2 },
    }).connect(chimeReverb);

    // Musical loops reading dynamically from this.activePreset (when synth preset active)
    let celloStep = 0;
    const celloLoop = new Tone.Loop((time) => {
      if (this.activePreset.customStems?.length) return;
      const chords = this.activePreset.celloChords;
      const chord = chords[celloStep % chords.length];
      this.celloSynth?.triggerAttackRelease(chord, '1m', time, 0.46);
      celloStep += 1;
    }, '2m');

    let rhodesStep = 0;
    const rhodesLoop = new Tone.Loop((time) => {
      if (this.activePreset.customStems?.length) return;
      const voicings = this.activePreset.rhodesVoicings;
      const notes = voicings[rhodesStep % voicings.length];
      notes.forEach((n, idx) => {
        this.rhodesSynth?.triggerAttackRelease(n, '2n', time + idx * 0.09, 0.32);
      });
      rhodesStep += 1;
    }, '1m');

    let guitarStep = 0;
    const guitarLoop = new Tone.Loop((time) => {
      if (this.activePreset.customStems?.length) return;
      const arp = this.activePreset.guitarArp;
      const note = arp[guitarStep % arp.length];
      this.guitarSynth?.triggerAttackRelease(note, '8n', time, 0.24);
      guitarStep += 1;
    }, '4n');

    this.loops = [celloLoop, rhodesLoop, guitarLoop];
    this.applyAtmosphere(this.filterNorm, this.reverbNorm);
    this.initialized = true;
  }

  private startTransport(): void {
    const transport = Tone.getTransport();
    this.loops.forEach((loop) => loop.start(0));
    if (this.airNoise && this.airNoise.state !== 'started') {
      this.airNoise.start();
    }
    if (this.rainNoise && this.rainNoise.state !== 'started') {
      this.rainNoise.start();
    }
    if (transport.state !== 'started') {
      transport.start('+0.05');
    }
    this.isPlaying = true;
    const targetGain = this.isMuted ? 0 : 0.88;
    this.masterGain?.gain.rampTo(targetGain, 0.8);
  }

  private stopAllCustomStems(): void {
    this.customPresetCache.forEach((stems) => {
      stems.forEach((s) => {
        try {
          if (s.player.state === 'started') {
            s.player.stop();
          }
        } catch {
          // ignore
        }
      });
    });
    this.activeCustomPresetId = null;
  }

  private async activateCustomStems(preset: ArtistPreset): Promise<void> {
    if (!this.initialized || !this.customBus || !preset.customStems?.length) return;

    // Already playing this custom preset
    if (this.activeCustomPresetId === preset.id) {
      this.synthBus?.gain.rampTo(0, 0.25);
      this.customBus.gain.rampTo(1, 0.35);
      return;
    }

    // Crossfade synth bus out smoothly
    this.synthBus?.gain.rampTo(0, 0.35);
    this.stopAllCustomStems();

    let loaded = this.customPresetCache.get(preset.id);
    if (!loaded) {
      this.setLoadingStems(true);
      try {
        const items: LoadedCustomStem[] = await Promise.all(
          preset.customStems.map(
            (stemDef) =>
              new Promise<LoadedCustomStem>((resolve, reject) => {
                const gain = new Tone.Gain((this.currentMix[stemDef.id] ?? 0.8) * 0.92).connect(
                  this.customBus!
                );
                const player = new Tone.Player({
                  url: assetPath(stemDef.audioPath),
                  loop: true,
                  autostart: false,
                  onload: () => resolve({ id: stemDef.id, player, gain }),
                  onerror: (err) => reject(err),
                }).connect(gain);
              })
          )
        );
        this.customPresetCache.set(preset.id, items);
        loaded = items;
      } catch {
        this.setLoadingStems(false);
        return;
      } finally {
        this.setLoadingStems(false);
      }
    }

    // Verify user didn't switch presets while buffers were loading
    if (this.activePreset.id !== preset.id || !loaded) return;

    // Sample-accurate synchronized start for all 4 stems!
    const syncStart = Tone.now() + 0.08;
    loaded.forEach((s) => {
      s.gain.gain.value = (this.currentMix[s.id] ?? 0.8) * 0.92;
      if (s.player.state === 'started') {
        s.player.stop();
      }
      s.player.start(syncStart);
    });

    this.activeCustomPresetId = preset.id;
    this.customBus.gain.rampTo(1, 0.45);
  }

  public setArtistPreset(presetId: ArtistPresetId, applyDefaultMix = true): void {
    this.activePreset = getArtistPreset(presetId);
    if (applyDefaultMix) {
      this.setMix(this.activePreset.defaultMix);
    }

    if (!this.initialized) return;

    Tone.getTransport().bpm.rampTo(this.activePreset.bpm, 0.6);

    if (this.activePreset.customStems?.length) {
      void this.activateCustomStems(this.activePreset);
    } else {
      // Switch cleanly back to synthesized preset
      this.customBus?.gain.rampTo(0, 0.35);
      setTimeout(() => {
        if (!this.activePreset.customStems?.length) {
          this.stopAllCustomStems();
        }
      }, 380);
      this.synthBus?.gain.rampTo(1, 0.45);
    }
  }

  public setMix(mix: StemMix): void {
    this.currentMix = { ...mix };
    if (!this.initialized) return;

    // Update synth stems
    this.stemGains.cello?.gain.rampTo(mix.cello * 0.4, 0.2);
    this.stemGains.rhodes?.gain.rampTo(mix.rhodes * 0.34, 0.2);
    this.stemGains.guitar?.gain.rampTo(mix.guitar * 0.32, 0.2);
    this.stemGains.air?.gain.rampTo(mix.air * 0.14, 0.2);
    this.stemGains.rain?.gain.rampTo(mix.rain * 0.15, 0.2);

    // Update active custom audio stems (e.g., Chamber's 4 real tracks)
    if (this.activeCustomPresetId) {
      const customStems = this.customPresetCache.get(this.activeCustomPresetId);
      customStems?.forEach((s) => {
        s.gain.gain.rampTo((mix[s.id] ?? 0) * 0.92, 0.16);
      });
    }
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (!this.initialized || !this.masterGain) return;
    this.masterGain.gain.rampTo(muted ? 0 : 0.88, 0.35);
  }

  public fadeOut(durationSec = 0.65): void {
    if (!this.initialized || !this.masterGain) return;
    this.masterGain.gain.rampTo(0, durationSec);
  }

  public fadeIn(durationSec = 0.65): void {
    if (!this.initialized || !this.masterGain || this.isMuted) return;
    this.masterGain.gain.rampTo(0.88, durationSec);
  }

  public async playMemorySound(presetId: ArtistPresetId, mix: StemMix): Promise<boolean> {
    const ok = await this.ensureStarted();
    if (!ok) return false;
    this.activePreset = getArtistPreset(presetId);
    Tone.getTransport().bpm.rampTo(this.activePreset.bpm, 0.3);

    if (this.activePreset.customStems?.length) {
      await this.activateCustomStems(this.activePreset);
    } else {
      this.customBus?.gain.rampTo(0, 0.25);
      this.stopAllCustomStems();
      this.synthBus?.gain.rampTo(1, 0.35);
    }
    this.setMix(mix);
    this.isMuted = false;
    this.masterGain?.gain.rampTo(0.88, 0.55);
    return true;
  }

  public applyAtmosphere(xNorm: number, yNorm: number): void {
    this.filterNorm = Math.max(0, Math.min(1, xNorm));
    this.reverbNorm = Math.max(0, Math.min(1, yNorm));
    if (!this.initialized) return;
    const freq = 380 * Math.pow(12, this.filterNorm);
    this.masterFilter?.frequency.rampTo(freq, 0.18);
    if (this.masterReverb) {
      this.masterReverb.wet.rampTo(0.2 + this.reverbNorm * 0.65, 0.18);
    }
  }

  public async playTakeChime(): Promise<void> {
    const ok = await this.ensureStarted();
    if (!ok || this.isMuted || !this.chimeSynth) return;
    const now = Tone.now();
    this.chimeSynth.triggerAttackRelease('E4', '4n', now, 0.28);
    this.chimeSynth.triggerAttackRelease('A4', '2n', now + 0.11, 0.24);
    this.chimeSynth.triggerAttackRelease('C5', '2n', now + 0.22, 0.18);
  }

  public async playGiveBackChord(stem: StemId): Promise<void> {
    const ok = await this.ensureStarted();
    if (!ok || this.isMuted || !this.chimeSynth) return;
    // Skip synthetic chime over real studio audio stems so it never clashes
    if (this.activePreset.customStems?.length) return;
    const now = Tone.now();
    const chordMap: Record<StemId, string[]> = {
      rhodes: ['C4', 'E4', 'G4', 'B4'],
      cello: ['A3', 'E4', 'A4', 'C5'],
      guitar: ['D4', 'A4', 'D5', 'F5'],
      air: ['G3', 'D4', 'A4', 'E5'],
      rain: ['E4', 'G4', 'B4', 'D5'],
    };
    chordMap[stem].forEach((note, i) => {
      this.chimeSynth?.triggerAttackRelease(note, '2n', now + i * 0.08, 0.22);
    });
  }

  /**
   * Cleanly solos the selected stem while auditioning inside Patch the Canvas
   * so it never clashes or overlaps with the full background mix.
   */
  public async previewStem(stem: StemId): Promise<void> {
    const ok = await this.ensureStarted();
    if (!ok || this.isMuted) return;
    const soloMix: StemMix = {
      cello: stem === 'cello' ? 0.55 : 0,
      rhodes: stem === 'rhodes' ? 0.55 : 0,
      guitar: stem === 'guitar' ? 0.55 : 0,
      air: stem === 'air' ? 0.55 : 0,
      rain: stem === 'rain' ? 0.55 : 0,
    };
    this.setMix(soloMix);
  }

  public getWaveformBars(count = 7): number[] {
    if (!this.initialized || !this.analyser || this.isMuted || !this.isPlaying) {
      const t = Date.now() * 0.0025;
      return Array.from({ length: count }, (_, i) => {
        const centerDist = Math.abs(i - (count - 1) / 2) / (count / 2);
        return Math.max(0.18, 0.42 - centerDist * 0.2 + Math.sin(t + i * 0.8) * 0.1);
      });
    }
    const values = this.analyser.getValue() as Float32Array;
    const bars: number[] = [];
    for (let i = 0; i < count; i++) {
      const idx = Math.min(
        values.length - 1,
        Math.floor((i / count) * (values.length * 0.6)) + 1
      );
      const db = values[idx];
      const norm = Number.isFinite(db) ? Math.max(0.16, Math.min(1, (db + 88) / 56)) : 0.25;
      bars.push(norm);
    }
    return bars;
  }
}

export const audioEngine = new TactileAudioEngine();
