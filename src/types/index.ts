export type NavTab = 'home' | 'learn' | 'guitar' | 'songs' | 'profile';

export type GuitarMode = 'acoustic' | 'electric';

export type TuningId = 'standard' | 'drop-d' | 'half-step-down';

export interface TuningString {
  /** 6 = thickest low string, 1 = thinnest high string */
  stringNumber: 1 | 2 | 3 | 4 | 5 | 6;
  midi: number;
  noteName: string; // e.g., 'E2'
  pitchClass: string; // e.g., 'E'
  frequency: number;
  gaugeLabel: string; // e.g., '最粗'
  gaugeMm: number;
}

export interface TuningPreset {
  id: TuningId;
  name: string;
  subtitle: string;
  strings: TuningString[]; // ordered 6 -> 1
}

export interface FretPosition {
  stringNumber: 1 | 2 | 3 | 4 | 5 | 6;
  fret: number; // 0 = open
  midi: number;
  noteName: string; // e.g. 'C3'
  pitchClass: string; // e.g. 'C'
  solfege: string; // e.g. 'Do'
  frequency: number;
}

export type ChordCategory = 'open' | 'barre' | 'seventh' | 'suspended' | 'diminished';

export interface ChordBarre {
  fret: number;
  fromString: number; // e.g. 6
  toString: number; // e.g. 1
  finger: number; // usually 1
}

export interface ChordDef {
  id: string;
  name: string; // e.g. 'C', 'Am', 'F', 'G7'
  fullName: string; // e.g. 'C 大三和弦'
  category: ChordCategory;
  difficulty: 1 | 2 | 3;
  /** Ordered [string6, string5, string4, string3, string2, string1]. -1 = mute (x), 0 = open (o), >0 = fret */
  frets: [number, number, number, number, number, number];
  /** Left-hand finger numbers: 0 = open/muted, 1=食指, 2=中指, 3=无名指, 4=小指 */
  fingers: [number, number, number, number, number, number];
  baseFret: number; // starting fret displayed on diagram (usually 1)
  barres?: ChordBarre[];
  notes: string[]; // constituent pitch classes e.g. ['C', 'E', 'G']
  intervals: string[]; // e.g. ['1', '3', '5']
  rootNote: string;
  tips: string;
  commonMistakes: string[];
}

export interface ChordProgressionDrill {
  id: string;
  title: string;
  chords: string[]; // chord IDs
  difficulty: 1 | 2 | 3;
  targetBpm: number;
  description: string;
  tip: string;
}

export interface BasicLessonSection {
  heading: string;
  body: string[];
  keyTakeaway?: string;
  comparison?: { label: string; detail: string }[];
}

export interface BasicLesson {
  id: string;
  chapterNumber: number;
  title: string;
  subtitle: string;
  durationMinutes: number;
  summary: string;
  hasAnatomyInteractive?: boolean;
  hasSixStringsInteractive?: boolean;
  sections: BasicLessonSection[];
  demoAction?: {
    label: string;
    description: string;
    notes?: number[]; // MIDI notes to play
    chordId?: string;
  };
  practiceTask: {
    title: string;
    steps: string[];
    checkPrompt: string;
  };
}

export interface GuitarAnatomyPart {
  id: string;
  name: string;
  english: string;
  category: 'head' | 'neck' | 'body' | 'electric';
  x: number; // SVG coordinate 0..320
  y: number; // SVG coordinate 0..560
  summary: string;
  functionDetail: string;
  beginnerTip: string;
}

export type TechniqueCategory = 'picking' | 'strumming' | 'arpeggio' | 'advanced';

export interface TechniqueLesson {
  id: string;
  category: TechniqueCategory;
  categoryLabel: string;
  title: string;
  subtitle: string;
  difficulty: 1 | 2 | 3;
  principle: string;
  fingerGuide: string;
  steps: string[];
  visualNotation: {
    type: 'tab' | 'strum' | 'arpeggio';
    label: string;
    pattern: string[];
    highlightIndices?: number[];
  };
  demoType:
    | 'single-pick'
    | 'alt-pick'
    | 'thumb-pick'
    | 'strum-down'
    | 'strum-pattern'
    | 'arpeggio-53231323'
    | 'arpeggio-6321'
    | 'barre'
    | 'hammer-on'
    | 'pull-off'
    | 'slide'
    | 'bend'
    | 'palm-mute'
    | 'harmonic';
  practicePrompt: string;
}

export interface TheoryTopic {
  id: string;
  order: number;
  group: 'pitch' | 'notation' | 'scales' | 'harmony';
  groupLabel: string;
  title: string;
  subtitle: string;
  explanation: string[];
  example: {
    title: string;
    detail: string;
    midiNotes?: number[];
    chordIds?: string[];
  };
  guitarConnection: string;
}

export type StrumSymbol = '↓' | '↑' | '×' | '·';

export interface RhythmPattern {
  id: string;
  name: string;
  category: 'strum' | 'arpeggio' | 'subdivision';
  timeSignature: '2/4' | '3/4' | '4/4';
  subdivision: 2 | 4; // steps per beat (2 = 8th notes, 4 = 16th notes)
  defaultBpm: number;
  description: string;
  /** Visual steps per bar */
  steps: {
    label: string; // e.g. '1', '&', '2', '&'
    symbol: StrumSymbol | string; // '↓', '↑', '×', '·', or string number like '5','3','2','1'
    accent?: boolean;
    active: boolean;
    stringNum?: number; // for arpeggio
  }[];
  chordId: string;
}

export interface SongLine {
  chords: { chordId: string; beatOffset: number; label?: string }[];
  lyric: string;
  /** Optional single-note melody events for Stage 1 songs */
  melody?: { stringNum: number; fret: number; midi: number; lyricChar?: string; beats: number }[];
}

export interface SongSection {
  id: string;
  name: string; // e.g. 'A段（主歌）', 'B段（副歌）'
  lines: SongLine[];
}

export interface SongDef {
  id: string;
  title: string;
  subtitle: string;
  stage: 1 | 2 | 3 | 4;
  stageLabel: string;
  difficulty: 1 | 2 | 3 | 4;
  originNote: string; // e.g. '传统公版民谣' or '原创分级练习曲'
  bpm: number;
  timeSignature: '2/4' | '3/4' | '4/4';
  keyName: string;
  requiredChords: string[];
  strumArrows: string; // e.g. '↓ · ↓ ↑ · ↑ ↓ ↑'
  rhythmName: string;
  rhythmSteps: { symbol: StrumSymbol; accent?: boolean; active: boolean }[];
  isSingleNote?: boolean;
  tips: string;
  sections: SongSection[];
}

export type PracticeDrillType =
  | 'six-strings'
  | 'fretboard-notes'
  | 'open-strings-ear'
  | 'chord-fingering'
  | 'chord-switching'
  | 'rhythm-tap'
  | 'strum-direction'
  | 'single-note-pick'
  | 'pitch-ear-training';

export interface PracticeRecord {
  drillId: PracticeDrillType;
  bestScore: number; // percentage 0..100
  attempts: number;
  lastPracticedAt: string;
}

export interface ChordSwitchRecord {
  progressionId: string;
  bestSwitchesPerMin: number;
  totalSwitches: number;
  sessions: number;
  lastPracticedAt: string;
}

export interface TunerHistoryItem {
  timestamp: string;
  tuningId: TuningId;
  stringsTuned: number;
}

export interface UserSettings {
  guitarMode: GuitarMode;
  dailyGoalMinutes: number;
  masterVolume: number; // 0..1
  showNoteNamesOnFretboard: boolean;
  leftHandedView: boolean;
  defaultTuning: TuningId;
}

export interface RecentActivity {
  type: 'lesson' | 'technique' | 'theory' | 'song' | 'chord' | 'practice';
  id: string;
  title: string;
  subtitle: string;
  timestamp: string;
}

export interface UserProgress {
  completedLessons: string[]; // basic lesson IDs
  completedTechniques: string[];
  completedTheory: string[];
  learnedChords: string[];
  chordPracticeCounts: Record<string, number>;
  chordSwitchRecords: Record<string, ChordSwitchRecord>;
  songProgress: Record<string, { percent: number; lastPlayedAt: string; practicedSections: string[] }>;
  practiceRecords: Partial<Record<PracticeDrillType, PracticeRecord>>;
  tunerHistory: TunerHistoryItem[];
  dailyMinutesByDate: Record<string, number>; // 'YYYY-MM-DD' -> minutes
  streakDays: number;
  lastActiveDate: string; // 'YYYY-MM-DD'
  recentActivity: RecentActivity | null;
  recentSongs: string[]; // song IDs
  settings: UserSettings;
}
