import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, CheckCircle2, AlertTriangle, FlaskConical, Volume2 } from 'lucide-react';
import {
  detectPitchYIN,
  estimateChordFromSpectrum,
  PitchStabilizer,
  type ExperimentalChordMatch,
} from '../audio/pitchDetector';
import { guitarEngine } from '../audio/guitarEngine';
import {
  frequencyToCentsOffset,
  frequencyToMidiFloat,
  midiToFrequency,
  midiToNoteName,
} from '../utils/music';

const TARGET_SINGLE_NOTES = [
  { label: '6弦空弦 E2', midi: 40 },
  { label: '5弦空弦 A2', midi: 45 },
  { label: '5弦3品 C3', midi: 48 },
  { label: '4弦空弦 D3', midi: 50 },
  { label: '3弦空弦 G3', midi: 55 },
  { label: '2弦空弦 B3', midi: 59 },
  { label: '1弦空弦 E4', midi: 64 },
];

export const RealGuitarMicLab: React.FC = () => {
  const [labMode, setLabMode] = useState<'single-note' | 'chord-exp'>('single-note');
  const [listening, setListening] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Stage 1: Single note target matching
  const [targetIdx, setTargetIdx] = useState(0);
  const [matchedCount, setMatchedCount] = useState(0);
  const [liveNote, setLiveNote] = useState<string>('--');
  const [liveCents, setLiveCents] = useState<number>(0);
  const [isTargetHit, setIsTargetHit] = useState(false);

  // Stage 2: Experimental multi-note chord match
  const [chordMatch, setChordMatch] = useState<ExperimentalChordMatch | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const stabilizerRef = useRef(new PitchStabilizer());
  const targetIdxRef = useRef(targetIdx);
  const labModeRef = useRef(labMode);
  const holdHitFramesRef = useRef(0);

  targetIdxRef.current = targetIdx;
  labModeRef.current = labMode;

  const stopMic = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (ctxRef.current) {
      void ctxRef.current.close();
      ctxRef.current = null;
    }
    stabilizerRef.current.reset();
    setListening(false);
    setLiveNote('--');
    setChordMatch(null);
    setIsTargetHit(false);
  }, []);

  useEffect(() => () => stopMic(), [stopMic]);

  const startMic = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMsg('当前浏览器不支持麦克风访问，请在 HTTPS 环境下使用 Safari 或 Chrome。');
      return;
    }
    setErrorMsg(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      streamRef.current = stream;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') await ctx.resume();
      ctxRef.current = ctx;

      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 4096;
      analyser.smoothingTimeConstant = 0.45;
      src.connect(analyser);

      const timeBuf = new Float32Array(analyser.fftSize);
      const freqBuf = new Float32Array(analyser.frequencyBinCount);
      setListening(true);

      const tick = () => {
        if (!ctxRef.current) return;
        if (labModeRef.current === 'single-note') {
          analyser.getFloatTimeDomainData(timeBuf);
          const pitch = detectPitchYIN(timeBuf, ctxRef.current.sampleRate, {
            rmsThreshold: 0.015,
            threshold: 0.14,
          });
          if (pitch && pitch.confidence > 0.72) {
            const stable = stabilizerRef.current.push(pitch.frequency);
            if (stable) {
              const midiEst = Math.round(frequencyToMidiFloat(stable));
              setLiveNote(midiToNoteName(midiEst));

              const target = TARGET_SINGLE_NOTES[targetIdxRef.current];
              const targetFreq = midiToFrequency(target.midi);
              const centsDiff = frequencyToCentsOffset(stable, targetFreq);
              setLiveCents(Math.max(-50, Math.min(50, centsDiff)));

              if (Math.abs(centsDiff) <= 18) {
                setIsTargetHit(true);
                holdHitFramesRef.current += 1;
                if (holdHitFramesRef.current === 14) {
                  setMatchedCount((c) => c + 1);
                  setTargetIdx((prev) => (prev + 1) % TARGET_SINGLE_NOTES.length);
                  holdHitFramesRef.current = 0;
                  setIsTargetHit(false);
                }
              } else {
                setIsTargetHit(false);
                holdHitFramesRef.current = 0;
              }
            }
          }
        } else {
          analyser.getFloatFrequencyData(freqBuf);
          const match = estimateChordFromSpectrum(freqBuf, ctxRef.current.sampleRate, analyser.fftSize);
          setChordMatch(match);
        }

        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setErrorMsg('麦克风权限被拒绝或无法采集音频，请在浏览器设置中开启麦克风权限。');
    }
  };

  const target = TARGET_SINGLE_NOTES[targetIdx];

  return (
    <div className="rounded-3xl bg-white border border-stone-200 p-4 sm:p-5 space-y-4 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-800 border border-sky-200">
            <FlaskConical className="w-3 h-3" />
            真实吉他麦克风识别（独立于虚拟吉他）
          </span>
          <h3 className="text-base font-black text-stone-900 mt-1.5">用你手里的真实吉他跟练</h3>
        </div>
        <button
          type="button"
          onClick={() => (listening ? stopMic() : void startMic())}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold ${
            listening ? 'bg-rose-600 text-white' : 'bg-stone-900 text-white'
          }`}
        >
          {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          {listening ? '关闭麦克风' : '开启真琴拾音'}
        </button>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 gap-1.5 bg-stone-100 p-1 rounded-xl text-xs font-bold">
        <button
          type="button"
          onClick={() => setLabMode('single-note')}
          className={`py-2 rounded-lg ${
            labMode === 'single-note' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500'
          }`}
        >
          第一阶段：单音音高匹配
        </button>
        <button
          type="button"
          onClick={() => setLabMode('chord-exp')}
          className={`py-2 rounded-lg ${
            labMode === 'chord-exp' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500'
          }`}
        >
          第二阶段：和弦识别（实验）
        </button>
      </div>

      {labMode === 'single-note' ? (
        <div className="rounded-2xl bg-[#FAF7F2] border border-stone-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-stone-500">请用真实吉他弹响目标音符</div>
              <div className="text-xl font-black text-amber-800 mt-0.5">{target.label}</div>
            </div>
            <button
              type="button"
              onClick={() => void guitarEngine.playReferenceString(target.midi, 'acoustic')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-xs font-bold text-stone-700"
            >
              <Volume2 className="w-3.5 h-3.5 text-amber-700" />
              听示范音
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
            <div className="rounded-xl bg-white p-2.5 border border-stone-200/80">
              <div className="text-[10px] text-stone-500">实时识别音名</div>
              <div className="text-lg font-black text-stone-900">{liveNote}</div>
            </div>
            <div className="rounded-xl bg-white p-2.5 border border-stone-200/80">
              <div className="text-[10px] text-stone-500">音准偏差</div>
              <div
                className={`text-lg font-black ${
                  isTargetHit ? 'text-emerald-600' : 'text-stone-700'
                }`}
              >
                {listening ? `${liveCents >= 0 ? '+' : ''}${liveCents.toFixed(0)}¢` : '--'}
              </div>
            </div>
            <div className="rounded-xl bg-white p-2.5 border border-stone-200/80">
              <div className="text-[10px] text-stone-500">已命中计数</div>
              <div className="text-lg font-black text-emerald-700 inline-flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" />
                {matchedCount}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-[#FAF7F2] border border-stone-200 p-4 text-center space-y-2">
          <div className="text-xs text-stone-500">在安静环境下缓慢清晰地扫响一个基础开放和弦</div>
          <div className="text-3xl font-black text-stone-900">
            {chordMatch ? `${chordMatch.chordName} 和弦` : listening ? '聆听频谱中...' : '未开启拾音'}
          </div>
          {chordMatch && (
            <div className="text-xs text-stone-600 tabular-nums">
              匹配度 {Math.round(chordMatch.score * 100)}% · 检测到主要音级：{chordMatch.topPitchClasses.join(' · ')}
            </div>
          )}
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Honest Acoustic Disclaimer (Section 14 requirement) */}
      <div className="rounded-xl bg-stone-50 border border-stone-200/80 p-3 text-[11px] text-stone-600 leading-relaxed">
        <strong>说明：</strong>
        真实吉他麦克风识别依赖手机近场拾音与频谱分析。环境噪音、强烈泛音、人声谈话或多弦同时混响都会影响识别准确度（尤其是多音和弦识别），建议在较安静房间将手机靠近音孔 30~50cm 处使用；日常无琴或嘈杂环境下请优先使用内置“虚拟吉他”。
      </div>
    </div>
  );
};
