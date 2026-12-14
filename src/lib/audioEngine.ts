import * as Tone from 'tone';
import { StemId, StemMix } from './types';

/**
 * Modular 80 BPM Tone.js ambient soundscape engine.
 * Synthesizes 3 warm, harmonic stems in A minor / C major pentatonic
 * with zero external audio file dependencies. Designed so real indie
 * artist .mp3/.wav URLs can be swapped into stem channels in Phase 2.
 */
class TactileAudioEngine {
  private initialized = false;
  private initializing: Promise<void> | null = null;
  private isPlaying = false;
  private isMuted = false;

  private masterGain: Tone.Gain | null = null;
  private masterFilter: Tone.Filter | null = null;
  private masterReverb: Tone.Reverb | null = null;
  private analyser: Tone.Analyser | null = null;

  private stemGains: Record<StemId, Tone.Gain | null> = {
    cello: null,
    rhodes: null,
    air: null,
  };

  private celloSynth: Tone.PolySynth | null = null;
  private rhodesSynth: Tone.PolySynth | null = null;
  private airNoise: Tone.Noise | null = null;
  private airFilter: Tone.AutoFilter | null = null;
  private chimeSynth: Tone.PolySynth | null = null;

  private loops: Tone.Loop[] = [];
  private currentMix: StemMix = { cello: 0.78, rhodes: 0.68, air: 0.82 };
  private filterNorm = 0.65;
  private reverbNorm = 0.52;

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
      return true;
    } catch {
      return false;
    }
  }

  private async setupGraph(): Promise<void> {
    const transport = Tone.getTransport();
    transport.bpm.value = 80;

    this.analyser = new Tone.Analyser('fft', 32);
    this.masterGain = new Tone.Gain(0).toDestination();
    this.masterGain.connect(this.analyser);

    this.masterReverb = new Tone.Reverb({
      decay: 5.5,
      preDelay: 0.04,
      wet: 0.45,
    }).connect(this.masterGain);

    this.masterFilter = new Tone.Filter({
      type: 'lowpass',
      frequency: 1850,
      rolloff: -12,
      Q: 0.8,
    }).connect(this.masterReverb);

    // Stem gains
    this.stemGains.cello = new Tone.Gain(this.currentMix.cello * 0.42).connect(this.masterFilter);
    this.stemGains.rhodes = new Tone.Gain(this.currentMix.rhodes * 0.36).connect(this.masterFilter);
    this.stemGains.air = new Tone.Gain(this.currentMix.air * 0.16).connect(this.masterFilter);

    // 1. Soft Cello — warm bowed pad in A minor / C major
    this.celloSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'fatsawtooth', count: 3, spread: 18 },
      envelope: {
        attack: 1.6,
        decay: 0.8,
        sustain: 0.75,
        release: 2.8,
      },
    });
    const celloWarmth = new Tone.Filter({ type: 'lowpass', frequency: 680, rolloff: -24 });
    this.celloSynth.connect(celloWarmth);
    celloWarmth.connect(this.stemGains.cello);

    // 2. Warm Rhodes — mellow electric piano voicings
    this.rhodesSynth = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 2,
      modulationIndex: 1.4,
      oscillator: { type: 'sine' },
      modulation: { type: 'triangle' },
      envelope: {
        attack: 0.06,
        decay: 1.4,
        sustain: 0.35,
        release: 2.4,
      },
      modulationEnvelope: {
        attack: 0.04,
        decay: 0.6,
        sustain: 0.1,
        release: 1.2,
      },
    });
    const rhodesChorus = new Tone.Chorus({
      frequency: 0.5,
      delayTime: 3.2,
      depth: 0.45,
      wet: 0.35,
    }).start();
    this.rhodesSynth.connect(rhodesChorus);
    rhodesChorus.connect(this.stemGains.rhodes);

    // 3. Ambient Air — gentle pink noise sculpted through slow resonant filter
    this.airNoise = new Tone.Noise('pink');
    this.airFilter = new Tone.AutoFilter({
      frequency: 0.08,
      baseFrequency: 240,
      octaves: 2.4,
      filter: { type: 'bandpass', Q: 1.2, rolloff: -12 },
    }).start();
    this.airNoise.connect(this.airFilter);
    this.airFilter.connect(this.stemGains.air);

    // 4. Tactile Chime — delicate harmonic note on Take Piece / Give Back
    this.chimeSynth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'sine' },
      envelope: {
        attack: 0.02,
        decay: 1.2,
        sustain: 0.1,
        release: 2.2,
      },
    }).connect(this.masterReverb);

    // Musical loops synced to 80 BPM (A minor / C major pentatonic)
    const celloChords = [
      ['A2', 'E3'],
      ['F2', 'C3'],
      ['C2', 'G2'],
      ['G2', 'D3'],
    ];
    let celloStep = 0;
    const celloLoop = new Tone.Loop((time) => {
      const chord = celloChords[celloStep % celloChords.length];
      this.celloSynth?.triggerAttackRelease(chord, '1m', time, 0.48);
      celloStep += 1;
    }, '2m');

    const rhodesVoicings = [
      ['A3', 'C4', 'E4', 'G4'],
      ['F3', 'A3', 'C4', 'E4'],
      ['C3', 'G3', 'B3', 'D4'],
      ['G3', 'B3', 'D4', 'E4'],
      ['A3', 'D4', 'E4'],
      ['E3', 'G3', 'C4', 'D4'],
    ];
    let rhodesStep = 0;
    const rhodesLoop = new Tone.Loop((time) => {
      const notes = rhodesVoicings[rhodesStep % rhodesVoicings.length];
      notes.forEach((n, idx) => {
        this.rhodesSynth?.triggerAttackRelease(n, '2n', time + idx * 0.09, 0.34);
      });
      rhodesStep += 1;
    }, '1m');

    this.loops = [celloLoop, rhodesLoop];
    this.applyAtmosphere(this.filterNorm, this.reverbNorm);
    this.initialized = true;
  }

  private startTransport(): void {
    const transport = Tone.getTransport();
    this.loops.forEach((loop) => loop.start(0));
    if (this.airNoise && this.airNoise.state !== 'started') {
      this.airNoise.start();
    }
    if (transport.state !== 'started') {
      transport.start('+0.05');
    }
    this.isPlaying = true;
    const targetGain = this.isMuted ? 0 : 0.85;
    this.masterGain?.gain.rampTo(targetGain, 0.8);
  }

  public setMix(mix: StemMix): void {
    this.currentMix = { ...mix };
    if (!this.initialized) return;
    this.stemGains.cello?.gain.rampTo(mix.cello * 0.42, 0.25);
    this.stemGains.rhodes?.gain.rampTo(mix.rhodes * 0.36, 0.25);
    this.stemGains.air?.gain.rampTo(mix.air * 0.16, 0.25);
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (!this.initialized || !this.masterGain) return;
    this.masterGain.gain.rampTo(muted ? 0 : 0.85, 0.35);
  }

  public getIsActive(): boolean {
    return this.initialized && this.isPlaying && !this.isMuted;
  }

  public applyAtmosphere(xNorm: number, yNorm: number): void {
    this.filterNorm = Math.max(0, Math.min(1, xNorm));
    this.reverbNorm = Math.max(0, Math.min(1, yNorm));
    if (!this.initialized) return;
    // Map xNorm (0..1) -> 380 Hz .. 4600 Hz (exponential feel)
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
    const now = Tone.now();
    const chordMap: Record<StemId, string[]> = {
      rhodes: ['C4', 'E4', 'G4', 'B4'],
      cello: ['A3', 'E4', 'A4', 'C5'],
      air: ['G3', 'D4', 'A4', 'E5'],
    };
    chordMap[stem].forEach((note, i) => {
      this.chimeSynth?.triggerAttackRelease(note, '2n', now + i * 0.08, 0.22);
    });
  }

  public async previewStem(stem: StemId): Promise<void> {
    const ok = await this.ensureStarted();
    if (!ok || this.isMuted) return;
    const boost: StemMix = {
      cello: stem === 'cello' ? 0.92 : Math.max(0.32, this.currentMix.cello * 0.72),
      rhodes: stem === 'rhodes' ? 0.92 : Math.max(0.32, this.currentMix.rhodes * 0.72),
      air: stem === 'air' ? 0.92 : Math.max(0.35, this.currentMix.air * 0.75),
    };
    this.setMix(boost);
    this.playGiveBackChord(stem);
  }

  public getWaveformBars(count = 7): number[] {
    if (!this.initialized || !this.analyser || this.isMuted || !this.isPlaying) {
      // Gentle breathing idle values
      const t = Date.now() * 0.0025;
      return Array.from({ length: count }, (_, i) => {
        const centerDist = Math.abs(i - (count - 1) / 2) / (count / 2);
        return Math.max(0.18, (0.45 - centerDist * 0.22) + Math.sin(t + i * 0.8) * 0.12);
      });
    }
    const values = this.analyser.getValue() as Float32Array;
    const bars: number[] = [];
    for (let i = 0; i < count; i++) {
      const idx = Math.min(values.length - 1, Math.floor((i / count) * (values.length * 0.6)) + 1);
      const db = values[idx];
      // db roughly -100 .. -18
      const norm = Number.isFinite(db) ? Math.max(0.16, Math.min(1, (db + 88) / 56)) : 0.25;
      bars.push(norm);
    }
    return bars;
  }

  public getAverageAmplitude(): number {
    const bars = this.getWaveformBars(8);
    return bars.reduce((a, b) => a + b, 0) / bars.length;
  }
}

export const audioEngine = new TactileAudioEngine();
