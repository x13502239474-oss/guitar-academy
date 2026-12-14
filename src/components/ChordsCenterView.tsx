import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Volume2,
  CheckCircle2,
  Play,
  Square,
  ArrowRight,
  Sparkles,
  AlertCircle,
  Repeat,
  Guitar,
} from 'lucide-react';
import { CHORDS, CHORD_MAP, CHORD_PROGRESSIONS } from '../data/chords';
import { ChordDiagram } from './ChordDiagram';
import { guitarEngine } from '../audio/guitarEngine';
import { useProgress } from '../context/ProgressContext';
import type { ChordCategory, ChordDef } from '../types';
import { chordFretsToMidis } from '../utils/music';

interface ChordsCenterViewProps {
  onOpenInVirtualGuitar?: (chordId: string) => void;
}

const CATEGORY_TABS: { id: 'all' | ChordCategory; label: string }[] = [
  { id: 'all', label: '全部和弦' },
  { id: 'open', label: '开放基础' },
  { id: 'barre', label: '大横按' },
  { id: 'seventh', label: '七和弦' },
  { id: 'suspended', label: '挂留和弦' },
  { id: 'diminished', label: '减和弦' },
];

export const ChordsCenterView: React.FC<ChordsCenterViewProps> = ({ onOpenInVirtualGuitar }) => {
  const {
    progress,
    toggleChordLearned,
    recordChordPractice,
    recordChordSwitchSession,
    setRecentActivity,
  } = useProgress();
  const mode = progress.settings.guitarMode;

  const [subTab, setSubTab] = useState<'library' | 'switcher'>('library');
  const [category, setCategory] = useState<'all' | ChordCategory>('all');
  const [selectedChord, setSelectedChord] = useState<ChordDef>(CHORDS[0]);

  // Chord switching trainer state
  const [selectedProgId, setSelectedProgId] = useState<string>(CHORD_PROGRESSIONS[0].id);
  const [isTraining, setIsTraining] = useState(false);
  const [timeLeft, setTimeLeft] = useState(30);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [switchCount, setSwitchCount] = useState(0);
  const [sessionSummary, setSessionSummary] = useState<{ switches: number; spm: number } | null>(null);
  const timerRef = useRef<number | null>(null);

  const filteredChords = useMemo(
    () => (category === 'all' ? CHORDS : CHORDS.filter((c) => c.category === category)),
    [category]
  );

  const activeProg =
    CHORD_PROGRESSIONS.find((p) => p.id === selectedProgId) ?? CHORD_PROGRESSIONS[0];

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, []);

  const playChordStrum = (chord: ChordDef) => {
    const notes = chordFretsToMidis(chord.frets, progress.settings.defaultTuning);
    void guitarEngine.strumNotes(
      notes.map((n) => n.midi),
      { mode, direction: 'down', spreadMs: 26, velocity: 0.82 }
    );
    recordChordPractice(chord.id);
    setRecentActivity({
      type: 'chord',
      id: chord.id,
      title: `${chord.name} 和弦练习`,
      subtitle: chord.fullName,
      timestamp: new Date().toISOString(),
    });
  };

  const playChordArpeggio = (chord: ChordDef) => {
    const notes = chordFretsToMidis(chord.frets, progress.settings.defaultTuning);
    void guitarEngine.strumNotes(
      notes.map((n) => n.midi),
      { mode, direction: 'down', spreadMs: 185, velocity: 0.8 }
    );
    recordChordPractice(chord.id);
  };

  const startSwitchTraining = () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    setIsTraining(true);
    setTimeLeft(30);
    setCurrentIdx(0);
    setSwitchCount(0);
    setSessionSummary(null);

    const firstChord = CHORD_MAP[activeProg.chords[0]];
    if (firstChord) playChordStrum(firstChord);

    timerRef.current = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          if (timerRef.current !== null) {
            window.clearInterval(timerRef.current);
            timerRef.current = null;
          }
          setIsTraining(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const stopSwitchTraining = (completedDuration = 30 - timeLeft) => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsTraining(false);
    const dur = Math.max(1, completedDuration);
    if (switchCount > 0) {
      const spm = Math.round((switchCount / dur) * 60);
      setSessionSummary({ switches: switchCount, spm });
      recordChordSwitchSession(activeProg.id, switchCount, dur);
    }
  };

  // Auto-finalize when countdown reaches 0
  useEffect(() => {
    if (timeLeft === 0 && !isTraining && switchCount > 0 && !sessionSummary) {
      const spm = Math.round((switchCount / 30) * 60);
      setSessionSummary({ switches: switchCount, spm });
      recordChordSwitchSession(activeProg.id, switchCount, 30);
    }
  }, [timeLeft, isTraining, switchCount, sessionSummary, activeProg.id, recordChordSwitchSession]);

  const handleConfirmSwitch = () => {
    if (!isTraining) return;
    const nextIdx = (currentIdx + 1) % activeProg.chords.length;
    setCurrentIdx(nextIdx);
    setSwitchCount((c) => c + 1);
    const nextChord = CHORD_MAP[activeProg.chords[nextIdx]];
    if (nextChord) playChordStrum(nextChord);
  };

  const isLearned = progress.learnedChords.includes(selectedChord.id);

  return (
    <div className="space-y-4">
      {/* Sub-navigation: Chord Library vs Switching Trainer */}
      <div className="flex items-center justify-between gap-2 bg-stone-200/70 p-1 rounded-2xl">
        <button
          type="button"
          onClick={() => setSubTab('library')}
          className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
            subTab === 'library'
              ? 'bg-white text-stone-900 shadow-xs'
              : 'text-stone-600 hover:text-stone-900'
          }`}
        >
          标准和弦库 ({CHORDS.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('switcher')}
          className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all inline-flex items-center justify-center gap-1.5 ${
            subTab === 'switcher'
              ? 'bg-white text-stone-900 shadow-xs'
              : 'text-stone-600 hover:text-stone-900'
          }`}
        >
          <Repeat className="w-3.5 h-3.5" />
          和弦切换训练
        </button>
      </div>

      {subTab === 'library' ? (
        <>
          {/* Category Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-colors ${
                  category === tab.id
                    ? 'bg-stone-900 text-white'
                    : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Selected Chord Hero Detail Card */}
          <div className="rounded-3xl bg-white border border-stone-200/90 p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
              {/* Accurate Chord Diagram */}
              <div className="bg-[#FAF7F2] rounded-2xl p-3 border border-stone-200/80 flex flex-col items-center">
                <ChordDiagram chord={selectedChord} size="lg" />
                <span className="text-[11px] text-stone-500 mt-1">
                  从左到右：6弦(粗) → 1弦(细)
                </span>
              </div>

              {/* Metadata & Audio Actions */}
              <div className="flex-1 w-full space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-2xl font-black text-stone-900">{selectedChord.name}</h3>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                        {selectedChord.difficulty === 1
                          ? '入门推荐'
                          : selectedChord.difficulty === 2
                            ? '中级进阶'
                            : '横按挑战'}
                      </span>
                    </div>
                    <p className="text-sm text-stone-600 mt-0.5">{selectedChord.fullName}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleChordLearned(selectedChord.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                      isLearned
                        ? 'bg-emerald-600 text-white'
                        : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {isLearned ? '已掌握' : '标为已学'}
                  </button>
                </div>

                {/* Constituent Notes & Intervals */}
                <div className="flex flex-wrap gap-2">
                  <div className="rounded-xl bg-stone-50 border border-stone-200/80 px-3 py-2 text-xs">
                    <span className="text-stone-500 block text-[11px]">构成音</span>
                    <span className="font-bold text-stone-900">{selectedChord.notes.join(' · ')}</span>
                  </div>
                  <div className="rounded-xl bg-stone-50 border border-stone-200/80 px-3 py-2 text-xs">
                    <span className="text-stone-500 block text-[11px]">音程结构</span>
                    <span className="font-semibold text-stone-800">
                      {selectedChord.intervals.join(' + ')}
                    </span>
                  </div>
                  <div className="rounded-xl bg-stone-50 border border-stone-200/80 px-3 py-2 text-xs tabular-nums">
                    <span className="text-stone-500 block text-[11px]">已练习次数</span>
                    <span className="font-bold text-amber-800">
                      {progress.chordPracticeCounts[selectedChord.id] ?? 0} 次
                    </span>
                  </div>
                </div>

                {/* Audio Demo & Virtual Guitar Sync Buttons */}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => playChordStrum(selectedChord)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold shadow-xs active:scale-95 transition-all"
                  >
                    <Volume2 className="w-4 h-4" />
                    扫弦示范
                  </button>
                  <button
                    type="button"
                    onClick={() => playChordArpeggio(selectedChord)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold active:scale-95 transition-all"
                  >
                    <Sparkles className="w-4 h-4" />
                    逐弦听音
                  </button>
                  {onOpenInVirtualGuitar && (
                    <button
                      type="button"
                      onClick={() => onOpenInVirtualGuitar(selectedChord.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 text-xs font-bold"
                    >
                      <Guitar className="w-4 h-4" />
                      在虚拟指板同步试弹
                    </button>
                  )}
                </div>

                {/* Synced Mini Horizontal Fretboard Highlight */}
                <div className="rounded-xl acoustic-wood-board p-2.5 text-white overflow-x-auto no-scrollbar">
                  <div className="text-[10px] text-amber-200/90 mb-1.5 flex justify-between">
                    <span>同步指板位置（第 1–5 品）</span>
                    <span>数字 = 左手手指（1食 2中 3无名 4小）</span>
                  </div>
                  <div className="space-y-1 min-w-[260px]">
                    {[1, 2, 3, 4, 5, 6].map((sNum) => {
                      const arrIdx = 6 - sNum;
                      const fretVal = selectedChord.frets[arrIdx];
                      const fingerVal = selectedChord.fingers[arrIdx];
                      return (
                        <div key={`mini-s-${sNum}`} className="flex items-center gap-1 h-5">
                          <span className="w-9 text-[10px] font-mono text-amber-100/80 shrink-0">
                            {sNum}弦 {fretVal === -1 ? '×' : fretVal === 0 ? '○' : ''}
                          </span>
                          <div className="flex-1 grid grid-cols-5 h-full relative items-center">
                            <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[1.5px] bg-amber-200/50" />
                            {[1, 2, 3, 4, 5].map((f) => {
                              const hit = fretVal === f;
                              return (
                                <div
                                  key={`mf-${sNum}-${f}`}
                                  className="relative z-10 h-full border-r border-white/20 flex items-center justify-center"
                                >
                                  {hit && (
                                    <span className="w-4 h-4 rounded-full bg-amber-400 text-stone-950 text-[10px] font-black flex items-center justify-center shadow-xs">
                                      {fingerVal || '●'}
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Tips & Common Mistakes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-stone-100 text-xs">
              <div className="rounded-xl bg-amber-50/75 border border-amber-200/70 p-3">
                <p className="font-bold text-amber-950 mb-1">指法要领</p>
                <p className="text-amber-900/90 leading-relaxed">{selectedChord.tips}</p>
              </div>
              <div className="rounded-xl bg-stone-50 border border-stone-200/80 p-3">
                <p className="font-bold text-stone-900 mb-1 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                  常见错误与排查
                </p>
                <ul className="space-y-1 text-stone-600 list-disc pl-4">
                  {selectedChord.commonMistakes.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* All Chords Selector Grid */}
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
            {filteredChords.map((chord) => {
              const active = chord.id === selectedChord.id;
              const learned = progress.learnedChords.includes(chord.id);
              return (
                <button
                  key={chord.id}
                  type="button"
                  onClick={() => {
                    setSelectedChord(chord);
                    playChordStrum(chord);
                  }}
                  className={`rounded-2xl p-2.5 border text-left transition-all flex flex-col items-center relative ${
                    active
                      ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-500/20'
                      : 'bg-white border-stone-200 hover:border-stone-300'
                  }`}
                >
                  {learned && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 absolute top-2 right-2" />
                  )}
                  <span className="text-base font-black text-stone-900">{chord.name}</span>
                  <span className="text-[10px] text-stone-500 truncate max-w-full mt-0.5">
                    {chord.notes.join(' ')}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        /* ========== Interactive Chord Switching Trainer ========== */
        <div className="space-y-4">
          {/* Progression Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {CHORD_PROGRESSIONS.map((prog) => {
              const active = prog.id === selectedProgId;
              const rec = progress.chordSwitchRecords[prog.id];
              return (
                <button
                  key={prog.id}
                  type="button"
                  onClick={() => {
                    if (isTraining) stopSwitchTraining();
                    setSelectedProgId(prog.id);
                    setCurrentIdx(0);
                    setSessionSummary(null);
                  }}
                  className={`rounded-2xl p-3.5 border text-left transition-all ${
                    active
                      ? 'bg-stone-900 text-white border-stone-900 shadow-sm'
                      : 'bg-white text-stone-900 border-stone-200 hover:border-stone-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold">{prog.title}</span>
                    {rec && (
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                          active ? 'bg-amber-500 text-stone-950' : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        最佳 {rec.bestSwitchesPerMin} 次/分
                      </span>
                    )}
                  </div>
                  <p className={`text-xs mt-1 ${active ? 'text-stone-300' : 'text-stone-500'}`}>
                    {prog.description}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Active Switching Arena */}
          <div className="rounded-3xl bg-white border border-stone-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h4 className="text-base font-bold text-stone-900">{activeProg.title}</h4>
                <p className="text-xs text-stone-500 mt-0.5">{activeProg.tip}</p>
              </div>
              <div className="text-right tabular-nums shrink-0">
                <div className="text-2xl font-black text-amber-700">{timeLeft}s</div>
                <div className="text-[11px] text-stone-500">已切换 {switchCount} 次</div>
              </div>
            </div>

            {/* Progression Sequence Visual */}
            <div className="flex items-center justify-center flex-wrap gap-2 py-2">
              {activeProg.chords.map((cid, idx) => {
                const isCurr = idx === currentIdx;
                const isNext = idx === (currentIdx + 1) % activeProg.chords.length;
                return (
                  <React.Fragment key={`${cid}-${idx}`}>
                    <div
                      className={`px-4 py-2 rounded-2xl font-black text-lg transition-all ${
                        isCurr
                          ? 'bg-amber-600 text-white scale-105 shadow-md'
                          : isNext
                            ? 'bg-amber-50 text-amber-900 border-2 border-amber-400'
                            : 'bg-stone-100 text-stone-500'
                      }`}
                    >
                      {CHORD_MAP[cid]?.name ?? cid}
                    </div>
                    {idx < activeProg.chords.length - 1 && (
                      <ArrowRight className="w-4 h-4 text-stone-400" />
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            {/* Side-by-side Current & Next Chord Diagrams */}
            <div className="grid grid-cols-2 gap-3 bg-[#FAF7F2] rounded-2xl p-3 border border-stone-200/80">
              <div className="flex flex-col items-center">
                <span className="text-[11px] font-bold text-amber-800 mb-1">当前按响</span>
                <ChordDiagram
                  chord={CHORD_MAP[activeProg.chords[currentIdx]]}
                  size="sm"
                />
              </div>
              <div className="flex flex-col items-center opacity-80">
                <span className="text-[11px] font-semibold text-stone-500 mb-1">下一个准备</span>
                <ChordDiagram
                  chord={
                    CHORD_MAP[activeProg.chords[(currentIdx + 1) % activeProg.chords.length]]
                  }
                  size="sm"
                />
              </div>
            </div>

            {/* Interactive Controls */}
            {isTraining ? (
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={handleConfirmSwitch}
                  className="flex-1 py-4 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white text-base font-black shadow-md active:scale-[0.98] transition-all"
                >
                  已清晰弹响，切到下一个 →
                </button>
                <button
                  type="button"
                  onClick={() => stopSwitchTraining()}
                  className="px-4 py-4 rounded-2xl bg-stone-200 hover:bg-stone-300 text-stone-800 font-bold"
                  aria-label="结束训练"
                >
                  <Square className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={startSwitchTraining}
                className="w-full py-3.5 rounded-2xl bg-stone-900 hover:bg-stone-800 text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm active:scale-[0.99]"
              >
                <Play className="w-4 h-4" />
                开始 30 秒和弦切换计时训练
              </button>
            )}

            {sessionSummary && (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3.5 text-center">
                <p className="text-sm font-bold text-emerald-900">
                  本次完成 {sessionSummary.switches} 次清晰切换（折合 {sessionSummary.spm} 次/分钟）
                </p>
                <p className="text-xs text-emerald-700 mt-0.5">
                  {sessionSummary.spm >= 30
                    ? '非常流畅！已经达到完整歌曲伴奏的切换速度。'
                    : '保持指尖垂直、先慢后快，目标达到 30 次/分钟即可流畅弹唱！'}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
