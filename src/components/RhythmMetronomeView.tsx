import React, { useEffect, useRef, useState } from 'react';
import { Play, Square, Minus, Plus, Hand, Volume2, VolumeX } from 'lucide-react';
import { metronomeEngine, PrecisionMetronomeEngine } from '../audio/metronomeEngine';
import { RHYTHM_PATTERNS } from '../data/rhythms';
import { CHORD_MAP } from '../data/chords';
import { useProgress } from '../context/ProgressContext';
import type { RhythmPattern } from '../types';
import { chordFretsToMidis } from '../utils/music';

const DEMO_CHORDS = ['C', 'G', 'Am', 'Em', 'D', 'F'];

export const RhythmMetronomeView: React.FC = () => {
  const { progress } = useProgress();
  const mode = progress.settings.guitarMode;

  const [selectedPattern, setSelectedPattern] = useState<RhythmPattern>(RHYTHM_PATTERNS[1]);
  const [bpm, setBpm] = useState<number>(RHYTHM_PATTERNS[1].defaultBpm);
  const [timeSig, setTimeSig] = useState<'2/4' | '3/4' | '4/4'>(RHYTHM_PATTERNS[1].timeSignature);
  const [accentFirst, setAccentFirst] = useState(true);
  const [clickMuted, setClickMuted] = useState(false);
  const [guitarDemoOn, setGuitarDemoOn] = useState(true);
  const [demoChordId, setDemoChordId] = useState<string>(RHYTHM_PATTERNS[1].chordId);

  const [isPlaying, setIsPlaying] = useState(false);
  const [activeStep, setActiveStep] = useState<number>(-1);
  const [activeBeat, setActiveBeat] = useState<number>(-1);

  // Tap tempo & follow-along rhythm accuracy
  const tapTimesRef = useRef<number[]>([]);
  const lastBeatTimestampRef = useRef<number>(0);
  const [followFeedback, setFollowFeedback] = useState<string | null>(null);
  const [followStats, setFollowStats] = useState<{ hits: number; total: number }>({ hits: 0, total: 0 });

  const patternRef = useRef(selectedPattern);
  const guitarDemoOnRef = useRef(guitarDemoOn);
  const demoChordIdRef = useRef(demoChordId);
  const modeRef = useRef(mode);

  patternRef.current = selectedPattern;
  guitarDemoOnRef.current = guitarDemoOn;
  demoChordIdRef.current = demoChordId;
  modeRef.current = mode;

  useEffect(() => {
    return () => {
      metronomeEngine.stop();
    };
  }, []);

  const beatsPerBar = timeSig === '2/4' ? 2 : timeSig === '3/4' ? 3 : 4;

  const stopMetronome = () => {
    metronomeEngine.stop();
    setIsPlaying(false);
    setActiveStep(-1);
    setActiveBeat(-1);
  };

  const startMetronome = async (overrideBpm?: number, overridePattern?: RhythmPattern) => {
    const pat = overridePattern ?? selectedPattern;
    const targetBpm = overrideBpm ?? bpm;
    const bpb = pat.timeSignature === '2/4' ? 2 : pat.timeSignature === '3/4' ? 3 : 4;

    setIsPlaying(true);
    await metronomeEngine.start(
      {
        bpm: targetBpm,
        beatsPerBar: bpb,
        subdivision: pat.subdivision,
        accentFirstBeat: accentFirst,
        muted: clickMuted,
      },
      ({ stepIndex, beatIndex, isMainBeat, scheduledTime }) => {
        setActiveStep(stepIndex);
        setActiveBeat(beatIndex);
        if (isMainBeat) {
          lastBeatTimestampRef.current = performance.now();
        }

        const currentPat = patternRef.current;
        const stepObj = currentPat.steps[stepIndex];
        if (guitarDemoOnRef.current && stepObj && stepObj.active) {
          const chord = CHORD_MAP[demoChordIdRef.current] ?? CHORD_MAP.C;
          const midis = chordFretsToMidis(chord.frets, progress.settings.defaultTuning).map(
            (x) => x.midi
          );
          PrecisionMetronomeEngine.triggerGuitarAction(
            stepObj.symbol,
            midis,
            scheduledTime,
            modeRef.current,
            stepObj.stringNum
          );
        }
      }
    );
  };

  // Sync live parameter updates without glitching
  useEffect(() => {
    if (isPlaying) {
      metronomeEngine.updateConfig({
        bpm,
        accentFirstBeat: accentFirst,
        muted: clickMuted,
      });
    }
  }, [bpm, accentFirst, clickMuted, isPlaying]);

  const handleSelectPattern = (pat: RhythmPattern) => {
    setSelectedPattern(pat);
    setTimeSig(pat.timeSignature);
    setBpm(pat.defaultBpm);
    setDemoChordId(pat.chordId);
    setFollowStats({ hits: 0, total: 0 });
    setFollowFeedback(null);
    if (isPlaying) {
      void startMetronome(pat.defaultBpm, pat);
    }
  };

  const handleTapTempo = () => {
    const now = performance.now();
    const arr = tapTimesRef.current.filter((t) => now - t < 2400);
    arr.push(now);
    tapTimesRef.current = arr;
    if (arr.length >= 2) {
      let sum = 0;
      for (let i = 1; i < arr.length; i++) sum += arr[i] - arr[i - 1];
      const avgMs = sum / (arr.length - 1);
      const nextBpm = Math.max(40, Math.min(200, Math.round(60000 / avgMs)));
      setBpm(nextBpm);
    }
  };

  const handleFollowTap = () => {
    if (!isPlaying || lastBeatTimestampRef.current === 0) {
      setFollowFeedback('请先点击播放节拍器，再跟着强弱拍敲击！');
      return;
    }
    const now = performance.now();
    const beatMs = 60000 / bpm;
    const sinceLast = now - lastBeatTimestampRef.current;
    const distToNearest = Math.min(sinceLast, Math.abs(beatMs - sinceLast));

    const isAccurate = distToNearest <= 115;
    setFollowStats((s) => ({
      hits: s.hits + (isAccurate ? 1 : 0),
      total: s.total + 1,
    }));
    if (distToNearest <= 55) {
      setFollowFeedback('精准卡拍！误差 < 55ms');
    } else if (isAccurate) {
      setFollowFeedback('稳定合拍！继续保持手腕律动');
    } else {
      setFollowFeedback(sinceLast < beatMs / 2 ? '略偏慢，稍微提前一点落拍' : '略偏快，稳住呼吸再落拍');
    }
  };

  return (
    <div className="space-y-4">
      {/* Main Metronome & Pattern Console */}
      <div className="rounded-3xl bg-white border border-stone-200 p-4 sm:p-5 shadow-xs space-y-4">
        {/* Header & BPM Display */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
              高精度音频调度节拍器
            </span>
            <h3 className="text-lg font-black text-stone-900 mt-0.5">{selectedPattern.name}</h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setBpm((b) => Math.max(40, b - 4))}
              className="w-9 h-9 rounded-xl bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-800"
              aria-label="减速"
            >
              <Minus className="w-4 h-4" />
            </button>
            <div className="text-center min-w-[76px] tabular-nums">
              <div className="text-3xl font-black text-stone-900 leading-none">{bpm}</div>
              <div className="text-[10px] font-semibold text-stone-500 mt-0.5">BPM</div>
            </div>
            <button
              type="button"
              onClick={() => setBpm((b) => Math.min(200, b + 4))}
              className="w-9 h-9 rounded-xl bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-800"
              aria-label="加速"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* BPM Slider + Quick Controls */}
        <div className="space-y-2.5">
          <input
            type="range"
            min={40}
            max={200}
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
            className="w-full accent-amber-600 cursor-pointer"
            aria-label="节拍速度 BPM"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5">
              {(['2/4', '3/4', '4/4'] as const).map((sig) => (
                <button
                  key={sig}
                  type="button"
                  onClick={() => {
                    const match = RHYTHM_PATTERNS.find((p) => p.timeSignature === sig);
                    if (match) handleSelectPattern(match);
                    else setTimeSig(sig);
                  }}
                  className={`px-2.5 py-1 rounded-lg font-bold ${
                    timeSig === sig
                      ? 'bg-stone-900 text-white'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  {sig}
                </button>
              ))}
              <button
                type="button"
                onClick={handleTapTempo}
                className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 font-semibold active:scale-95"
              >
                测速 Tap
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAccentFirst((v) => !v)}
                className={`px-2.5 py-1 rounded-lg font-semibold ${
                  accentFirst ? 'bg-amber-100 text-amber-900' : 'bg-stone-100 text-stone-500'
                }`}
              >
                强拍提示
              </button>
              <button
                type="button"
                onClick={() => setGuitarDemoOn((v) => !v)}
                className={`px-2.5 py-1 rounded-lg font-semibold ${
                  guitarDemoOn ? 'bg-emerald-100 text-emerald-900' : 'bg-stone-100 text-stone-500'
                }`}
              >
                吉他示范音
              </button>
              <button
                type="button"
                onClick={() => setClickMuted((v) => !v)}
                className="p-1.5 rounded-lg bg-stone-100 text-stone-700"
                aria-label="节拍器静音切换"
              >
                {clickMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Visual Beat Pulse Dots */}
        <div className="flex items-center justify-center gap-3 py-1">
          {Array.from({ length: beatsPerBar }).map((_, bIdx) => {
            const lit = isPlaying && activeBeat === bIdx;
            const isFirst = bIdx === 0 && accentFirst;
            return (
              <div
                key={`beat-${bIdx}`}
                className={`flex items-center justify-center rounded-full font-bold text-xs transition-all duration-100 ${
                  isFirst ? 'w-11 h-11' : 'w-9 h-9'
                } ${
                  lit
                    ? isFirst
                      ? 'bg-amber-600 text-white scale-110 shadow-md'
                      : 'bg-stone-900 text-white scale-105'
                    : 'bg-stone-100 text-stone-500 border border-stone-200'
                }`}
              >
                {bIdx + 1}
              </div>
            );
          })}
        </div>

        {/* Strumming / Arpeggio Arrow Timeline */}
        <div className="rounded-2xl bg-[#FAF7F2] border border-stone-200/80 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
            <span className="font-semibold text-stone-700">节奏型动态箭头（同步示范）</span>
            <div className="flex items-center gap-1 shrink-0">
              <span className="text-[11px] text-stone-500 whitespace-nowrap">示范和弦:</span>
              {DEMO_CHORDS.map((cid) => (
                <button
                  key={cid}
                  type="button"
                  onClick={() => setDemoChordId(cid)}
                  className={`px-1.5 py-0.5 rounded text-[11px] font-bold ${
                    demoChordId === cid
                      ? 'bg-amber-700 text-white'
                      : 'bg-white text-stone-600 border border-stone-200'
                  }`}
                >
                  {cid}
                </button>
              ))}
            </div>
          </div>

          <div
            className="grid gap-1.5"
            style={{
              gridTemplateColumns: `repeat(${Math.min(selectedPattern.steps.length, 8)}, minmax(0, 1fr))`,
            }}
          >
            {selectedPattern.steps.map((st, idx) => {
              const current = isPlaying && activeStep === idx;
              return (
                <div
                  key={`step-${idx}`}
                  className={`rounded-xl py-2.5 flex flex-col items-center justify-center border transition-all duration-75 ${
                    current
                      ? 'bg-amber-600 text-white border-amber-700 scale-105 shadow-sm'
                      : st.active
                        ? 'bg-white text-stone-900 border-stone-200'
                        : 'bg-stone-100/80 text-stone-400 border-transparent'
                  }`}
                >
                  <span className="text-[10px] font-mono opacity-75">{st.label}</span>
                  <span className="text-base font-black leading-tight mt-0.5">{st.symbol}</span>
                </div>
              );
            })}
          </div>
          <p className="text-xs text-stone-600 mt-2.5 leading-relaxed">{selectedPattern.description}</p>
        </div>

        {/* Play / Pause & Follow-Along Rhythm Tap */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => (isPlaying ? stopMetronome() : void startMetronome())}
            className={`py-3.5 px-4 rounded-2xl font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all ${
              isPlaying
                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                : 'bg-stone-900 hover:bg-stone-800 text-white'
            }`}
          >
            {isPlaying ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {isPlaying ? '停止循环播放' : '开始循环示范'}
          </button>

          <button
            type="button"
            onClick={handleFollowTap}
            className="py-3.5 px-4 rounded-2xl font-bold text-sm bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300 inline-flex items-center justify-center gap-2 active:scale-[0.96] transition-transform"
          >
            <Hand className="w-4 h-4 text-amber-700" />
            节奏跟随拍打
            {followStats.total > 0 && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-amber-700 text-white tabular-nums">
                {Math.round((followStats.hits / followStats.total) * 100)}%
              </span>
            )}
          </button>
        </div>

        {followFeedback && (
          <div className="text-center text-xs font-semibold text-amber-900 bg-amber-50/90 rounded-xl py-2 px-3 border border-amber-200/70">
            {followFeedback}
          </div>
        )}
      </div>

      {/* Curated Rhythm Patterns Library */}
      <div className="space-y-2">
        <h4 className="text-sm font-bold text-stone-900 px-1">选择扫弦 / 分解 / 音符细分练习型</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {RHYTHM_PATTERNS.map((pat) => {
            const active = pat.id === selectedPattern.id;
            return (
              <button
                key={pat.id}
                type="button"
                onClick={() => handleSelectPattern(pat)}
                className={`rounded-2xl p-3.5 border text-left transition-all ${
                  active
                    ? 'bg-amber-50 border-amber-500 ring-1 ring-amber-400'
                    : 'bg-white border-stone-200 hover:border-stone-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-stone-900">{pat.name}</span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-stone-100 text-stone-700">
                    {pat.timeSignature} · {pat.defaultBpm} BPM
                  </span>
                </div>
                <div className="mt-1.5 font-mono text-xs text-amber-900 tracking-wide">
                  {pat.steps.map((s) => s.symbol).join(' ')}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
