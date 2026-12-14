import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX, Sparkles, SlidersHorizontal, ArrowDown, ArrowUp, RotateCcw, ZoomIn } from 'lucide-react';
import { guitarEngine } from '../audio/guitarEngine';
import { CHORDS, CHORD_MAP } from '../data/chords';
import { useProgress } from '../context/ProgressContext';
import type { FretPosition, GuitarMode } from '../types';
import { getFretPosition, TUNING_PRESETS } from '../utils/music';

interface VirtualGuitarStudioProps {
  initialChordId?: string | null;
}

const SINGLE_DOT_FRETS = new Set([3, 5, 7, 9, 15, 17, 19]);
const DOUBLE_DOT_FRETS = new Set([12]);
const QUICK_CHORD_IDS = ['C', 'G', 'D', 'A', 'E', 'Am', 'Em', 'Dm', 'F', 'G7'];
// Top-to-bottom display order matches TAB & player's downward view: String 1 (thin, E4) -> String 6 (thick, E2)
const DISPLAY_STRINGS: (1 | 2 | 3 | 4 | 5 | 6)[] = [1, 2, 3, 4, 5, 6];

export const VirtualGuitarStudio: React.FC<VirtualGuitarStudioProps> = ({ initialChordId }) => {
  const { progress, updateSettings, audioReady, unlockAudio, recordChordPractice } = useProgress();
  const mode: GuitarMode = progress.settings.guitarMode;
  const tuningId = progress.settings.defaultTuning;
  const tuning = TUNING_PRESETS[tuningId];

  const [maxFret, setMaxFret] = useState<number>(15);
  const [zoomLevel, setZoomLevel] = useState<'compact' | 'normal' | 'large'>('normal');
  const [playMode, setPlayMode] = useState<'pluck' | 'chord'>('pluck');
  const [palmMute, setPalmMute] = useState(false);

  // Held fret per string (1..6): 0 = open, -1 = muted, >0 = pressed fret
  const [heldFrets, setHeldFrets] = useState<Record<number, number>>({
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
    6: 0,
  });
  const [activeChordId, setActiveChordId] = useState<string | null>(initialChordId ?? null);
  const [vibratingStrings, setVibratingStrings] = useState<Record<number, number>>({});
  const [lastPlayed, setLastPlayed] = useState<FretPosition | null>(null);
  const [sampleReady, setSampleReady] = useState<'sample' | 'physical-model'>(() =>
    guitarEngine.getSampleStatus(mode)
  );

  const neckScrollRef = useRef<HTMLDivElement | null>(null);
  const lastSwipedStringRef = useRef<number | null>(null);

  // Preload samples when mode switches
  useEffect(() => {
    let active = true;
    guitarEngine.preloadMode(mode).then(() => {
      if (active) setSampleReady(guitarEngine.getSampleStatus(mode));
    });
    return () => {
      active = false;
    };
  }, [mode]);

  // Apply initial chord if provided
  useEffect(() => {
    if (initialChordId && CHORD_MAP[initialChordId]) {
      applyChordPreset(initialChordId, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialChordId]);

  const fretWidth = zoomLevel === 'compact' ? 54 : zoomLevel === 'large' ? 78 : 64;
  const rowHeight = zoomLevel === 'compact' ? 38 : zoomLevel === 'large' ? 48 : 43;

  const fretsArray = useMemo(
    () => Array.from({ length: maxFret }, (_, i) => i + 1),
    [maxFret]
  );

  const triggerStringVibration = (stringNum: number) => {
    setVibratingStrings((prev) => ({ ...prev, [stringNum]: Date.now() }));
  };

  const pluckPosition = (stringNum: 1 | 2 | 3 | 4 | 5 | 6, fret: number) => {
    const pos = getFretPosition(stringNum, fret, tuningId);
    setLastPlayed(pos);
    triggerStringVibration(stringNum);
    void guitarEngine.playNote(pos.midi, { mode, palmMute, velocity: 0.85 });
  };

  const handleFretTap = (stringNum: 1 | 2 | 3 | 4 | 5 | 6, fret: number) => {
    if (playMode === 'pluck') {
      pluckPosition(stringNum, fret);
    } else {
      // Left-hand latch mode: toggle fret or set to open
      setActiveChordId(null);
      setHeldFrets((prev) => {
        const nextFret = prev[stringNum] === fret && fret > 0 ? 0 : fret;
        const pos = getFretPosition(stringNum, nextFret, tuningId);
        setLastPlayed(pos);
        triggerStringVibration(stringNum);
        void guitarEngine.playNote(pos.midi, { mode, palmMute, velocity: 0.78 });
        return { ...prev, [stringNum]: nextFret };
      });
    }
  };

  const toggleMuteString = (stringNum: 1 | 2 | 3 | 4 | 5 | 6) => {
    if (playMode === 'pluck') {
      pluckPosition(stringNum, 0);
      return;
    }
    setActiveChordId(null);
    setHeldFrets((prev) => {
      const curr = prev[stringNum];
      if (curr === -1) {
        pluckPosition(stringNum, 0);
        return { ...prev, [stringNum]: 0 };
      }
      if (curr === 0) {
        return { ...prev, [stringNum]: -1 };
      }
      pluckPosition(stringNum, 0);
      return { ...prev, [stringNum]: 0 };
    });
  };

  const applyChordPreset = (chordId: string, alsoStrum = true) => {
    const chord = CHORD_MAP[chordId];
    if (!chord) return;
    // chord.frets is ordered [s6, s5, s4, s3, s2, s1]
    const nextHeld: Record<number, number> = {
      6: chord.frets[0],
      5: chord.frets[1],
      4: chord.frets[2],
      3: chord.frets[3],
      2: chord.frets[4],
      1: chord.frets[5],
    };
    setHeldFrets(nextHeld);
    setActiveChordId(chordId);
    setPlayMode('chord');
    scrollToFret(Math.max(0, chord.baseFret - 1));
    recordChordPractice(chordId);

    if (alsoStrum) {
      const midis: number[] = [];
      for (let s = 6; s >= 1; s--) {
        const f = nextHeld[s];
        if (f >= 0) {
          midis.push(getFretPosition(s as 1 | 2 | 3 | 4 | 5 | 6, f, tuningId).midi);
          triggerStringVibration(s);
        }
      }
      void guitarEngine.strumNotes(midis, { mode, direction: 'down', spreadMs: 24, palmMute });
    }
  };

  const clearHeldFrets = () => {
    setActiveChordId(null);
    setHeldFrets({ 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 });
  };

  const strumCurrentShape = (direction: 'down' | 'up') => {
    const midis: number[] = [];
    for (let s = 6; s >= 1; s--) {
      const f = playMode === 'chord' ? heldFrets[s] : 0;
      if (f >= 0) {
        midis.push(getFretPosition(s as 1 | 2 | 3 | 4 | 5 | 6, f, tuningId).midi);
        triggerStringVibration(s);
      }
    }
    void guitarEngine.strumNotes(midis, { mode, direction, spreadMs: 22, palmMute });
  };

  const scrollToFret = (fretNum: number) => {
    if (!neckScrollRef.current) return;
    const x = Math.max(0, (fretNum - 1) * fretWidth);
    neckScrollRef.current.scrollTo({ left: x, behavior: 'smooth' });
  };

  // Interactive right-hand vertical swipe strum across strings
  const handleStrumZonePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.buttons === 0 && e.pointerType === 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relY = e.clientY - rect.top;
    const idx = Math.floor((relY / rect.height) * 6);
    if (idx < 0 || idx > 5) return;
    // Top of strum bar is String 6 (down-strum moves 6 -> 1)
    const stringNum = (6 - idx) as 1 | 2 | 3 | 4 | 5 | 6;
    if (lastSwipedStringRef.current !== stringNum) {
      lastSwipedStringRef.current = stringNum;
      const fret = playMode === 'chord' ? heldFrets[stringNum] : 0;
      if (fret >= 0) {
        pluckPosition(stringNum, fret);
      }
    }
  };

  const isElectric = mode === 'electric';

  return (
    <div
      className={`rounded-3xl border transition-colors duration-300 overflow-hidden shadow-sm ${
        isElectric
          ? 'bg-[#0F1218] border-slate-800 text-slate-100'
          : 'bg-[#FBF8F3] border-stone-200/90 text-stone-900'
      }`}
    >
      {/* Top Studio Header & Mode Switcher */}
      <div
        className={`px-4 py-3.5 border-b flex flex-wrap items-center justify-between gap-2.5 ${
          isElectric ? 'border-slate-800/90 bg-[#141821]' : 'border-stone-200/80 bg-white/80'
        }`}
      >
        <div className="flex items-center gap-2">
          <div
            className={`inline-flex rounded-xl p-1 ${
              isElectric ? 'bg-slate-900 border border-slate-700' : 'bg-stone-100 border border-stone-200'
            }`}
          >
            <button
              type="button"
              onClick={() => updateSettings({ guitarMode: 'acoustic' })}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                !isElectric
                  ? 'bg-amber-700 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              原声民谣
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ guitarMode: 'electric' })}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                isElectric
                  ? 'bg-sky-500 text-slate-950 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              现代电吉他
            </button>
          </div>
          <span
            className={`hidden sm:inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-medium ${
              isElectric
                ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                : 'bg-amber-50 text-amber-800 border border-amber-200'
            }`}
          >
            <Sparkles className="w-3 h-3" />
            {sampleReady === 'sample' ? '真实采样音色' : '物理建模音色'}
          </span>
        </div>

        {/* Audio Volume & Unlock */}
        <div className="flex items-center gap-2">
          {!audioReady && (
            <button
              type="button"
              onClick={() => void unlockAudio()}
              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-600 text-white animate-pulse"
            >
              启用音频
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              updateSettings({
                masterVolume: progress.settings.masterVolume > 0 ? 0 : 0.85,
              })
            }
            aria-label="静音切换"
            className={`p-1.5 rounded-lg ${
              isElectric ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-stone-100 text-stone-600'
            }`}
          >
            {progress.settings.masterVolume > 0 ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={progress.settings.masterVolume}
            onChange={(e) => updateSettings({ masterVolume: parseFloat(e.target.value) })}
            className="w-20 accent-amber-600 cursor-pointer"
            aria-label="主音量"
          />
        </div>
      </div>

      {/* Live Note Readout & Interaction Mode Bar */}
      <div
        className={`px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b text-xs ${
          isElectric ? 'border-slate-800/80 bg-[#11151E]' : 'border-stone-200/70 bg-[#F7F2E9]'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`px-2.5 py-1 rounded-lg font-mono font-bold text-sm tabular-nums ${
              isElectric
                ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                : 'bg-white text-amber-900 border border-amber-200/90'
            }`}
          >
            {lastPlayed ? lastPlayed.noteName : '点击指板发声'}
          </div>
          {lastPlayed ? (
            <div className={`truncate tabular-nums ${isElectric ? 'text-slate-400' : 'text-stone-600'}`}>
              {lastPlayed.stringNumber}弦 {lastPlayed.fret === 0 ? '空弦' : `${lastPlayed.fret}品`} ·{' '}
              {lastPlayed.solfege} · MIDI {lastPlayed.midi} · {lastPlayed.frequency.toFixed(1)}Hz
            </div>
          ) : (
            <div className={`truncate ${isElectric ? 'text-slate-400' : 'text-stone-500'}`}>
              {tuning.name} · 横向滑动指板可探索高把位
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPlayMode('pluck')}
            className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
              playMode === 'pluck'
                ? isElectric
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-stone-900 text-white'
                : isElectric
                  ? 'bg-slate-800 text-slate-300'
                  : 'bg-white text-stone-600 border border-stone-200'
            }`}
          >
            单音即弹
          </button>
          <button
            type="button"
            onClick={() => setPlayMode('chord')}
            className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
              playMode === 'chord'
                ? isElectric
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-stone-900 text-white'
                : isElectric
                  ? 'bg-slate-800 text-slate-300'
                  : 'bg-white text-stone-600 border border-stone-200'
            }`}
          >
            左右手和弦
          </button>
          <button
            type="button"
            onClick={() => setPalmMute((v) => !v)}
            className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
              palmMute
                ? 'bg-rose-600 text-white'
                : isElectric
                  ? 'bg-slate-800 text-slate-300'
                  : 'bg-white text-stone-600 border border-stone-200'
            }`}
          >
            闷音
          </button>
        </div>
      </div>

      {/* Fret Jump Shortcuts, Zoom, Note Toggle */}
      <div
        className={`px-4 py-2 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar border-b ${
          isElectric ? 'border-slate-800/70 bg-[#10141D]' : 'border-stone-200/70 bg-[#FBF8F3]'
        }`}
      >
        <div className="flex items-center gap-1.5 shrink-0">
          <span className={`text-[11px] font-medium ${isElectric ? 'text-slate-400' : 'text-stone-500'}`}>
            跳转品格:
          </span>
          {[
            { label: '低把位', fret: 1 },
            { label: '5品', fret: 5 },
            { label: '7品', fret: 7 },
            { label: '9品', fret: 9 },
            { label: '12品', fret: 12 },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => scrollToFret(item.fret)}
              className={`px-2 py-1 rounded-md text-[11px] font-medium ${
                isElectric
                  ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setMaxFret((m) => (m === 15 ? 20 : 15))}
            className={`px-2 py-1 rounded-md text-[11px] font-medium ${
              isElectric
                ? 'bg-slate-800/80 text-sky-300 border border-sky-500/30'
                : 'bg-amber-50 text-amber-800 border border-amber-200'
            }`}
          >
            {maxFret === 15 ? '扩展至20品' : '收起至15品'}
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() =>
              setZoomLevel((z) => (z === 'compact' ? 'normal' : z === 'normal' ? 'large' : 'compact'))
            }
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium ${
              isElectric ? 'bg-slate-800 text-slate-200' : 'bg-stone-100 text-stone-700'
            }`}
          >
            <ZoomIn className="w-3 h-3" />
            {zoomLevel === 'compact' ? '紧凑' : zoomLevel === 'large' ? '大触控' : '标准'}
          </button>
          <button
            type="button"
            onClick={() =>
              updateSettings({ showNoteNamesOnFretboard: !progress.settings.showNoteNamesOnFretboard })
            }
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium ${
              progress.settings.showNoteNamesOnFretboard
                ? isElectric
                  ? 'bg-sky-500/20 text-sky-300'
                  : 'bg-amber-100 text-amber-900'
                : isElectric
                  ? 'bg-slate-800 text-slate-400'
                  : 'bg-stone-100 text-stone-500'
            }`}
          >
            <SlidersHorizontal className="w-3 h-3" />
            音名
          </button>
        </div>
      </div>

      {/* Quick Chord Loader Strip */}
      <div
        className={`px-4 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b ${
          isElectric ? 'border-slate-800/70 bg-[#12161F]' : 'border-stone-200/70 bg-white/60'
        }`}
      >
        <span className={`text-[11px] font-medium shrink-0 ${isElectric ? 'text-slate-400' : 'text-stone-500'}`}>
          一键按和弦:
        </span>
        {QUICK_CHORD_IDS.map((cid) => {
          const ch = CHORD_MAP[cid];
          if (!ch) return null;
          const active = activeChordId === cid;
          return (
            <button
              key={cid}
              type="button"
              onClick={() => applyChordPreset(cid, true)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold shrink-0 transition-all ${
                active
                  ? isElectric
                    ? 'bg-sky-500 text-slate-950 shadow-xs'
                    : 'bg-amber-700 text-white shadow-xs'
                  : isElectric
                    ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    : 'bg-stone-100 text-stone-800 hover:bg-amber-50'
              }`}
            >
              {ch.name}
            </button>
          );
        })}
        {playMode === 'chord' && (
          <button
            type="button"
            onClick={clearHeldFrets}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium shrink-0 ${
              isElectric ? 'bg-slate-800 text-slate-300' : 'bg-stone-200/80 text-stone-700'
            }`}
          >
            <RotateCcw className="w-3 h-3" />
            清空按弦
          </button>
        )}
      </div>

      {/* MAIN INTERACTIVE FRETBOARD (Independently Scrollable on X) */}
      <div className="relative p-3">
        <div
          ref={neckScrollRef}
          className={`scroll-x-contained rounded-2xl border shadow-inner ${
            isElectric
              ? 'electric-ebony-board border-slate-700/80'
              : 'acoustic-wood-board border-[#2b170e]'
          }`}
        >
          <div
            className="relative select-none"
            style={{ width: `${74 + maxFret * fretWidth}px` }}
          >
            {/* Fret Numbers Header */}
            <div className="flex items-center h-7 border-b border-white/10 text-[11px] font-semibold tabular-nums">
              <div className="w-[74px] shrink-0 text-center text-white/75 sticky left-0 z-20 bg-black/55 backdrop-blur-xs h-full flex items-center justify-center border-r-4 border-[#EFE7D8]">
                空弦 0
              </div>
              {fretsArray.map((fret) => (
                <div
                  key={`fnum-${fret}`}
                  style={{ width: `${fretWidth}px` }}
                  className={`shrink-0 text-center ${
                    DOUBLE_DOT_FRETS.has(fret)
                      ? isElectric
                        ? 'text-sky-400 font-bold'
                        : 'text-amber-300 font-bold'
                      : SINGLE_DOT_FRETS.has(fret)
                        ? 'text-white/90'
                        : 'text-white/50'
                  }`}
                >
                  {fret}
                </div>
              ))}
            </div>

            {/* Fretboard Strings & Cells */}
            <div className="relative">
              {/* Background Inlay Dots */}
              <div className="pointer-events-none absolute inset-0 flex">
                <div className="w-[74px] shrink-0" />
                {fretsArray.map((fret) => (
                  <div
                    key={`inlay-${fret}`}
                    style={{ width: `${fretWidth}px` }}
                    className="shrink-0 relative border-r-[2.5px] border-stone-300/65"
                  >
                    {SINGLE_DOT_FRETS.has(fret) && (
                      <div
                        className={`w-3 h-3 rounded-full absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 ${
                          isElectric ? 'bg-sky-400/30 ring-1 ring-sky-300/40' : 'bg-[#F5EBDC]/60'
                        }`}
                      />
                    )}
                    {DOUBLE_DOT_FRETS.has(fret) && (
                      <>
                        <div
                          className={`w-3 h-3 rounded-full absolute left-1/2 top-[28%] -translate-x-1/2 -translate-y-1/2 ${
                            isElectric ? 'bg-sky-400/45 ring-1 ring-sky-300/60' : 'bg-[#F5EBDC]/75'
                          }`}
                        />
                        <div
                          className={`w-3 h-3 rounded-full absolute left-1/2 top-[72%] -translate-x-1/2 -translate-y-1/2 ${
                            isElectric ? 'bg-sky-400/45 ring-1 ring-sky-300/60' : 'bg-[#F5EBDC]/75'
                          }`}
                        />
                      </>
                    )}
                  </div>
                ))}
              </div>

              {/* 6 String Rows (1 -> 6 top to bottom) */}
              {DISPLAY_STRINGS.map((stringNum) => {
                const openPos = getFretPosition(stringNum, 0, tuningId);
                const heldFret = heldFrets[stringNum];
                const isVibrating = Boolean(vibratingStrings[stringNum]);
                const stringThickness = 1.4 + (stringNum - 1) * 0.52;
                const stringColor = isElectric
                  ? stringNum >= 4
                    ? 'linear-gradient(180deg, #CBD5E1, #64748B)'
                    : 'linear-gradient(180deg, #F8FAFC, #94A3B8)'
                  : stringNum >= 3
                    ? 'linear-gradient(180deg, #EBC486, #A87437)'
                    : 'linear-gradient(180deg, #F7F2E8, #BEB6A8)';

                return (
                  <div
                    key={`row-${stringNum}`}
                    style={{ height: `${rowHeight}px` }}
                    className="relative flex items-center"
                  >
                    {/* Continuous Metallic String Line */}
                    <div
                      key={`vib-${stringNum}-${vibratingStrings[stringNum] ?? 0}`}
                      className={`pointer-events-none absolute left-[74px] right-0 z-10 ${
                        isVibrating ? 'string-vibrating' : ''
                      }`}
                      style={{
                        height: `${stringThickness}px`,
                        background: stringColor,
                        boxShadow: isElectric
                          ? '0 0 6px rgba(56,189,248,0.22)'
                          : '0 1px 2px rgba(0,0,0,0.45)',
                      }}
                    />

                    {/* Sticky Nut / Open String Button */}
                    <button
                      type="button"
                      onClick={() => toggleMuteString(stringNum)}
                      className={`sticky left-0 z-20 w-[74px] h-full shrink-0 flex items-center justify-between px-2 border-r-4 border-[#EFE7D8] transition-colors ${
                        isElectric
                          ? 'bg-[#151924]/95 hover:bg-slate-800 text-slate-100'
                          : 'bg-[#2C1910]/95 hover:bg-[#3B2216] text-amber-50'
                      }`}
                    >
                      <span className="text-[11px] font-bold opacity-75">{stringNum}弦</span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[11px] font-bold tabular-nums ${
                          playMode === 'chord' && heldFret === -1
                            ? 'bg-rose-500/25 text-rose-300'
                            : playMode === 'chord' && heldFret === 0
                              ? isElectric
                                ? 'bg-sky-500 text-slate-950'
                                : 'bg-amber-500 text-stone-950'
                              : 'bg-white/10 text-white'
                        }`}
                      >
                        {playMode === 'chord' && heldFret === -1 ? '×' : openPos.noteName}
                      </span>
                    </button>

                    {/* Fret Touch Targets */}
                    {fretsArray.map((fret) => {
                      const pos = getFretPosition(stringNum, fret, tuningId);
                      const isHeld = playMode === 'chord' && heldFret === fret;
                      const isLastHere =
                        lastPlayed?.stringNumber === stringNum && lastPlayed?.fret === fret;

                      return (
                        <button
                          key={`cell-${stringNum}-${fret}`}
                          type="button"
                          onClick={() => handleFretTap(stringNum, fret)}
                          style={{ width: `${fretWidth}px` }}
                          className="relative z-10 h-full shrink-0 flex items-center justify-center group active:scale-95 transition-transform"
                          aria-label={`${stringNum}弦 ${fret}品 ${pos.noteName}`}
                        >
                          {isHeld ? (
                            <span
                              className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold shadow-md ring-2 ring-white/80 ${
                                isElectric
                                  ? 'bg-sky-400 text-slate-950'
                                  : 'bg-amber-500 text-stone-950'
                              }`}
                            >
                              {pos.pitchClass}
                            </span>
                          ) : isLastHere ? (
                            <span
                              className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold shadow-md ${
                                isElectric
                                  ? 'bg-cyan-400/90 text-slate-950'
                                  : 'bg-amber-300 text-stone-950'
                              }`}
                            >
                              {pos.pitchClass}
                            </span>
                          ) : progress.settings.showNoteNamesOnFretboard ? (
                            <span
                              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full transition-opacity ${
                                isElectric
                                  ? 'bg-slate-950/65 text-slate-300/80 group-hover:bg-sky-500/30 group-hover:text-white'
                                  : 'bg-black/40 text-amber-100/80 group-hover:bg-amber-500/40 group-hover:text-white'
                              }`}
                            >
                              {pos.pitchClass}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Right-Hand Strum & Pick Zone (Spruce Soundhole for Acoustic / Dual Humbucker for Electric) */}
      <div className="px-3 pb-3.5">
        <div
          className={`rounded-2xl p-3 border flex flex-col sm:flex-row items-stretch gap-3 ${
            isElectric
              ? 'bg-[#161B26] border-slate-700/80'
              : 'acoustic-spruce-top border-amber-700/25'
          }`}
        >
          {/* Quick Strum Buttons */}
          <div className="flex sm:flex-col gap-2 justify-center sm:w-36 shrink-0">
            <button
              type="button"
              onClick={() => strumCurrentShape('down')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold shadow-xs active:scale-[0.98] transition-transform ${
                isElectric
                  ? 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                  : 'bg-stone-900 text-amber-50 hover:bg-stone-800'
              }`}
            >
              <ArrowDown className="w-4 h-4" />
              向下扫弦 ↓
            </button>
            <button
              type="button"
              onClick={() => strumCurrentShape('up')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold shadow-xs active:scale-[0.98] transition-transform ${
                isElectric
                  ? 'bg-slate-800 text-sky-300 border border-sky-500/35 hover:bg-slate-700'
                  : 'bg-white/90 text-stone-900 border border-amber-900/20 hover:bg-white'
              }`}
            >
              <ArrowUp className="w-4 h-4" />
              向上扫弦 ↑
            </button>
          </div>

          {/* Interactive 6-String Right-Hand Swipe Pad */}
          <div
            onPointerDown={(e) => {
              lastSwipedStringRef.current = null;
              handleStrumZonePointerMove(e);
            }}
            onPointerMove={handleStrumZonePointerMove}
            onPointerUp={() => {
              lastSwipedStringRef.current = null;
            }}
            onPointerLeave={() => {
              lastSwipedStringRef.current = null;
            }}
            style={{ touchAction: 'none' }}
            className={`flex-1 rounded-xl px-3 py-2 flex flex-col justify-between min-h-[112px] cursor-pointer select-none relative overflow-hidden ${
              isElectric
                ? 'bg-[#0C0F15] border border-slate-700'
                : 'bg-[#21130C]/90 border border-amber-900/40'
            }`}
          >
            <div className="flex items-center justify-between text-[10px] font-medium text-white/65 mb-1">
              <span>右手划弦区（上下滑动即可连贯扫弦）</span>
              <span>
                {activeChordId
                  ? `当前和弦: ${CHORD_MAP[activeChordId]?.name}`
                  : playMode === 'chord'
                    ? '自定义指型'
                    : '空弦扫奏'}
              </span>
            </div>
            <div className="flex-1 flex flex-col justify-around py-0.5">
              {[6, 5, 4, 3, 2, 1].map((sNum) => {
                const f = playMode === 'chord' ? heldFrets[sNum] : 0;
                const isMuted = f === -1;
                return (
                  <div key={`pad-${sNum}`} className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-white/60 w-5">{sNum}弦</span>
                    <div
                      className={`flex-1 rounded-full transition-opacity ${
                        isMuted ? 'opacity-20' : 'opacity-95'
                      }`}
                      style={{
                        height: `${1.3 + (sNum - 1) * 0.45}px`,
                        background: isElectric
                          ? '#7DD3FC'
                          : sNum >= 3
                            ? '#E5B97A'
                            : '#F4EDE1',
                      }}
                    />
                    <span className="text-[10px] font-mono text-white/75 w-7 text-right">
                      {isMuted ? '×' : f === 0 ? '空' : `${f}品`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Subtle footer hint */}
      <div
        className={`px-4 py-2 text-[11px] flex items-center justify-between ${
          isElectric ? 'text-slate-400 bg-[#0B0D12]' : 'text-stone-500 bg-[#F3ECE0]'
        }`}
      >
        <span>当前音库含 {CHORDS.length} 个标准和弦</span>
        <span>建议佩戴耳机或调高手机媒体音量</span>
      </div>
    </div>
  );
};
