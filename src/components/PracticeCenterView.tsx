import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Volume2,
  CheckCircle2,
  RotateCcw,
  Trophy,
  ArrowDown,
  ArrowUp,
  Play,
  Square,
  Hand,
} from 'lucide-react';
import { guitarEngine } from '../audio/guitarEngine';
import { metronomeEngine } from '../audio/metronomeEngine';
import { CHORD_MAP } from '../data/chords';
import { useProgress } from '../context/ProgressContext';
import type { PracticeDrillType } from '../types';
import { chordFretsToMidis, getFretPosition, TUNING_PRESETS } from '../utils/music';

interface DrillMeta {
  id: PracticeDrillType;
  title: string;
  subtitle: string;
  difficulty: 1 | 2 | 3;
  interactionLabel: string;
}

const DRILLS: DrillMeta[] = [
  {
    id: 'six-strings',
    title: '1. 六根琴弦识别',
    subtitle: '根据音名或编号，在琴颈上直接拨响对应的琴弦',
    difficulty: 1,
    interactionLabel: '触弦交互',
  },
  {
    id: 'fretboard-notes',
    title: '2. 指板音符定位',
    subtitle: '在 1–5 品真实指板上找出并弹响指定音符',
    difficulty: 2,
    interactionLabel: '指板找音',
  },
  {
    id: 'open-strings-ear',
    title: '3. 空弦音听辨训练',
    subtitle: '听一段真实吉他空弦音，凭耳朵点出对应琴弦',
    difficulty: 1,
    interactionLabel: '听音辨弦',
  },
  {
    id: 'chord-fingering',
    title: '4. 和弦指法拼装',
    subtitle: '在交互指板上亲手按出指定和弦指型并扫弦验收',
    difficulty: 2,
    interactionLabel: '指型构建',
  },
  {
    id: 'chord-switching',
    title: '5. 和弦快速切换挑战',
    subtitle: '限时 25 秒跟随提示连贯切换和弦并试听确认',
    difficulty: 2,
    interactionLabel: '节奏换弦',
  },
  {
    id: 'rhythm-tap',
    title: '6. 节奏跟随拍打',
    subtitle: '聆听 80 BPM 精准节拍器，连续精准跟拍 8 次',
    difficulty: 1,
    interactionLabel: '毫秒卡拍',
  },
  {
    id: 'strum-direction',
    title: '7. 扫弦方向训练',
    subtitle: '按屏幕箭头序列执行下扫(↓)/上扫(↑)手势操作',
    difficulty: 2,
    interactionLabel: '方向扫弦',
  },
  {
    id: 'single-note-pick',
    title: '8. 单音拨弦旋律',
    subtitle: '沿高亮提示按顺序在指板上弹完《欢乐颂》单音句',
    difficulty: 1,
    interactionLabel: '指板跟弹',
  },
  {
    id: 'pitch-ear-training',
    title: '9. 音高听辨训练',
    subtitle: '连续聆听两个吉他音，分辨音高走向与音程距离',
    difficulty: 2,
    interactionLabel: '双音听辨',
  },
];

const CHORD_QUIZ_IDS = ['Em', 'Am', 'C', 'D', 'E', 'G', 'Dm'];
const ODE_MELODY = [
  { s: 1, f: 0, label: 'E4 (1弦空)' },
  { s: 1, f: 0, label: 'E4 (1弦空)' },
  { s: 1, f: 1, label: 'F4 (1弦1品)' },
  { s: 1, f: 3, label: 'G4 (1弦3品)' },
  { s: 1, f: 3, label: 'G4 (1弦3品)' },
  { s: 1, f: 1, label: 'F4 (1弦1品)' },
  { s: 1, f: 0, label: 'E4 (1弦空)' },
  { s: 2, f: 3, label: 'D4 (2弦3品)' },
];

export const PracticeCenterView: React.FC = () => {
  const { progress, recordPracticeDrill, setRecentActivity } = useProgress();
  const mode = progress.settings.guitarMode;
  const tuning = TUNING_PRESETS.standard;

  const [activeDrill, setActiveDrill] = useState<PracticeDrillType | null>(null);
  const [round, setRound] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [finishedScore, setFinishedScore] = useState<number | null>(null);

  // Drill-specific states
  const [targetStringNum, setTargetStringNum] = useState<number>(6);
  const [targetFretNote, setTargetFretNote] = useState<{ s: 1 | 2 | 3 | 4 | 5 | 6; f: number; note: string }>({
    s: 5,
    f: 3,
    note: 'C3',
  });
  const [targetChordId, setTargetChordId] = useState<string>('Em');
  const [builtFrets, setBuiltFrets] = useState<Record<number, number>>({
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
    6: 0,
  });

  // Chord switching challenge state
  const [switchLeft, setSwitchLeft] = useState(25);
  const [switchRunning, setSwitchRunning] = useState(false);
  const [switchHits, setSwitchHits] = useState(0);
  const [switchIdx, setSwitchIdx] = useState(0);
  const switchTimerRef = useRef<number | null>(null);

  // Rhythm tap state
  const [rhythmRunning, setRhythmRunning] = useState(false);
  const [rhythmTaps, setRhythmTaps] = useState<number[]>([]);
  const lastBeatMsRef = useRef<number>(0);

  // Strum direction state
  const [strumSequence, setStrumSequence] = useState<('down' | 'up')[]>(['down', 'down', 'up', 'up', 'down', 'up']);
  const [strumStepIdx, setStrumStepIdx] = useState(0);

  // Melody picking state
  const [melodyIdx, setMelodyIdx] = useState(0);

  // Pitch ear training state
  const [pitchPair, setPitchPair] = useState<{ m1: number; m2: number; answer: 'up' | 'down' | 'same' }>({
    m1: 52,
    m2: 57,
    answer: 'up',
  });

  const TOTAL_ROUNDS = 6;

  useEffect(() => {
    return () => {
      metronomeEngine.stop();
      if (switchTimerRef.current !== null) window.clearInterval(switchTimerRef.current);
    };
  }, []);

  const setupRound = (drill: PracticeDrillType, nextRound: number) => {
    setFeedback(null);
    if (drill === 'six-strings' || drill === 'open-strings-ear') {
      const s = (Math.floor(Math.random() * 6) + 1) as 1 | 2 | 3 | 4 | 5 | 6;
      setTargetStringNum(s);
      if (drill === 'open-strings-ear') {
        const str = tuning.strings.find((x) => x.stringNumber === s)!;
        setTimeout(() => void guitarEngine.playNote(str.midi, { mode, velocity: 0.88 }), 250);
      }
    } else if (drill === 'fretboard-notes') {
      const candidates: { s: 1 | 2 | 3 | 4 | 5 | 6; f: number }[] = [
        { s: 6, f: 1 }, { s: 6, f: 3 }, { s: 5, f: 2 }, { s: 5, f: 3 },
        { s: 4, f: 2 }, { s: 4, f: 3 }, { s: 3, f: 2 }, { s: 2, f: 1 },
        { s: 2, f: 3 }, { s: 1, f: 1 }, { s: 1, f: 3 },
      ];
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      const pos = getFretPosition(pick.s, pick.f, 'standard');
      setTargetFretNote({ s: pick.s, f: pick.f, note: pos.noteName });
    } else if (drill === 'chord-fingering') {
      const cid = CHORD_QUIZ_IDS[nextRound % CHORD_QUIZ_IDS.length];
      setTargetChordId(cid);
      const ch = CHORD_MAP[cid];
      // Pre-mark muted strings so beginner focuses on placing fretted fingers
      setBuiltFrets({
        6: ch.frets[0] === -1 ? -1 : 0,
        5: ch.frets[1] === -1 ? -1 : 0,
        4: ch.frets[2] === -1 ? -1 : 0,
        3: ch.frets[3] === -1 ? -1 : 0,
        2: ch.frets[4] === -1 ? -1 : 0,
        1: ch.frets[5] === -1 ? -1 : 0,
      });
    } else if (drill === 'strum-direction') {
      const presets: ('down' | 'up')[][] = [
        ['down', 'down', 'up', 'up', 'down', 'up'],
        ['down', 'up', 'down', 'up', 'down', 'down'],
        ['down', 'down', 'up', 'down', 'up', 'down'],
      ];
      setStrumSequence(presets[nextRound % presets.length]);
      setStrumStepIdx(0);
    } else if (drill === 'single-note-pick') {
      setMelodyIdx(0);
    } else if (drill === 'pitch-ear-training') {
      const m1 = 48 + Math.floor(Math.random() * 14);
      const modes: ('up' | 'down' | 'same')[] = ['up', 'down', 'same'];
      const ans = modes[Math.floor(Math.random() * modes.length)];
      const delta = ans === 'same' ? 0 : (2 + Math.floor(Math.random() * 6)) * (ans === 'up' ? 1 : -1);
      const m2 = m1 + delta;
      setPitchPair({ m1, m2, answer: ans });
      setTimeout(() => {
        void guitarEngine.playNote(m1, { mode, velocity: 0.85 });
        setTimeout(() => void guitarEngine.playNote(m2, { mode, velocity: 0.85 }), 520);
      }, 240);
    }
  };

  const openDrill = (drill: PracticeDrillType) => {
    metronomeEngine.stop();
    if (switchTimerRef.current !== null) window.clearInterval(switchTimerRef.current);
    setActiveDrill(drill);
    setRound(0);
    setCorrectCount(0);
    setFinishedScore(null);
    setSwitchRunning(false);
    setSwitchLeft(25);
    setSwitchHits(0);
    setSwitchIdx(0);
    setRhythmRunning(false);
    setRhythmTaps([]);
    setupRound(drill, 0);

    const meta = DRILLS.find((d) => d.id === drill);
    if (meta) {
      setRecentActivity({
        type: 'practice',
        id: drill,
        title: meta.title,
        subtitle: meta.interactionLabel,
        timestamp: new Date().toISOString(),
      });
    }
  };

  const finishDrill = (drill: PracticeDrillType, score: number) => {
    const pct = Math.max(0, Math.min(100, Math.round(score)));
    setFinishedScore(pct);
    recordPracticeDrill(drill, pct);
  };

  const advanceStandardRound = (drill: PracticeDrillType, isCorrect: boolean, msg: string) => {
    const nextCorrect = correctCount + (isCorrect ? 1 : 0);
    setCorrectCount(nextCorrect);
    setFeedback({ ok: isCorrect, text: msg });

    const nextRound = round + 1;
    window.setTimeout(() => {
      if (nextRound >= TOTAL_ROUNDS) {
        finishDrill(drill, (nextCorrect / TOTAL_ROUNDS) * 100);
      } else {
        setRound(nextRound);
        setupRound(drill, nextRound);
      }
    }, 850);
  };

  // --- Drill 1 & 3 handler ---
  const handleStringPickAnswer = (pickedString: 1 | 2 | 3 | 4 | 5 | 6) => {
    if (!activeDrill || feedback) return;
    const str = tuning.strings.find((s) => s.stringNumber === pickedString)!;
    void guitarEngine.playNote(str.midi, { mode, velocity: 0.88 });
    const ok = pickedString === targetStringNum;
    const tgt = tuning.strings.find((s) => s.stringNumber === targetStringNum)!;
    advanceStandardRound(
      activeDrill,
      ok,
      ok
        ? `正确！正是 ${tgt.stringNumber}弦 (${tgt.noteName})`
        : `你弹的是 ${pickedString}弦 (${str.noteName})，目标是 ${tgt.stringNumber}弦 (${tgt.noteName})`
    );
  };

  // --- Drill 2 handler ---
  const handleFretNoteAnswer = (s: 1 | 2 | 3 | 4 | 5 | 6, f: number) => {
    if (!activeDrill || feedback) return;
    const pos = getFretPosition(s, f, 'standard');
    void guitarEngine.playNote(pos.midi, { mode, velocity: 0.85 });
    const ok = pos.noteName === targetFretNote.note;
    advanceStandardRound(
      activeDrill,
      ok,
      ok
        ? `精准命中！${s}弦 ${f}品 就是 ${pos.noteName}`
        : `你点击的是 ${pos.noteName}，目标 ${targetFretNote.note} 可在 ${targetFretNote.s}弦 ${targetFretNote.f}品 找到`
    );
  };

  // --- Drill 4 handler (Chord Builder) ---
  const verifyBuiltChord = () => {
    const chord = CHORD_MAP[targetChordId];
    if (!chord) return;
    // Strum whatever the user built
    const builtArr: [number, number, number, number, number, number] = [
      builtFrets[6], builtFrets[5], builtFrets[4], builtFrets[3], builtFrets[2], builtFrets[1],
    ];
    const midis = chordFretsToMidis(builtArr, 'standard').map((x) => x.midi);
    void guitarEngine.strumNotes(midis, { mode, direction: 'down', spreadMs: 24 });

    const matches = chord.frets.every((expected, idx) => expected === builtArr[idx]);
    advanceStandardRound(
      'chord-fingering',
      matches,
      matches
        ? `完美构建 ${chord.name} 和弦！听起来清脆准确`
        : `${chord.name} 的标准按法提示：${chord.tips}`
    );
  };

  // --- Drill 5 handler (Chord Switching) ---
  const switchChordList = useMemo(() => ['C', 'G', 'Am', 'Em', 'D'], []);
  const startSwitchChallenge = () => {
    setSwitchRunning(true);
    setSwitchLeft(25);
    setSwitchHits(0);
    setSwitchIdx(0);
    setFinishedScore(null);
    const ch = CHORD_MAP[switchChordList[0]];
    void guitarEngine.strumNotes(
      chordFretsToMidis(ch.frets, 'standard').map((x) => x.midi),
      { mode }
    );
    switchTimerRef.current = window.setInterval(() => {
      setSwitchLeft((prev) => {
        if (prev <= 1) {
          if (switchTimerRef.current !== null) window.clearInterval(switchTimerRef.current);
          setSwitchRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  useEffect(() => {
    if (activeDrill === 'chord-switching' && switchLeft === 0 && !switchRunning && switchHits > 0 && finishedScore === null) {
      // 15+ switches in 25s = 100%
      finishDrill('chord-switching', Math.min(100, (switchHits / 14) * 100));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [switchLeft, switchRunning]);

  // --- Drill 6 handler (Rhythm Follow) ---
  const toggleRhythmPractice = async () => {
    if (rhythmRunning) {
      metronomeEngine.stop();
      setRhythmRunning(false);
      return;
    }
    setRhythmTaps([]);
    setFeedback(null);
    setRhythmRunning(true);
    await metronomeEngine.start(
      { bpm: 80, beatsPerBar: 4, subdivision: 1, accentFirstBeat: true },
      () => {
        lastBeatMsRef.current = performance.now();
      }
    );
  };

  const handleRhythmTapHit = () => {
    if (!rhythmRunning || lastBeatMsRef.current === 0) return;
    const now = performance.now();
    const beatMs = 60000 / 80;
    const diff = now - lastBeatMsRef.current;
    const err = Math.min(diff, Math.abs(beatMs - diff));
    const score = err <= 60 ? 100 : err <= 125 ? 80 : err <= 180 ? 50 : 20;
    void guitarEngine.playNote(52, { mode, velocity: 0.7, duration: 0.35 });

    const next = [...rhythmTaps, score];
    setRhythmTaps(next);
    setFeedback({
      ok: score >= 80,
      text: score === 100 ? `极准！误差 ${Math.round(err)}ms` : score >= 80 ? `合拍！误差 ${Math.round(err)}ms` : `偏差 ${Math.round(err)}ms，贴紧滴答声`,
    });

    if (next.length >= 8) {
      metronomeEngine.stop();
      setRhythmRunning(false);
      const avg = next.reduce((a, b) => a + b, 0) / next.length;
      finishDrill('rhythm-tap', avg);
    }
  };

  // --- Drill 7 handler (Strum Direction) ---
  const handleStrumDir = (dir: 'down' | 'up') => {
    if (finishedScore !== null) return;
    const expected = strumSequence[strumStepIdx];
    const ch = CHORD_MAP.G;
    void guitarEngine.strumNotes(
      chordFretsToMidis(ch.frets, 'standard').map((x) => x.midi),
      { mode, direction: dir, spreadMs: 20 }
    );
    const ok = dir === expected;
    if (ok) {
      const nextStep = strumStepIdx + 1;
      setCorrectCount((c) => c + 1);
      setFeedback({ ok: true, text: dir === 'down' ? '下扫 ↓ 准确！' : '上扫 ↑ 准确！' });
      if (nextStep >= strumSequence.length) {
        const nextRound = round + 1;
        if (nextRound >= 3) {
          finishDrill('strum-direction', 100);
        } else {
          setRound(nextRound);
          setupRound('strum-direction', nextRound);
        }
      } else {
        setStrumStepIdx(nextStep);
      }
    } else {
      setFeedback({
        ok: false,
        text: `这一拍应执行 ${expected === 'down' ? '向下扫弦 ↓' : '向上扫弦 ↑'}`,
      });
    }
  };

  // --- Drill 8 handler (Single Note Melody) ---
  const handleMelodyFretTap = (s: 1 | 2 | 3 | 4 | 5 | 6, f: number) => {
    const pos = getFretPosition(s, f, 'standard');
    void guitarEngine.playNote(pos.midi, { mode, velocity: 0.85 });
    const expected = ODE_MELODY[melodyIdx];
    if (expected.s === s && expected.f === f) {
      const nextIdx = melodyIdx + 1;
      setFeedback({ ok: true, text: `弹响 ${expected.label}！` });
      if (nextIdx >= ODE_MELODY.length) {
        finishDrill('single-note-pick', 100);
      } else {
        setMelodyIdx(nextIdx);
      }
    } else {
      setFeedback({ ok: false, text: `请弹响高亮位置的 ${expected.label}` });
    }
  };

  if (!activeDrill) {
    return (
      <div className="space-y-3">
        <div className="rounded-2xl bg-[#FAF7F2] border border-stone-200 p-4">
          <h3 className="text-base font-black text-stone-900">九大互动实操训练</h3>
          <p className="text-xs text-stone-600 mt-1">
            所有训练均结合真实指板触控、吉他声音反馈与节奏卡拍，告别死记硬背的枯燥选择题。
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {DRILLS.map((drill) => {
            const rec = progress.practiceRecords[drill.id];
            return (
              <button
                key={drill.id}
                type="button"
                onClick={() => openDrill(drill.id)}
                className="rounded-2xl bg-white border border-stone-200 p-4 text-left hover:border-amber-400 hover:shadow-xs transition-all flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200/80">
                      {drill.interactionLabel}
                    </span>
                    <span className="text-[11px] text-stone-500">
                      {'★'.repeat(drill.difficulty)}
                      {'☆'.repeat(3 - drill.difficulty)}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-stone-900 mt-2">{drill.title}</h4>
                  <p className="text-xs text-stone-500 mt-1 leading-relaxed">{drill.subtitle}</p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-stone-100 text-xs">
                  {rec ? (
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-700 tabular-nums">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      最高 {rec.bestScore}% · 练过 {rec.attempts} 次
                    </span>
                  ) : (
                    <span className="text-stone-400">尚未挑战</span>
                  )}
                  <span className="font-bold text-amber-700">开始练习 →</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const meta = DRILLS.find((d) => d.id === activeDrill)!;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            metronomeEngine.stop();
            if (switchTimerRef.current !== null) window.clearInterval(switchTimerRef.current);
            setActiveDrill(null);
          }}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-700 hover:text-stone-950 bg-white border border-stone-200 px-3 py-1.5 rounded-xl"
        >
          <ArrowLeft className="w-4 h-4" />
          返回练习列表
        </button>
        <span className="text-xs font-bold text-stone-500">{meta.interactionLabel}</span>
      </div>

      <div className="rounded-3xl bg-white border border-stone-200 p-4 sm:p-5 shadow-xs space-y-4">
        <div>
          <h3 className="text-lg font-black text-stone-900">{meta.title}</h3>
          <p className="text-xs text-stone-500 mt-0.5">{meta.subtitle}</p>
        </div>

        {/* Finished Result Summary */}
        {finishedScore !== null ? (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-6 text-center space-y-3">
            <Trophy className="w-10 h-10 text-amber-600 mx-auto" />
            <div className="text-3xl font-black text-emerald-900 tabular-nums">{finishedScore} 分</div>
            <p className="text-xs text-emerald-800">
              {finishedScore >= 85
                ? '表现非常出色！你的肌肉记忆与听觉直觉正在快速建立。'
                : '已经完成本轮实操，再练一遍即可冲刺满分！'}
            </p>
            <div className="flex justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => openDrill(activeDrill)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-stone-900 text-white text-xs font-bold"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                再来一遍
              </button>
              <button
                type="button"
                onClick={() => setActiveDrill(null)}
                className="px-4 py-2.5 rounded-xl bg-white border border-stone-200 text-stone-700 text-xs font-bold"
              >
                切换其他训练
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* DRILL 1 & 3: Six Strings & Open Strings Ear */}
            {(activeDrill === 'six-strings' || activeDrill === 'open-strings-ear') && (
              <div className="space-y-4">
                <div className="rounded-2xl bg-[#FAF7F2] border border-stone-200 p-4 text-center">
                  <div className="text-xs text-stone-500 tabular-nums mb-1">
                    第 {round + 1} / {TOTAL_ROUNDS} 题
                  </div>
                  {activeDrill === 'six-strings' ? (
                    <div className="text-xl font-black text-stone-900">
                      请拨响：
                      <span className="text-amber-700">
                        {tuning.strings.find((x) => x.stringNumber === targetStringNum)?.noteName} 音所在的琴弦
                      </span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2">
                      <div className="text-base font-bold text-stone-900">请听声音，点击发出该音高的空弦</div>
                      <button
                        type="button"
                        onClick={() => {
                          const s = tuning.strings.find((x) => x.stringNumber === targetStringNum)!;
                          void guitarEngine.playNote(s.midi, { mode, velocity: 0.9 });
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold"
                      >
                        <Volume2 className="w-4 h-4" />
                        重播声音
                      </button>
                    </div>
                  )}
                </div>

                {/* Interactive 6-String Board */}
                <div className="rounded-2xl acoustic-wood-board p-3 space-y-2">
                  {[1, 2, 3, 4, 5, 6].map((sNum) => (
                    <button
                      key={`ds-${sNum}`}
                      type="button"
                      onClick={() => handleStringPickAnswer(sNum as 1 | 2 | 3 | 4 | 5 | 6)}
                      className="w-full h-11 rounded-xl bg-black/30 hover:bg-amber-500/25 border border-white/15 px-3 flex items-center gap-3 active:scale-[0.99] transition-all"
                    >
                      <span className="text-xs font-bold text-amber-200 w-10 text-left">{sNum}弦</span>
                      <div
                        className="flex-1 rounded-full bg-amber-200/85"
                        style={{ height: `${1.5 + (sNum - 1) * 0.55}px` }}
                      />
                      <span className="text-[11px] text-white/60">
                        {sNum === 1 ? '最细' : sNum === 6 ? '最粗' : ''}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* DRILL 2: Fretboard Notes */}
            {activeDrill === 'fretboard-notes' && (
              <div className="space-y-3">
                <div className="rounded-2xl bg-[#FAF7F2] border border-stone-200 p-4 text-center">
                  <div className="text-xs text-stone-500 mb-1 tabular-nums">
                    第 {round + 1} / {TOTAL_ROUNDS} 题
                  </div>
                  <div className="text-xl font-black text-stone-900">
                    在指板上找出并弹响：<span className="text-amber-700">{targetFretNote.note}</span>
                  </div>
                  <p className="text-xs text-stone-500 mt-1">
                    提示：目标位于 {targetFretNote.s} 弦上（1~5 品范围内）
                  </p>
                </div>

                <div className="rounded-2xl acoustic-wood-board p-2.5 overflow-x-auto">
                  <div className="min-w-[300px]">
                    <div className="flex text-[10px] text-amber-100/75 pb-1">
                      <div className="w-12 text-center">弦</div>
                      {[1, 2, 3, 4, 5].map((f) => (
                        <div key={f} className="flex-1 text-center">{f}品</div>
                      ))}
                    </div>
                    {[1, 2, 3, 4, 5, 6].map((sNum) => (
                      <div key={`fn-${sNum}`} className="flex items-center h-9 relative">
                        <div className="w-12 text-xs font-bold text-amber-200 text-center">
                          {sNum}弦
                        </div>
                        {[1, 2, 3, 4, 5].map((f) => (
                          <button
                            key={`fnc-${sNum}-${f}`}
                            type="button"
                            onClick={() => handleFretNoteAnswer(sNum as 1 | 2 | 3 | 4 | 5 | 6, f)}
                            className="flex-1 h-full border-r border-white/20 flex items-center justify-center hover:bg-amber-400/30 active:bg-amber-400/50 transition-colors relative"
                          >
                            <span
                              className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 bg-amber-100/55"
                              style={{ height: `${1.2 + (sNum - 1) * 0.35}px` }}
                            />
                          </button>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* DRILL 4: Chord Fingering Builder */}
            {activeDrill === 'chord-fingering' && (
              <div className="space-y-3">
                <div className="rounded-2xl bg-[#FAF7F2] border border-stone-200 p-4 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs text-stone-500">第 {round + 1} / {TOTAL_ROUNDS} 题 · 点击品格摆放手指</div>
                    <div className="text-xl font-black text-stone-900 mt-0.5">
                      请拼装：<span className="text-amber-700">{CHORD_MAP[targetChordId]?.name} 和弦</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const ch = CHORD_MAP[targetChordId];
                      void guitarEngine.strumNotes(
                        chordFretsToMidis(ch.frets, 'standard').map((x) => x.midi),
                        { mode }
                      );
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-100 text-amber-900 text-xs font-bold"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    听目标声
                  </button>
                </div>

                <div className="rounded-2xl acoustic-wood-board p-2.5 text-white">
                  <div className="flex text-[10px] text-amber-100/75 pb-1">
                    <div className="w-14 text-center">状态</div>
                    {[1, 2, 3, 4].map((f) => (
                      <div key={f} className="flex-1 text-center">{f}品</div>
                    ))}
                  </div>
                  {[1, 2, 3, 4, 5, 6].map((sNum) => {
                    const val = builtFrets[sNum];
                    const isMuted = val === -1;
                    return (
                      <div key={`cb-${sNum}`} className="flex items-center h-10">
                        <button
                          type="button"
                          onClick={() =>
                            setBuiltFrets((prev) => ({
                              ...prev,
                              [sNum]: prev[sNum] === -1 ? 0 : -1,
                            }))
                          }
                          className="w-14 text-xs font-bold text-amber-200 text-center"
                        >
                          {sNum}弦 {isMuted ? '×' : val === 0 ? '○' : ''}
                        </button>
                        {[1, 2, 3, 4].map((f) => {
                          const pressed = val === f;
                          return (
                            <button
                              key={`cbc-${sNum}-${f}`}
                              type="button"
                              disabled={isMuted}
                              onClick={() => {
                                const nextF = pressed ? 0 : f;
                                setBuiltFrets((prev) => ({ ...prev, [sNum]: nextF }));
                                const pos = getFretPosition(sNum as 1 | 2 | 3 | 4 | 5 | 6, nextF, 'standard');
                                void guitarEngine.playNote(pos.midi, { mode, velocity: 0.75 });
                              }}
                              className="flex-1 h-full border-r border-white/20 flex items-center justify-center relative disabled:opacity-25"
                            >
                              <span
                                className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 bg-amber-100/50"
                                style={{ height: `${1.2 + (sNum - 1) * 0.35}px` }}
                              />
                              {pressed && (
                                <span className="relative z-10 w-6 h-6 rounded-full bg-amber-400 text-stone-950 font-black text-xs flex items-center justify-center shadow-md">
                                  ●
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={verifyBuiltChord}
                  className="w-full py-3 rounded-2xl bg-stone-900 text-white text-sm font-bold"
                >
                  扫弦并检验指法
                </button>
              </div>
            )}

            {/* DRILL 5: Chord Switching */}
            {activeDrill === 'chord-switching' && (
              <div className="space-y-4 text-center">
                <div className="flex items-center justify-around bg-[#FAF7F2] rounded-2xl p-4 border border-stone-200 tabular-nums">
                  <div>
                    <div className="text-xs text-stone-500">剩余倒计时</div>
                    <div className="text-3xl font-black text-amber-700">{switchLeft}s</div>
                  </div>
                  <div>
                    <div className="text-xs text-stone-500">当前目标和弦</div>
                    <div className="text-3xl font-black text-stone-900">
                      {switchChordList[switchIdx]}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-stone-500">完成次数</div>
                    <div className="text-3xl font-black text-emerald-700">{switchHits}</div>
                  </div>
                </div>

                {switchRunning ? (
                  <button
                    type="button"
                    onClick={() => {
                      const nextIdx = (switchIdx + 1) % switchChordList.length;
                      setSwitchIdx(nextIdx);
                      setSwitchHits((h) => h + 1);
                      const ch = CHORD_MAP[switchChordList[nextIdx]];
                      void guitarEngine.strumNotes(
                        chordFretsToMidis(ch.frets, 'standard').map((x) => x.midi),
                        { mode }
                      );
                    }}
                    className="w-full py-5 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white text-base font-black active:scale-[0.98]"
                  >
                    已按稳 {switchChordList[switchIdx]}，切到 {switchChordList[(switchIdx + 1) % switchChordList.length]} →
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startSwitchChallenge}
                    className="w-full py-3.5 rounded-2xl bg-stone-900 text-white text-sm font-bold inline-flex items-center justify-center gap-2"
                  >
                    <Play className="w-4 h-4" />
                    开始 25 秒切换竞速
                  </button>
                )}
              </div>
            )}

            {/* DRILL 6: Rhythm Follow */}
            {activeDrill === 'rhythm-tap' && (
              <div className="space-y-4 text-center">
                <div className="rounded-2xl bg-[#FAF7F2] border border-stone-200 p-4">
                  <div className="text-xs text-stone-500">目标速度：80 BPM · 进度 {rhythmTaps.length} / 8 拍</div>
                  <div className="flex justify-center gap-1.5 mt-3">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <div
                        key={i}
                        className={`w-7 h-2 rounded-full ${
                          i < rhythmTaps.length
                            ? rhythmTaps[i] >= 80
                              ? 'bg-emerald-500'
                              : 'bg-amber-500'
                            : 'bg-stone-200'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => void toggleRhythmPractice()}
                    className={`py-4 rounded-2xl text-sm font-bold inline-flex items-center justify-center gap-2 ${
                      rhythmRunning ? 'bg-rose-600 text-white' : 'bg-stone-900 text-white'
                    }`}
                  >
                    {rhythmRunning ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    {rhythmRunning ? '停止节拍' : '启动 80 BPM 节拍器'}
                  </button>
                  <button
                    type="button"
                    disabled={!rhythmRunning}
                    onClick={handleRhythmTapHit}
                    className="py-4 rounded-2xl bg-amber-500 disabled:bg-stone-200 disabled:text-stone-400 text-stone-950 text-base font-black inline-flex items-center justify-center gap-2 active:scale-95 transition-transform"
                  >
                    <Hand className="w-5 h-5" />
                    跟随滴答声拍打这里！
                  </button>
                </div>
              </div>
            )}

            {/* DRILL 7: Strum Direction */}
            {activeDrill === 'strum-direction' && (
              <div className="space-y-4">
                <div className="rounded-2xl bg-[#FAF7F2] border border-stone-200 p-4 text-center">
                  <div className="text-xs text-stone-500 mb-2">第 {round + 1} / 3 组 · 依序完成所有箭头扫弦</div>
                  <div className="flex justify-center gap-2">
                    {strumSequence.map((dir, i) => (
                      <div
                        key={i}
                        className={`w-11 h-12 rounded-xl flex items-center justify-center text-xl font-black border transition-all ${
                          i < strumStepIdx
                            ? 'bg-emerald-100 border-emerald-300 text-emerald-800'
                            : i === strumStepIdx
                              ? 'bg-amber-600 border-amber-700 text-white scale-110 shadow-md'
                              : 'bg-white border-stone-200 text-stone-400'
                        }`}
                      >
                        {dir === 'down' ? '↓' : '↑'}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleStrumDir('down')}
                    className="py-5 rounded-2xl bg-stone-900 text-white font-black text-base inline-flex items-center justify-center gap-2 active:scale-95"
                  >
                    <ArrowDown className="w-5 h-5" />
                    向下扫 ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStrumDir('up')}
                    className="py-5 rounded-2xl bg-amber-600 text-white font-black text-base inline-flex items-center justify-center gap-2 active:scale-95"
                  >
                    <ArrowUp className="w-5 h-5" />
                    向上扫 ↑
                  </button>
                </div>
              </div>
            )}

            {/* DRILL 8: Single-Note Picking Melody */}
            {activeDrill === 'single-note-pick' && (
              <div className="space-y-3">
                <div className="rounded-2xl bg-[#FAF7F2] border border-stone-200 p-3.5 text-center">
                  <div className="text-xs text-stone-500">《欢乐颂》第 {melodyIdx + 1} / {ODE_MELODY.length} 音</div>
                  <div className="text-lg font-black text-amber-800 mt-0.5">
                    请弹响：{ODE_MELODY[melodyIdx].label}
                  </div>
                </div>

                <div className="rounded-2xl acoustic-wood-board p-3 text-white space-y-2">
                  {[1, 2].map((sNum) => (
                    <div key={`mp-${sNum}`} className="flex items-center gap-1.5 h-12">
                      <span className="w-10 text-xs font-bold text-amber-200">{sNum}弦</span>
                      {[0, 1, 2, 3].map((f) => {
                        const isTarget = ODE_MELODY[melodyIdx].s === sNum && ODE_MELODY[melodyIdx].f === f;
                        return (
                          <button
                            key={`mpc-${sNum}-${f}`}
                            type="button"
                            onClick={() => handleMelodyFretTap(sNum as 1 | 2, f)}
                            className={`flex-1 h-full rounded-xl font-bold text-xs transition-all border ${
                              isTarget
                                ? 'bg-amber-400 text-stone-950 border-white ring-2 ring-amber-200 scale-105'
                                : 'bg-black/30 text-amber-100/75 border-white/15 hover:bg-white/10'
                            }`}
                          >
                            {f === 0 ? '空弦 0' : `${f}品`}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* DRILL 9: Pitch Ear Training */}
            {activeDrill === 'pitch-ear-training' && (
              <div className="space-y-4 text-center">
                <div className="rounded-2xl bg-[#FAF7F2] border border-stone-200 p-5 space-y-3">
                  <div className="text-xs text-stone-500">第 {round + 1} / {TOTAL_ROUNDS} 题</div>
                  <div className="text-base font-bold text-stone-900">
                    听两个先后弹响的吉他音，第二个音比第一个音？
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void guitarEngine.playNote(pitchPair.m1, { mode, velocity: 0.85 });
                      setTimeout(() => void guitarEngine.playNote(pitchPair.m2, { mode, velocity: 0.85 }), 520);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold"
                  >
                    <Volume2 className="w-4 h-4" />
                    重新播放两个音
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      { id: 'up', label: '更高 ↑' },
                      { id: 'same', label: '相同 =' },
                      { id: 'down', label: '更低 ↓' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={Boolean(feedback)}
                      onClick={() => {
                        const ok = opt.id === pitchPair.answer;
                        const diff = Math.abs(pitchPair.m2 - pitchPair.m1);
                        advanceStandardRound(
                          'pitch-ear-training',
                          ok,
                          ok
                            ? `听得真准！两音相差 ${diff} 个半音`
                            : `正确答案是“${pitchPair.answer === 'up' ? '更高' : pitchPair.answer === 'down' ? '更低' : '相同'}”（差 ${diff} 半音）`
                        );
                      }}
                      className="py-4 rounded-2xl bg-stone-900 hover:bg-stone-800 text-white font-bold text-sm active:scale-95"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Instant Feedback Banner */}
            {feedback && (
              <div
                className={`rounded-xl px-4 py-2.5 text-xs font-bold text-center ${
                  feedback.ok
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}
              >
                {feedback.text}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
