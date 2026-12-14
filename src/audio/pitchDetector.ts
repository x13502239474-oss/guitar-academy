import { CHORDS } from '../data/chords';
import { NOTE_NAMES_SHARP, normalizePitchClass } from '../utils/music';

export interface PitchDetectionResult {
  frequency: number;
  confidence: number; // 0..1 (higher is cleaner)
  rms: number;
}

/**
 * YIN Fundamental Frequency Estimator (de Cheveigné & Kawahara, 2002).
 * Tuned specifically for guitar range (65Hz – 1100Hz) with parabolic interpolation
 * and noise-gate rejection.
 */
export function detectPitchYIN(
  buffer: Float32Array,
  sampleRate: number,
  options: {
    minFreq?: number;
    maxFreq?: number;
    threshold?: number;
    rmsThreshold?: number;
  } = {}
): PitchDetectionResult | null {
  const minFreq = options.minFreq ?? 65; // slightly below Drop-D (73.42Hz)
  const maxFreq = options.maxFreq ?? 1100; // high guitar frets
  const threshold = options.threshold ?? 0.14;
  const rmsThreshold = options.rmsThreshold ?? 0.011;

  // 1. RMS energy noise gate
  let sumSq = 0;
  for (let i = 0; i < buffer.length; i++) {
    sumSq += buffer[i] * buffer[i];
  }
  const rms = Math.sqrt(sumSq / buffer.length);
  if (rms < rmsThreshold) {
    return null;
  }

  const halfLen = Math.floor(buffer.length / 2);
  const minTau = Math.max(2, Math.floor(sampleRate / maxFreq));
  const maxTau = Math.min(halfLen - 1, Math.ceil(sampleRate / minFreq));
  if (maxTau <= minTau) return null;

  // 2. Difference function d(tau)
  const diff = new Float32Array(maxTau + 1);
  for (let tau = 1; tau <= maxTau; tau++) {
    let sum = 0;
    for (let i = 0; i < halfLen; i++) {
      const delta = buffer[i] - buffer[i + tau];
      sum += delta * delta;
    }
    diff[tau] = sum;
  }

  // 3. Cumulative mean normalized difference function (CMNDF)
  const cmndf = new Float32Array(maxTau + 1);
  cmndf[0] = 1;
  let runningSum = 0;
  for (let tau = 1; tau <= maxTau; tau++) {
    runningSum += diff[tau];
    cmndf[tau] = runningSum > 0 ? (diff[tau] * tau) / runningSum : 1;
  }

  // 4. Absolute threshold search (first local minimum below threshold)
  let tauEstimate = -1;
  for (let tau = minTau; tau <= maxTau; tau++) {
    if (cmndf[tau] < threshold) {
      while (tau + 1 <= maxTau && cmndf[tau + 1] < cmndf[tau]) {
        tau++;
      }
      tauEstimate = tau;
      break;
    }
  }

  // Fallback: global minimum if still reasonably periodic
  if (tauEstimate === -1) {
    let minVal = Infinity;
    for (let tau = minTau; tau <= maxTau; tau++) {
      if (cmndf[tau] < minVal) {
        minVal = cmndf[tau];
        tauEstimate = tau;
      }
    }
    if (minVal > 0.28 || tauEstimate === -1) {
      return null;
    }
  }

  // 5. Parabolic interpolation around tauEstimate for sub-sample accuracy
  let betterTau = tauEstimate;
  if (tauEstimate > 1 && tauEstimate < maxTau) {
    const s0 = cmndf[tauEstimate - 1];
    const s1 = cmndf[tauEstimate];
    const s2 = cmndf[tauEstimate + 1];
    const denom = 2 * (2 * s1 - s2 - s0);
    if (Math.abs(denom) > 1e-8) {
      betterTau = tauEstimate + (s2 - s0) / denom;
    }
  }

  const frequency = sampleRate / betterTau;
  if (frequency < minFreq || frequency > maxFreq) return null;

  const confidence = Math.max(0, Math.min(1, 1 - cmndf[tauEstimate]));
  return { frequency, confidence, rms };
}

/**
 * Pitch stabilizer: median-of-5 + exponential moving average to prevent jittery needles
 * and reject single-frame octave glitches.
 */
export class PitchStabilizer {
  private history: number[] = [];
  private smoothed: number | null = null;
  private readonly windowSize = 5;

  public push(freq: number | null): number | null {
    if (freq === null) {
      this.history = [];
      this.smoothed = null;
      return null;
    }

    this.history.push(freq);
    if (this.history.length > this.windowSize) {
      this.history.shift();
    }

    const sorted = [...this.history].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];

    if (this.smoothed === null) {
      this.smoothed = median;
    } else {
      const ratio = median / this.smoothed;
      // Large intentional string switch (> 12% jump) resets smoothing immediately
      if (ratio > 1.12 || ratio < 0.89) {
        this.smoothed = median;
      } else {
        this.smoothed = this.smoothed * 0.68 + median * 0.32;
      }
    }
    return this.smoothed;
  }

  public reset() {
    this.history = [];
    this.smoothed = null;
  }
}

export interface ExperimentalChordMatch {
  chordId: string;
  chordName: string;
  score: number; // 0..1
  topPitchClasses: string[];
}

/**
 * Stage-2 Experimental Chromagram / Harmonic Pitch Class Profile (HPCP) analyzer.
 * Uses FFT magnitude spectrum from Web Audio AnalyserNode to estimate likely open chords.
 * NOTE: Susceptible to room noise & overtones; clearly labeled as experimental in UI.
 */
export function estimateChordFromSpectrum(
  freqDataDb: Float32Array,
  sampleRate: number,
  fftSize: number,
  candidateChordIds: string[] = ['C', 'G', 'D', 'A', 'E', 'Am', 'Em', 'Dm', 'F']
): ExperimentalChordMatch | null {
  const chroma = new Float32Array(12);
  const binHz = sampleRate / fftSize;

  let totalEnergy = 0;
  // Inspect guitar fundamental + lower harmonics range (75Hz .. 1200Hz)
  const minBin = Math.max(1, Math.floor(75 / binHz));
  const maxBin = Math.min(freqDataDb.length - 1, Math.ceil(1200 / binHz));

  for (let bin = minBin; bin <= maxBin; bin++) {
    const db = freqDataDb[bin];
    if (db < -68) continue;
    const mag = Math.pow(10, db / 20);
    const freq = bin * binHz;
    const midi = 69 + 12 * Math.log2(freq / 440);
    const pc = ((Math.round(midi) % 12) + 12) % 12;
    chroma[pc] += mag;
    totalEnergy += mag;
  }

  if (totalEnergy < 0.03) return null;

  // Normalize chroma vector
  let norm = 0;
  for (let i = 0; i < 12; i++) norm += chroma[i] * chroma[i];
  norm = Math.sqrt(norm);
  if (norm <= 1e-6) return null;
  for (let i = 0; i < 12; i++) chroma[i] /= norm;

  const rankedPCs = Array.from(chroma)
    .map((val, idx) => ({ pc: NOTE_NAMES_SHARP[idx], val }))
    .sort((a, b) => b.val - a.val)
    .slice(0, 3)
    .map((x) => x.pc);

  let best: ExperimentalChordMatch | null = null;
  const candidates = CHORDS.filter((c) => candidateChordIds.includes(c.id));

  for (const chord of candidates) {
    const template = new Float32Array(12);
    chord.notes.forEach((n, idx) => {
      const pcIdx = NOTE_NAMES_SHARP.indexOf(normalizePitchClass(n) as (typeof NOTE_NAMES_SHARP)[number]);
      if (pcIdx >= 0) {
        // Slightly weight the root note
        template[pcIdx] = idx === 0 ? 1.25 : 1.0;
      }
    });
    let tNorm = 0;
    for (let i = 0; i < 12; i++) tNorm += template[i] * template[i];
    tNorm = Math.sqrt(tNorm);

    let dot = 0;
    for (let i = 0; i < 12; i++) {
      dot += chroma[i] * (template[i] / (tNorm || 1));
    }

    if (!best || dot > best.score) {
      best = {
        chordId: chord.id,
        chordName: chord.name,
        score: dot,
        topPitchClasses: rankedPCs,
      };
    }
  }

  return best && best.score >= 0.56 ? best : null;
}
