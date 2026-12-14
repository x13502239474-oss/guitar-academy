import React, { useMemo, useState } from 'react';
import { Volume2, Compass } from 'lucide-react';
import { guitarEngine } from '../audio/guitarEngine';
import { useProgress } from '../context/ProgressContext';
import type { FretPosition } from '../types';
import { findPositionsByPitchClass, getFretPosition, NOTE_NAMES_SHARP } from '../utils/music';

const STRINGS: (1 | 2 | 3 | 4 | 5 | 6)[] = [1, 2, 3, 4, 5, 6];
const MAX_FRET = 12;

export const FretboardNoteExplorer: React.FC = () => {
  const { progress } = useProgress();
  const tuningId = progress.settings.defaultTuning;
  const mode = progress.settings.guitarMode;

  const [selectedPos, setSelectedPos] = useState<FretPosition>(() =>
    getFretPosition(5, 3, tuningId) // C3 default
  );

  const samePitchPositions = useMemo(
    () => findPositionsByPitchClass(selectedPos.pitchClass, MAX_FRET, tuningId),
    [selectedPos.pitchClass, tuningId]
  );

  const samePosSet = useMemo(
    () => new Set(samePitchPositions.map((p) => `${p.stringNumber}-${p.fret}`)),
    [samePitchPositions]
  );

  const handleSelectCell = (stringNum: 1 | 2 | 3 | 4 | 5 | 6, fret: number) => {
    const pos = getFretPosition(stringNum, fret, tuningId);
    setSelectedPos(pos);
    void guitarEngine.playNote(pos.midi, { mode, velocity: 0.85 });
  };

  const handleSelectPitchClass = (pc: string) => {
    const matches = findPositionsByPitchClass(pc, MAX_FRET, tuningId);
    if (matches.length > 0) {
      setSelectedPos(matches[0]);
      void guitarEngine.playNote(matches[0].midi, { mode, velocity: 0.85 });
    }
  };

  return (
    <div className="rounded-3xl bg-white border border-stone-200 p-4 shadow-xs space-y-3.5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
            <Compass className="w-3 h-3" />
            指板音符全景探索
          </span>
          <h4 className="text-base font-black text-stone-900 mt-1">
            点击任意品格，看透整个指板的同音分布
          </h4>
        </div>
        <button
          type="button"
          onClick={() => void guitarEngine.playNote(selectedPos.midi, { mode, velocity: 0.9 })}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-stone-900 text-white text-xs font-bold shrink-0"
        >
          <Volume2 className="w-3.5 h-3.5" />
          听此音
        </button>
      </div>

      {/* Selected Note Inspector Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center tabular-nums">
        <div className="rounded-xl bg-[#FAF7F2] border border-stone-200 p-2.5">
          <div className="text-[11px] text-stone-500">当前音名 / 唱名</div>
          <div className="text-lg font-black text-amber-800">
            {selectedPos.noteName} ({selectedPos.solfege})
          </div>
        </div>
        <div className="rounded-xl bg-[#FAF7F2] border border-stone-200 p-2.5">
          <div className="text-[11px] text-stone-500">所在位置</div>
          <div className="text-lg font-black text-stone-900">
            {selectedPos.stringNumber}弦 {selectedPos.fret === 0 ? '空弦' : `${selectedPos.fret}品`}
          </div>
        </div>
        <div className="rounded-xl bg-[#FAF7F2] border border-stone-200 p-2.5">
          <div className="text-[11px] text-stone-500">精确频率</div>
          <div className="text-lg font-black text-stone-900">{selectedPos.frequency.toFixed(2)} Hz</div>
        </div>
        <div className="rounded-xl bg-[#FAF7F2] border border-stone-200 p-2.5">
          <div className="text-[11px] text-stone-500">MIDI 编号</div>
          <div className="text-lg font-black text-stone-900">#{selectedPos.midi}</div>
        </div>
      </div>

      {/* Quick Pitch Class Filter */}
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
        <span className="text-[11px] text-stone-500 shrink-0 mr-1">高亮全指板音名:</span>
        {NOTE_NAMES_SHARP.map((pc) => (
          <button
            key={pc}
            type="button"
            onClick={() => handleSelectPitchClass(pc)}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold shrink-0 ${
              selectedPos.pitchClass === pc
                ? 'bg-amber-600 text-white'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            }`}
          >
            {pc}
          </button>
        ))}
      </div>

      {/* Scrollable Interactive Fretboard */}
      <div className="scroll-x-contained rounded-2xl acoustic-wood-board border border-[#2b170e] p-2">
        <div style={{ width: '670px' }} className="select-none">
          {/* Fret Numbers */}
          <div className="flex items-center text-[10px] font-bold text-amber-100/70 pb-1 border-b border-white/10">
            <div className="w-[52px] text-center">空弦</div>
            {Array.from({ length: MAX_FRET }, (_, i) => i + 1).map((f) => (
              <div key={`exf-${f}`} className="w-[50px] text-center">
                {f}品
              </div>
            ))}
          </div>

          {STRINGS.map((sNum) => (
            <div key={`exr-${sNum}`} className="flex items-center h-9 relative">
              <div
                className="pointer-events-none absolute left-[52px] right-0 top-1/2 -translate-y-1/2 bg-amber-200/55"
                style={{ height: `${1.1 + (sNum - 1) * 0.35}px` }}
              />
              {Array.from({ length: MAX_FRET + 1 }, (_, f) => f).map((fret) => {
                const pos = getFretPosition(sNum, fret, tuningId);
                const isExact = selectedPos.stringNumber === sNum && selectedPos.fret === fret;
                const isSamePC = samePosSet.has(`${sNum}-${fret}`);
                const isExactUnison = pos.midi === selectedPos.midi && !isExact;
                return (
                  <button
                    key={`exc-${sNum}-${fret}`}
                    type="button"
                    onClick={() => handleSelectCell(sNum, fret)}
                    className={`relative z-10 h-full flex items-center justify-center shrink-0 ${
                      fret === 0
                        ? 'w-[52px] border-r-4 border-[#EFE7D8] bg-black/35'
                        : 'w-[50px] border-r border-white/20'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold transition-all ${
                        isExact
                          ? 'bg-amber-400 text-stone-950 scale-110 ring-2 ring-white shadow-md'
                          : isExactUnison
                            ? 'bg-emerald-400 text-stone-950 ring-2 ring-emerald-200'
                            : isSamePC
                              ? 'bg-sky-400/90 text-slate-950'
                              : 'text-amber-100/55 hover:bg-white/15 hover:text-white'
                      }`}
                    >
                      {pos.pitchClass}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Same Pitch Class Locations Summary */}
      <div className="text-xs text-stone-600 bg-stone-50 rounded-xl p-3 border border-stone-200/70 flex flex-wrap items-center gap-2">
        <span className="font-bold text-stone-800">
          全指板共找到 {samePitchPositions.length} 个 {selectedPos.pitchClass} 音：
        </span>
        <span className="inline-flex items-center gap-1 text-[11px]">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" /> 当前点击
        </span>
        <span className="inline-flex items-center gap-1 text-[11px]">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" /> 异弦同高（完全同音高）
        </span>
        <span className="inline-flex items-center gap-1 text-[11px]">
          <span className="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block" /> 同名八度音
        </span>
      </div>
    </div>
  );
};
