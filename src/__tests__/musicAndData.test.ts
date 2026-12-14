import { describe, expect, it } from 'vitest';
import { CHORDS, CHORD_MAP } from '../data/chords';
import { SONGS } from '../data/songs';
import {
  chordFretsToMidis,
  frequencyToCentsOffset,
  getFretPosition,
  midiToPitchClass,
  normalizePitchClass,
  TUNING_PRESETS,
} from '../utils/music';
import { detectPitchYIN } from '../audio/pitchDetector';

describe('Standard Guitar Tuning & Fretboard Mapping', () => {
  it('matches exact international standard EADGBE MIDI & Hz values', () => {
    const std = TUNING_PRESETS.standard.strings;
    expect(std.map((s) => s.stringNumber)).toEqual([6, 5, 4, 3, 2, 1]);
    expect(std.map((s) => s.midi)).toEqual([40, 45, 50, 55, 59, 64]);
    expect(std[0].frequency).toBeCloseTo(82.41, 1);
    expect(std[1].frequency).toBeCloseTo(110.0, 1);
    expect(std[2].frequency).toBeCloseTo(146.83, 1);
    expect(std[3].frequency).toBeCloseTo(196.0, 1);
    expect(std[4].frequency).toBeCloseTo(246.94, 1);
    expect(std[5].frequency).toBeCloseTo(329.63, 1);
  });

  it('maps 12th fret to exact octave and 5th-fret unisons accurately', () => {
    for (const s of [6, 5, 4, 3, 2, 1] as const) {
      const open = getFretPosition(s, 0);
      const fret12 = getFretPosition(s, 12);
      expect(fret12.midi).toBe(open.midi + 12);
      expect(fret12.frequency).toBeCloseTo(open.frequency * 2, 2);
    }
    // 6th string 5th fret = 5th string open (A2)
    expect(getFretPosition(6, 5).midi).toBe(getFretPosition(5, 0).midi);
    // 3rd string 4th fret = 2nd string open (B3)
    expect(getFretPosition(3, 4).midi).toBe(getFretPosition(2, 0).midi);
    // 5th string 3rd fret = C3 (MIDI 48)
    expect(getFretPosition(5, 3).noteName).toBe('C3');
    expect(getFretPosition(5, 3).midi).toBe(48);
  });
});

describe('Chord Database Mathematical Verification', () => {
  it('verifies every chord fingering produces exact constituent notes and root bass', () => {
    for (const chord of CHORDS) {
      const played = chordFretsToMidis(chord.frets, 'standard');
      expect(played.length, `${chord.id} should sound at least 3 strings`).toBeGreaterThanOrEqual(3);

      const expectedPCs = new Set(chord.notes.map(normalizePitchClass));
      const actualPCs = new Set(played.map((n) => normalizePitchClass(midiToPitchClass(n.midi))));

      // Every played string must belong to the chord's constituent pitch classes
      for (const pc of actualPCs) {
        expect(expectedPCs.has(pc), `${chord.id} played unexpected note ${pc}`).toBe(true);
      }

      // Every required chord pitch class must be sounded (open C7 omits the 5th G by standard guitar convention)
      for (const req of expectedPCs) {
        if (chord.id === 'C7' && req === 'G') continue;
        expect(actualPCs.has(req), `${chord.id} is missing required note ${req}`).toBe(true);
      }

      // Lowest sounded string must match chord root (root-position chords)
      const bassPc = normalizePitchClass(midiToPitchClass(played[0].midi));
      expect(bassPc, `${chord.id} lowest bass note should be ${chord.rootNote}`).toBe(
        normalizePitchClass(chord.rootNote)
      );
    }
  });
});

describe('Songs Data Integrity', () => {
  it('ensures every chord referenced in all songs exists in CHORD_MAP', () => {
    for (const song of SONGS) {
      for (const cid of song.requiredChords) {
        expect(CHORD_MAP[cid], `Song ${song.id} missing chord ${cid}`).toBeDefined();
      }
      for (const sec of song.sections) {
        for (const line of sec.lines) {
          for (const ch of line.chords) {
            expect(CHORD_MAP[ch.chordId], `Song ${song.id} line missing chord ${ch.chordId}`).toBeDefined();
          }
        }
      }
    }
  });
});

describe('YIN Pitch Detection Accuracy for All 6 Guitar Strings', () => {
  const sampleRate = 44100;

  function makeGuitarLikeSignal(freq: number, length = 4096): Float32Array {
    const buf = new Float32Array(length);
    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      // Realistic fundamental + harmonics 2, 3, 4
      buf[i] =
        0.55 * Math.sin(2 * Math.PI * freq * t) +
        0.28 * Math.sin(2 * Math.PI * freq * 2 * t + 0.4) +
        0.15 * Math.sin(2 * Math.PI * freq * 3 * t + 1.1) +
        0.08 * Math.sin(2 * Math.PI * freq * 4 * t);
    }
    return buf;
  }

  it('detects all 6 standard open strings within +/- 2 cents', () => {
    for (const str of TUNING_PRESETS.standard.strings) {
      const sig = makeGuitarLikeSignal(str.frequency);
      const res = detectPitchYIN(sig, sampleRate);
      expect(res, `Failed to detect ${str.noteName}`).not.toBeNull();
      const centsErr = Math.abs(frequencyToCentsOffset(res!.frequency, str.frequency));
      expect(centsErr, `${str.noteName} cents error ${centsErr}`).toBeLessThan(2.0);
    }
  });

  it('rejects silent/ambient low-level noise via RMS noise gate', () => {
    const quiet = new Float32Array(4096);
    for (let i = 0; i < quiet.length; i++) {
      quiet[i] = (Math.random() * 2 - 1) * 0.002;
    }
    expect(detectPitchYIN(quiet, sampleRate)).toBeNull();
  });
});
