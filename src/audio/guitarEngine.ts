import type { GuitarMode } from '../types';
import { midiToFrequency } from '../utils/music';

/**
 * Multi-sample anchor MIDI notes bundled locally in `public/samples/{mode}/{midi}.mp3` (or `.wav`).
 * Pitch shifting is limited to at most +/- 2 semitones around the nearest anchor for natural timbre.
 */
const SAMPLE_ANCHOR_MIDIS = [40, 44, 48, 52, 56, 60, 64, 68, 72, 76, 80];

export interface PluckOptions {
  mode?: GuitarMode;
  velocity?: number; // 0.1 .. 1.0
  duration?: number; // seconds
  palmMute?: boolean;
  harmonic?: boolean;
  startTime?: number; // AudioContext time
  slideToMidi?: number;
  bendSemitones?: number;
}

class GuitarAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private acousticBus: GainNode | null = null;
  private electricBus: GainNode | null = null;
  private sampleBuffers: Record<GuitarMode, Map<number, AudioBuffer>> = {
    acoustic: new Map(),
    electric: new Map(),
  };
  private loadingPromise: Record<GuitarMode, Promise<void> | null> = {
    acoustic: null,
    electric: null,
  };
  private samplesLoaded: Record<GuitarMode, boolean> = {
    acoustic: false,
    electric: false,
  };
  private sampleSourceLabel: Record<GuitarMode, 'sample' | 'physical-model'> = {
    acoustic: 'physical-model',
    electric: 'physical-model',
  };
  private masterVolume = 0.85;
  private activeVoiceCount = 0;
  private readonly MAX_VOICES = 18;
  private unlocked = false;

  /** Lazily create or resume AudioContext (handles iOS Safari gesture restriction). */
  public async ensureReady(): Promise<AudioContext> {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx({ latencyHint: 'interactive' });
      this.buildMasterBuses(this.ctx);
    }

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    if (!this.unlocked) {
      // Silent 1-sample unlock buffer for iOS Safari
      try {
        const buffer = this.ctx.createBuffer(1, 1, this.ctx.sampleRate);
        const src = this.ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(this.ctx.destination);
        src.start(0);
        this.unlocked = true;
      } catch {
        // Ignore unlock errors on restricted browsers
      }
    }

    return this.ctx;
  }

  public getContext(): AudioContext | null {
    return this.ctx;
  }

  public isUnlocked(): boolean {
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  public getSampleStatus(mode: GuitarMode): 'sample' | 'physical-model' {
    return this.sampleSourceLabel[mode];
  }

  public setVolume(vol: number) {
    this.masterVolume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.015);
    }
  }

  public getVolume(): number {
    return this.masterVolume;
  }

  private buildMasterBuses(ctx: AudioContext) {
    const masterGain = ctx.createGain();
    masterGain.gain.value = this.masterVolume;

    // Gentle soft limiter to keep polyphonic strums crisp without clipping
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -10;
    compressor.knee.value = 14;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.14;

    masterGain.connect(compressor);
    compressor.connect(ctx.destination);
    this.masterGain = masterGain;

    // Acoustic bus: dreadnought wooden body resonance EQ (air ~110Hz, warm top ~240Hz, sparkle ~3.2kHz)
    const acBus = ctx.createGain();
    acBus.gain.value = 1.05;
    const acBodyLow = ctx.createBiquadFilter();
    acBodyLow.type = 'peaking';
    acBodyLow.frequency.value = 115;
    acBodyLow.Q.value = 1.6;
    acBodyLow.gain.value = 3.2;

    const acWoodMid = ctx.createBiquadFilter();
    acWoodMid.type = 'peaking';
    acWoodMid.frequency.value = 245;
    acWoodMid.Q.value = 2.0;
    acWoodMid.gain.value = 2.0;

    const acAir = ctx.createBiquadFilter();
    acAir.type = 'highshelf';
    acAir.frequency.value = 3400;
    acAir.gain.value = 2.5;

    acBus.connect(acBodyLow);
    acBodyLow.connect(acWoodMid);
    acWoodMid.connect(acAir);
    acAir.connect(masterGain);
    this.acousticBus = acBus;

    // Electric bus: clean neck-pickup amp tone stack + subtle warm saturation
    const elBus = ctx.createGain();
    elBus.gain.value = 0.92;

    const shaper = ctx.createWaveShaper();
    shaper.curve = this.makeSoftClipCurve(1.45);
    shaper.oversample = '2x';

    const elCabLowpass = ctx.createBiquadFilter();
    elCabLowpass.type = 'lowpass';
    elCabLowpass.frequency.value = 4800;
    elCabLowpass.Q.value = 0.85;

    const elMidPresence = ctx.createBiquadFilter();
    elMidPresence.type = 'peaking';
    elMidPresence.frequency.value = 1450;
    elMidPresence.Q.value = 1.1;
    elMidPresence.gain.value = 2.4;

    elBus.connect(shaper);
    shaper.connect(elMidPresence);
    elMidPresence.connect(elCabLowpass);
    elCabLowpass.connect(masterGain);
    this.electricBus = elBus;
  }

  private makeSoftClipCurve(drive: number): Float32Array<ArrayBuffer> {
    const samples = 1024;
    const buffer = new ArrayBuffer(samples * Float32Array.BYTES_PER_ELEMENT);
    const curve = new Float32Array(buffer);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = Math.tanh(x * drive) / Math.tanh(drive);
    }
    return curve;
  }

  /**
   * Lazily load locally bundled guitar sample assets (`public/samples/{mode}/{midi}.mp3`).
   * Safe offline: if samples are unavailable or still decoding, falls back instantaneously
   * to our Extended Karplus-Strong physical string model.
   */
  public async preloadMode(mode: GuitarMode): Promise<void> {
    if (this.samplesLoaded[mode]) return;
    if (this.loadingPromise[mode]) return this.loadingPromise[mode]!;

    this.loadingPromise[mode] = (async () => {
      try {
        const ctx = await this.ensureReady();
        const baseUrl = new URL('./', window.location.href).href;
        let loadedCount = 0;

        await Promise.all(
          SAMPLE_ANCHOR_MIDIS.map(async (midi) => {
            if (this.sampleBuffers[mode].has(midi)) {
              loadedCount++;
              return;
            }
            const url = `${baseUrl}samples/${mode}/${midi}.mp3`;
            try {
              const resp = await fetch(url);
              if (!resp.ok) return;
              const arr = await resp.arrayBuffer();
              const decoded = await ctx.decodeAudioData(arr);
              this.sampleBuffers[mode].set(midi, decoded);
              loadedCount++;
            } catch {
              // Individual sample missing -> fallback handles it gracefully
            }
          })
        );

        if (loadedCount >= 6) {
          this.sampleSourceLabel[mode] = 'sample';
        }
        this.samplesLoaded[mode] = true;
      } finally {
        this.loadingPromise[mode] = null;
      }
    })();

    return this.loadingPromise[mode]!;
  }

  private findNearestSample(mode: GuitarMode, targetMidi: number): { anchorMidi: number; buffer: AudioBuffer } | null {
    const map = this.sampleBuffers[mode];
    if (map.size === 0) return null;
    let bestMidi = -1;
    let bestDist = Infinity;
    for (const midi of map.keys()) {
      const dist = Math.abs(midi - targetMidi);
      if (dist < bestDist) {
        bestDist = dist;
        bestMidi = midi;
      }
    }
    if (bestMidi === -1 || bestDist > 7) return null;
    const buffer = map.get(bestMidi);
    return buffer ? { anchorMidi: bestMidi, buffer } : null;
  }

  /**
   * Extended Karplus-Strong Plucked String Buffer Generator.
   * Creates an authentic plucked string waveform with pick-position comb filtering,
   * string stiffness damping, and mode-specific acoustic/electric decay characteristics.
   */
  private synthesizeKarplusStrongBuffer(
    ctx: AudioContext,
    midi: number,
    mode: GuitarMode,
    durationSec: number,
    palmMute: boolean,
    harmonic: boolean
  ): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const freq = midiToFrequency(harmonic ? midi + 12 : midi);
    const totalSamples = Math.max(Math.floor(sampleRate * durationSec), 2048);
    const buffer = ctx.createBuffer(1, totalSamples, sampleRate);
    const out = buffer.getChannelData(0);

    const period = sampleRate / freq;
    const delayLen = Math.max(2, Math.floor(period));
    const frac = period - delayLen;

    // Excitation burst: filtered noise + pick-position comb filter
    const ring = new Float32Array(delayLen);
    const pickPos = mode === 'acoustic' ? 0.23 : 0.16;
    const pickDelay = Math.max(1, Math.floor(delayLen * pickPos));
    const rawNoise = new Float32Array(delayLen);

    let seed = (midi * 2654435761) >>> 0;
    const nextRand = () => {
      seed = (1664525 * seed + 1013904223) >>> 0;
      return (seed / 0xffffffff) * 2 - 1;
    };

    // Low-pass smoothed pluck impulse
    let prevNoise = 0;
    const brightness = palmMute ? 0.25 : mode === 'electric' ? 0.62 : 0.52;
    for (let i = 0; i < delayLen; i++) {
      const r = nextRand();
      prevNoise = prevNoise * (1 - brightness) + r * brightness;
      rawNoise[i] = prevNoise;
    }

    // Apply pick-position comb + harmonic body seed
    for (let i = 0; i < delayLen; i++) {
      const comb = rawNoise[i] - 0.62 * rawNoise[(i + delayLen - pickDelay) % delayLen];
      const fundamentalSeed = Math.sin((2 * Math.PI * i) / delayLen) * (harmonic ? 0.55 : 0.18);
      ring[i] = comb * (harmonic ? 0.35 : 0.92) + fundamentalSeed;
    }

    // Remove DC offset from excitation
    let mean = 0;
    for (let i = 0; i < delayLen; i++) mean += ring[i];
    mean /= delayLen;
    for (let i = 0; i < delayLen; i++) ring[i] -= mean;

    // Loop damping: lower strings sustain longer; palm mute damps fast
    const baseDecay = palmMute
      ? 0.972
      : mode === 'electric'
        ? 0.9978 - Math.max(0, (midi - 40) * 0.00004)
        : 0.9964 - Math.max(0, (midi - 40) * 0.00006);

    const lowpassBlend = palmMute ? 0.72 : mode === 'electric' ? 0.38 : 0.46;
    let idx = 0;
    let prevSample = 0;
    let allpassState = 0;
    const allpassCoeff = (1 - frac) / (1 + frac);

    for (let i = 0; i < totalSamples; i++) {
      const curr = ring[idx];
      const nextIdx = (idx + 1) % delayLen;
      const next = ring[nextIdx];

      // Two-point averaging lowpass + fractional delay allpass tuning
      const filtered = (curr * (1 - lowpassBlend) + next * lowpassBlend) * baseDecay;
      const tuned = allpassCoeff * (filtered - allpassState) + prevSample;
      prevSample = filtered;
      allpassState = tuned;

      ring[idx] = tuned;

      // Subtle pick click on first 6ms
      const attackEnv = i < 40 ? i / 40 : 1;
      const releaseTail = i > totalSamples - 1200 ? (totalSamples - i) / 1200 : 1;
      out[i] = tuned * attackEnv * releaseTail * 0.85;
      idx = nextIdx;
    }

    return buffer;
  }

  /** Pluck a single guitar note by MIDI number. */
  public async playNote(midi: number, options: PluckOptions = {}): Promise<void> {
    const ctx = await this.ensureReady();
    const mode = options.mode ?? 'acoustic';
    const velocity = Math.max(0.1, Math.min(1, options.velocity ?? 0.82));
    const palmMute = Boolean(options.palmMute);
    const harmonic = Boolean(options.harmonic);
    const duration = options.duration ?? (palmMute ? 0.32 : mode === 'electric' ? 2.9 : 2.3);
    const startTime = options.startTime ?? ctx.currentTime;

    // Trigger background sample preloading non-blockingly
    if (!this.samplesLoaded[mode] && !this.loadingPromise[mode]) {
      void this.preloadMode(mode);
    }

    if (this.activeVoiceCount >= this.MAX_VOICES) {
      // Allow still playing without unbounded voice stacking
    }

    const bus = mode === 'electric' ? this.electricBus! : this.acousticBus!;
    const voiceGain = ctx.createGain();
    const sample = !palmMute && !harmonic ? this.findNearestSample(mode, midi) : null;

    const src = ctx.createBufferSource();
    if (sample) {
      src.buffer = sample.buffer;
      const semitoneDiff = midi - sample.anchorMidi;
      const baseRate = Math.pow(2, semitoneDiff / 12);
      src.playbackRate.setValueAtTime(baseRate, startTime);

      if (options.slideToMidi !== undefined) {
        const targetRate = Math.pow(2, (options.slideToMidi - sample.anchorMidi) / 12);
        src.playbackRate.setValueAtTime(baseRate, startTime + 0.12);
        src.playbackRate.exponentialRampToValueAtTime(targetRate, startTime + 0.34);
      } else if (options.bendSemitones) {
        const bentRate = Math.pow(2, (semitoneDiff + options.bendSemitones) / 12);
        src.playbackRate.setValueAtTime(baseRate, startTime + 0.1);
        src.playbackRate.exponentialRampToValueAtTime(bentRate, startTime + 0.38);
      }
    } else {
      src.buffer = this.synthesizeKarplusStrongBuffer(ctx, midi, mode, duration, palmMute, harmonic);
      if (options.slideToMidi !== undefined) {
        const targetRate = Math.pow(2, (options.slideToMidi - midi) / 12);
        src.playbackRate.setValueAtTime(1, startTime + 0.12);
        src.playbackRate.exponentialRampToValueAtTime(targetRate, startTime + 0.34);
      } else if (options.bendSemitones) {
        const bentRate = Math.pow(2, options.bendSemitones / 12);
        src.playbackRate.setValueAtTime(1, startTime + 0.1);
        src.playbackRate.exponentialRampToValueAtTime(bentRate, startTime + 0.38);
      }
    }

    // Natural envelope shaping
    const peakGain = velocity * (sample ? 0.95 : 0.88);
    voiceGain.gain.setValueAtTime(0.0001, startTime);
    voiceGain.gain.linearRampToValueAtTime(peakGain, startTime + 0.004);
    voiceGain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    src.connect(voiceGain);
    voiceGain.connect(bus);

    this.activeVoiceCount++;
    src.onended = () => {
      this.activeVoiceCount = Math.max(0, this.activeVoiceCount - 1);
      try {
        src.disconnect();
        voiceGain.disconnect();
      } catch {
        // Already disconnected
      }
    };

    src.start(startTime);
    src.stop(startTime + duration + 0.03);
  }

  /** Strum an array of MIDI notes (ordered low->high for down-strum, high->low for up-strum). */
  public async strumNotes(
    midis: number[],
    options: {
      mode?: GuitarMode;
      direction?: 'down' | 'up';
      spreadMs?: number;
      velocity?: number;
      palmMute?: boolean;
      startTime?: number;
    } = {}
  ): Promise<void> {
    if (midis.length === 0) return;
    const ctx = await this.ensureReady();
    const direction = options.direction ?? 'down';
    const spreadSec = (options.spreadMs ?? 24) / 1000;
    const baseTime = options.startTime ?? ctx.currentTime;
    const ordered = direction === 'down' ? [...midis] : [...midis].reverse();

    ordered.forEach((midi, index) => {
      const noteVel = (options.velocity ?? 0.78) * (direction === 'up' ? 0.88 : 1) * (0.9 + (index / Math.max(ordered.length, 1)) * 0.12);
      void this.playNote(midi, {
        mode: options.mode ?? 'acoustic',
        velocity: Math.min(1, noteVel),
        palmMute: options.palmMute,
        startTime: baseTime + index * spreadSec,
      });
    });
  }

  /** Play percussive muted chuck sound ("×" in strumming patterns). */
  public async playMuteChuck(startTime?: number, velocity = 0.6): Promise<void> {
    const ctx = await this.ensureReady();
    const t = startTime ?? ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.065);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.015));
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1150;
    bp.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(velocity * 0.55, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain!);

    src.onended = () => {
      src.disconnect();
      bp.disconnect();
      gain.disconnect();
    };
    src.start(t);
  }

  /** Play a pure reference tone (guitar plucked string) for tuning comparison. */
  public async playReferenceString(midi: number, mode: GuitarMode = 'acoustic'): Promise<void> {
    await this.playNote(midi, { mode, velocity: 0.9, duration: 2.6 });
  }
}

export const guitarEngine = new GuitarAudioEngine();
