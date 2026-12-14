import type { FretPosition, TuningId, TuningPreset } from '../types';

export const NOTE_NAMES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
export const NOTE_NAMES_FLAT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const;

export const SOLFEGE_MAP: Record<string, string> = {
  C: 'Do',
  'C#': '#Do',
  Db: 'bRe',
  D: 'Re',
  'D#': '#Re',
  Eb: 'bMi',
  E: 'Mi',
  F: 'Fa',
  'F#': '#Fa',
  Gb: 'bSol',
  G: 'Sol',
  'G#': '#Sol',
  Ab: 'bLa',
  A: 'La',
  'A#': '#La',
  Bb: 'bSi',
  B: 'Si',
};

export function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function frequencyToMidiFloat(freq: number): number {
  if (freq <= 0) return 0;
  return 69 + 12 * Math.log2(freq / 440);
}

export function midiToNoteName(midi: number, preferFlat = false): string {
  const pcIndex = ((Math.round(midi) % 12) + 12) % 12;
  const octave = Math.floor(Math.round(midi) / 12) - 1;
  const names = preferFlat ? NOTE_NAMES_FLAT : NOTE_NAMES_SHARP;
  return `${names[pcIndex]}${octave}`;
}

export function midiToPitchClass(midi: number, preferFlat = false): string {
  const pcIndex = ((Math.round(midi) % 12) + 12) % 12;
  const names = preferFlat ? NOTE_NAMES_FLAT : NOTE_NAMES_SHARP;
  return names[pcIndex];
}

export function normalizePitchClass(pc: string): string {
  const map: Record<string, string> = {
    Db: 'C#',
    Eb: 'D#',
    Gb: 'F#',
    Ab: 'G#',
    Bb: 'A#',
  };
  return map[pc] ?? pc;
}

export function frequencyToCentsOffset(detectedFreq: number, targetFreq: number): number {
  if (detectedFreq <= 0 || targetFreq <= 0) return 0;
  return 1200 * Math.log2(detectedFreq / targetFreq);
}

export const TUNING_PRESETS: Record<TuningId, TuningPreset> = {
  standard: {
    id: 'standard',
    name: '标准调弦 (EADGBE)',
    subtitle: '95% 初学者与弹唱曲目使用的国际标准调弦',
    strings: [
      { stringNumber: 6, midi: 40, noteName: 'E2', pitchClass: 'E', frequency: midiToFrequency(40), gaugeLabel: '6弦·最粗', gaugeMm: 1.35 },
      { stringNumber: 5, midi: 45, noteName: 'A2', pitchClass: 'A', frequency: midiToFrequency(45), gaugeLabel: '5弦·次粗', gaugeMm: 1.07 },
      { stringNumber: 4, midi: 50, noteName: 'D3', pitchClass: 'D', frequency: midiToFrequency(50), gaugeLabel: '4弦·中粗', gaugeMm: 0.81 },
      { stringNumber: 3, midi: 55, noteName: 'G3', pitchClass: 'G', frequency: midiToFrequency(55), gaugeLabel: '3弦·中细', gaugeMm: 0.61 },
      { stringNumber: 2, midi: 59, noteName: 'B3', pitchClass: 'B', frequency: midiToFrequency(59), gaugeLabel: '2弦·次细', gaugeMm: 0.41 },
      { stringNumber: 1, midi: 64, noteName: 'E4', pitchClass: 'E', frequency: midiToFrequency(64), gaugeLabel: '1弦·最细', gaugeMm: 0.30 },
    ],
  },
  'drop-d': {
    id: 'drop-d',
    name: 'Drop D 调弦 (DADGBE)',
    subtitle: '仅将6弦降低全音至 D2，摇滚与指弹常用',
    strings: [
      { stringNumber: 6, midi: 38, noteName: 'D2', pitchClass: 'D', frequency: midiToFrequency(38), gaugeLabel: '6弦·降全音', gaugeMm: 1.35 },
      { stringNumber: 5, midi: 45, noteName: 'A2', pitchClass: 'A', frequency: midiToFrequency(45), gaugeLabel: '5弦·标准', gaugeMm: 1.07 },
      { stringNumber: 4, midi: 50, noteName: 'D3', pitchClass: 'D', frequency: midiToFrequency(50), gaugeLabel: '4弦·标准', gaugeMm: 0.81 },
      { stringNumber: 3, midi: 55, noteName: 'G3', pitchClass: 'G', frequency: midiToFrequency(55), gaugeLabel: '3弦·标准', gaugeMm: 0.61 },
      { stringNumber: 2, midi: 59, noteName: 'B3', pitchClass: 'B', frequency: midiToFrequency(59), gaugeLabel: '2弦·标准', gaugeMm: 0.41 },
      { stringNumber: 1, midi: 64, noteName: 'E4', pitchClass: 'E', frequency: midiToFrequency(64), gaugeLabel: '1弦·标准', gaugeMm: 0.30 },
    ],
  },
  'half-step-down': {
    id: 'half-step-down',
    name: '降半音调弦 (Eb Ab Db Gb Bb Eb)',
    subtitle: '全弦降低半音，弦张力更柔和、适合低嗓音弹唱',
    strings: [
      { stringNumber: 6, midi: 39, noteName: 'D#2', pitchClass: 'D#', frequency: midiToFrequency(39), gaugeLabel: '6弦·Eb2', gaugeMm: 1.35 },
      { stringNumber: 5, midi: 44, noteName: 'G#2', pitchClass: 'G#', frequency: midiToFrequency(44), gaugeLabel: '5弦·Ab2', gaugeMm: 1.07 },
      { stringNumber: 4, midi: 49, noteName: 'C#3', pitchClass: 'C#', frequency: midiToFrequency(49), gaugeLabel: '4弦·Db3', gaugeMm: 0.81 },
      { stringNumber: 3, midi: 54, noteName: 'F#3', pitchClass: 'F#', frequency: midiToFrequency(54), gaugeLabel: '3弦·Gb3', gaugeMm: 0.61 },
      { stringNumber: 2, midi: 58, noteName: 'A#3', pitchClass: 'A#', frequency: midiToFrequency(58), gaugeLabel: '2弦·Bb3', gaugeMm: 0.41 },
      { stringNumber: 1, midi: 63, noteName: 'D#4', pitchClass: 'D#', frequency: midiToFrequency(63), gaugeLabel: '1弦·Eb4', gaugeMm: 0.30 },
    ],
  },
};

export function getFretPosition(
  stringNumber: 1 | 2 | 3 | 4 | 5 | 6,
  fret: number,
  tuningId: TuningId = 'standard'
): FretPosition {
  const preset = TUNING_PRESETS[tuningId];
  const str = preset.strings.find((s) => s.stringNumber === stringNumber)!;
  const midi = str.midi + fret;
  const pitchClass = midiToPitchClass(midi);
  return {
    stringNumber,
    fret,
    midi,
    noteName: midiToNoteName(midi),
    pitchClass,
    solfege: SOLFEGE_MAP[pitchClass] ?? pitchClass,
    frequency: midiToFrequency(midi),
  };
}

/** Find all fret positions (0..maxFret) sharing the same pitch class (e.g., all 'C' notes on the neck) */
export function findPositionsByPitchClass(
  pitchClass: string,
  maxFret = 15,
  tuningId: TuningId = 'standard'
): FretPosition[] {
  const target = normalizePitchClass(pitchClass);
  const results: FretPosition[] = [];
  const preset = TUNING_PRESETS[tuningId];
  for (const str of preset.strings) {
    for (let fret = 0; fret <= maxFret; fret++) {
      const pos = getFretPosition(str.stringNumber, fret, tuningId);
      if (normalizePitchClass(pos.pitchClass) === target) {
        results.push(pos);
      }
    }
  }
  return results;
}

/** Find all fret positions matching exact MIDI note (unison across strings) */
export function findPositionsByMidi(
  midi: number,
  maxFret = 15,
  tuningId: TuningId = 'standard'
): FretPosition[] {
  const results: FretPosition[] = [];
  const preset = TUNING_PRESETS[tuningId];
  for (const str of preset.strings) {
    const fret = midi - str.midi;
    if (fret >= 0 && fret <= maxFret) {
      results.push(getFretPosition(str.stringNumber, fret, tuningId));
    }
  }
  return results;
}

export function getClosestStringForFrequency(freq: number, tuningId: TuningId = 'standard') {
  const preset = TUNING_PRESETS[tuningId];
  let best = preset.strings[0];
  let minAbsCents = Infinity;
  for (const s of preset.strings) {
    const cents = Math.abs(frequencyToCentsOffset(freq, s.frequency));
    if (cents < minAbsCents) {
      minAbsCents = cents;
      best = s;
    }
  }
  return {
    string: best,
    cents: frequencyToCentsOffset(freq, best.frequency),
  };
}

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Convert standard [s6, s5, s4, s3, s2, s1] frets into active MIDI notes */
export function chordFretsToMidis(
  frets: [number, number, number, number, number, number],
  tuningId: TuningId = 'standard'
): { stringNumber: 1 | 2 | 3 | 4 | 5 | 6; fret: number; midi: number }[] {
  const preset = TUNING_PRESETS[tuningId];
  const res: { stringNumber: 1 | 2 | 3 | 4 | 5 | 6; fret: number; midi: number }[] = [];
  // frets[0] is string 6, frets[5] is string 1
  for (let i = 0; i < 6; i++) {
    const fret = frets[i];
    if (fret >= 0) {
      const str = preset.strings[i];
      res.push({
        stringNumber: str.stringNumber,
        fret,
        midi: str.midi + fret,
      });
    }
  }
  return res;
}
