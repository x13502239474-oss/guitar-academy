import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2, CheckCircle2, AlertTriangle, RotateCcw } from 'lucide-react';
import { detectPitchYIN, PitchStabilizer } from '../audio/pitchDetector';
import { guitarEngine } from '../audio/guitarEngine';
import { useProgress } from '../context/ProgressContext';
import type { TuningId } from '../types';
import {
  frequencyToCentsOffset,
  frequencyToMidiFloat,
  getClosestStringForFrequency,
  midiToNoteName,
  TUNING_PRESETS,
} from '../utils/music';

type MicStatus = 'idle' | 'requesting' | 'listening' | 'denied' | 'unsupported' | 'error';

export const TunerView: React.FC = () => {
  const { progress, updateSettings, recordTunerSession } = useProgress();
  const [tuningId, setTuningId] = useState<TuningId>(progress.settings.defaultTuning);
  const [autoMode, setAutoMode] = useState(true);
  const [selectedStringNum, setSelectedStringNum] = useState<number>(6);
  const [micStatus, setMicStatus] = useState<MicStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [noiseGate, setNoiseGate] = useState<number>(0.014);

  // Live pitch readout
  const [detectedFreq, setDetectedFreq] = useState<number | null>(null);
  const [detectedNote, setDetectedNote] = useState<string>('--');
  const [cents, setCents] = useState<number>(0);
  const [activeStringNum, setActiveStringNum] = useState<number>(6);
  const [signalLevel, setSignalLevel] = useState<number>(0);
  const [tunedStrings, setTunedStrings] = useState<number[]>([]);

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const stabilizerRef = useRef(new PitchStabilizer());
  const inTuneHoldFramesRef = useRef<number>(0);
  const noiseGateRef = useRef(noiseGate);
  const autoModeRef = useRef(autoMode);
  const selectedStringRef = useRef(selectedStringNum);
  const tuningIdRef = useRef(tuningId);
  const sessionSavedRef = useRef(false);

  noiseGateRef.current = noiseGate;
  autoModeRef.current = autoMode;
  selectedStringRef.current = selectedStringNum;
  tuningIdRef.current = tuningId;

  const preset = TUNING_PRESETS[tuningId];
  const targetString =
    preset.strings.find((s) => s.stringNumber === (autoMode ? activeStringNum : selectedStringNum)) ??
    preset.strings[0];

  const stopListening = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    stabilizerRef.current.reset();
    setMicStatus('idle');
    setDetectedFreq(null);
    setSignalLevel(0);
  }, []);

  useEffect(() => {
    return () => stopListening();
  }, [stopListening]);

  // Save tuner session automatically when all 6 strings are tuned
  useEffect(() => {
    if (tunedStrings.length === 6 && !sessionSavedRef.current) {
      sessionSavedRef.current = true;
      recordTunerSession(tuningId, 6);
    }
  }, [tunedStrings.length, tuningId, recordTunerSession]);

  const startListening = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicStatus('unsupported');
      setErrorMessage('当前浏览器不支持麦克风音频采集，请使用 Safari、Chrome 或在 HTTPS 环境下打开。');
      return;
    }

    setMicStatus('requesting');
    setErrorMessage('');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      streamRef.current = stream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      audioCtxRef.current = ctx;

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 4096;
      analyser.smoothingTimeConstant = 0;
      source.connect(analyser);
      analyserRef.current = analyser;
      stabilizerRef.current.reset();

      setMicStatus('listening');

      const buffer = new Float32Array(analyser.fftSize);
      const tick = () => {
        if (!analyserRef.current || !audioCtxRef.current) return;
        analyserRef.current.getFloatTimeDomainData(buffer);

        const res = detectPitchYIN(buffer, audioCtxRef.current.sampleRate, {
          rmsThreshold: noiseGateRef.current,
          threshold: 0.14,
        });

        if (res && res.confidence > 0.72) {
          setSignalLevel(Math.min(1, res.rms * 7));
          const stableFreq = stabilizerRef.current.push(res.frequency);
          if (stableFreq) {
            setDetectedFreq(stableFreq);
            const midiFloat = frequencyToMidiFloat(stableFreq);
            setDetectedNote(midiToNoteName(Math.round(midiFloat)));

            const currPreset = TUNING_PRESETS[tuningIdRef.current];
            let tgt = currPreset.strings.find(
              (s) => s.stringNumber === selectedStringRef.current
            )!;

            if (autoModeRef.current) {
              const closest = getClosestStringForFrequency(stableFreq, tuningIdRef.current);
              tgt = closest.string;
              setActiveStringNum(tgt.stringNumber);
            }

            const cOffset = frequencyToCentsOffset(stableFreq, tgt.frequency);
            const clampedCents = Math.max(-50, Math.min(50, cOffset));
            setCents(clampedCents);

            if (Math.abs(cOffset) <= 5.5) {
              inTuneHoldFramesRef.current += 1;
              if (inTuneHoldFramesRef.current >= 14) {
                setTunedStrings((prev) =>
                  prev.includes(tgt.stringNumber) ? prev : [...prev, tgt.stringNumber]
                );
              }
            } else {
              inTuneHoldFramesRef.current = Math.max(0, inTuneHoldFramesRef.current - 2);
            }
          }
        } else {
          setSignalLevel((prev) => prev * 0.8);
          inTuneHoldFramesRef.current = 0;
        }

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setMicStatus('denied');
        setErrorMessage('麦克风权限已被拒绝。请在浏览器地址栏或系统设置中允许本页面访问麦克风后重试。');
      } else {
        setMicStatus('error');
        setErrorMessage('无法启动麦克风，请检查设备音频输入或是否被其他应用占用。');
      }
    }
  };

  const handleTuningChange = (nextId: TuningId) => {
    setTuningId(nextId);
    updateSettings({ defaultTuning: nextId });
    setTunedStrings([]);
    sessionSavedRef.current = false;
  };

  const isInTune = detectedFreq !== null && Math.abs(cents) <= 5;
  const isClose = detectedFreq !== null && Math.abs(cents) <= 15;
  const needleAngle = detectedFreq !== null ? (cents / 50) * 62 : 0;

  const statusText =
    micStatus !== 'listening'
      ? '点击下方按钮开启麦克风调音'
      : detectedFreq === null
        ? '请拨响一根空弦，保持声音稳定...'
        : isInTune
          ? '音准完美！无需再拧'
          : cents < -5
            ? '音偏低 ↓ 请顺时针缓慢拧紧弦钮'
            : '音偏高 ↑ 请先略微拧松，再由低往高调准';

  return (
    <div className="space-y-4">
      {/* Main Studio Tuner Card */}
      <div className="rounded-3xl bg-[#11141B] text-slate-100 border border-slate-800 shadow-lg overflow-hidden">
        {/* Top Controls */}
        <div className="px-4 py-3.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {(Object.keys(TUNING_PRESETS) as TuningId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => handleTuningChange(id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  tuningId === id
                    ? 'bg-amber-500 text-stone-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {id === 'standard' ? '标准 EADGBE' : id === 'drop-d' ? 'Drop D' : '降半音 Eb'}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-lg bg-slate-900 p-0.5 border border-slate-800 text-xs">
            <button
              type="button"
              onClick={() => setAutoMode(true)}
              className={`px-2.5 py-1 rounded-md font-medium ${
                autoMode ? 'bg-sky-500 text-slate-950' : 'text-slate-400'
              }`}
            >
              自动识别
            </button>
            <button
              type="button"
              onClick={() => setAutoMode(false)}
              className={`px-2.5 py-1 rounded-md font-medium ${
                !autoMode ? 'bg-sky-500 text-slate-950' : 'text-slate-400'
              }`}
            >
              手动选弦
            </button>
          </div>
        </div>

        {/* Analog-Digital Gauge Display */}
        <div className="px-4 pt-5 pb-4 flex flex-col items-center">
          <div className="relative w-full max-w-[300px]">
            <svg viewBox="0 0 280 155" className="w-full h-auto overflow-visible">
              {/* Outer Arc Track */}
              <path
                d="M 30 140 A 110 110 0 0 1 250 140"
                fill="none"
                stroke="#232936"
                strokeWidth="12"
                strokeLinecap="round"
              />
              {/* Green Center In-Tune Band */}
              <path
                d="M 126 31 A 110 110 0 0 1 154 31"
                fill="none"
                stroke="#10B981"
                strokeWidth="12"
                strokeLinecap="round"
              />

              {/* Tick marks */}
              {[-50, -25, 0, 25, 50].map((val) => {
                const rad = (((val / 50) * 62 - 90) * Math.PI) / 180;
                const x1 = 140 + Math.cos(rad) * 94;
                const y1 = 140 + Math.sin(rad) * 94;
                const x2 = 140 + Math.cos(rad) * 104;
                const y2 = 140 + Math.sin(rad) * 104;
                return (
                  <line
                    key={val}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={val === 0 ? '#10B981' : '#64748B'}
                    strokeWidth={val === 0 ? 3 : 1.8}
                  />
                );
              })}

              {/* Labels */}
              <text x="26" y="154" fill="#94A3B8" fontSize="11" fontWeight="600">
                偏低 ♭
              </text>
              <text x="140" y="18" textAnchor="middle" fill="#10B981" fontSize="11" fontWeight="700">
                0¢ 标准
              </text>
              <text x="254" y="154" textAnchor="end" fill="#94A3B8" fontSize="11" fontWeight="600">
                ♯ 偏高
              </text>

              {/* Animated Needle */}
              <g
                transform={`rotate(${needleAngle} 140 140)`}
                style={{ transition: 'transform 110ms ease-out' }}
              >
                <line
                  x1="140"
                  y1="140"
                  x2="140"
                  y2="38"
                  stroke={
                    detectedFreq === null
                      ? '#475569'
                      : isInTune
                        ? '#10B981'
                        : isClose
                          ? '#F59E0B'
                          : '#F43F5E'
                  }
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <circle cx="140" cy="140" r="8" fill="#E2E8F0" />
              </g>
            </svg>

            {/* Center Note & Frequencies */}
            <div className="text-center -mt-3">
              <div className="flex items-baseline justify-center gap-2">
                <span
                  className={`text-5xl font-black tracking-tight tabular-nums ${
                    detectedFreq === null
                      ? 'text-slate-500'
                      : isInTune
                        ? 'text-emerald-400'
                        : isClose
                          ? 'text-amber-400'
                          : 'text-rose-400'
                  }`}
                >
                  {detectedFreq !== null ? detectedNote : targetString.noteName}
                </span>
                <span className="text-sm font-semibold text-slate-400 tabular-nums">
                  {detectedFreq !== null
                    ? `${cents >= 0 ? '+' : ''}${cents.toFixed(1)} ¢`
                    : `${targetString.stringNumber}弦`}
                </span>
              </div>

              <div className="mt-2 flex items-center justify-center gap-4 text-xs text-slate-400 tabular-nums">
                <span>
                  实际频率:{' '}
                  <strong className="text-slate-200">
                    {detectedFreq !== null ? `${detectedFreq.toFixed(2)} Hz` : '-- Hz'}
                  </strong>
                </span>
                <span>
                  目标 ({targetString.stringNumber}弦 {targetString.noteName}):{' '}
                  <strong className="text-amber-300">{targetString.frequency.toFixed(2)} Hz</strong>
                </span>
              </div>

              <div
                className={`mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                  isInTune
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : detectedFreq !== null
                      ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                      : 'bg-slate-800 text-slate-300'
                }`}
              >
                {isInTune && <CheckCircle2 className="w-3.5 h-3.5" />}
                {statusText}
              </div>
            </div>
          </div>

          {/* Signal Strength Meter */}
          <div className="w-full max-w-xs mt-4 flex items-center gap-2 text-[11px] text-slate-400">
            <span>输入电平</span>
            <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-sky-400 transition-all duration-75"
                style={{ width: `${Math.round(signalLevel * 100)}%` }}
              />
            </div>
          </div>

          {/* Primary Mic Toggle Button */}
          <div className="mt-5 flex items-center gap-3">
            {micStatus === 'listening' ? (
              <button
                type="button"
                onClick={stopListening}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-bold shadow-md active:scale-95 transition-all"
              >
                <MicOff className="w-4 h-4" />
                停止调音
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void startListening()}
                disabled={micStatus === 'requesting'}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold shadow-md active:scale-95 transition-all disabled:opacity-60"
              >
                <Mic className="w-4 h-4" />
                {micStatus === 'requesting' ? '正在请求麦克风权限...' : '开启麦克风实时调音'}
              </button>
            )}
            {tunedStrings.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setTunedStrings([]);
                  sessionSavedRef.current = false;
                }}
                className="p-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300"
                aria-label="重置调音进度"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Mic Permission / Error Alert */}
          {(micStatus === 'denied' || micStatus === 'unsupported' || micStatus === 'error') && (
            <div className="mt-4 w-full rounded-xl bg-rose-500/15 border border-rose-500/35 p-3 text-xs text-rose-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <div>
                <p className="font-semibold mb-0.5">无法启用麦克风调音</p>
                <p className="text-rose-200/90 leading-relaxed">{errorMessage}</p>
                <p className="mt-1 text-slate-300">
                  备用方案：点击下方任意琴弦的喇叭图标，可直接听音高参考进行听觉对音。
                </p>
              </div>
            </div>
          )}
        </div>

        {/* 6 Strings Progress & Reference Tone Selector */}
        <div className="px-4 py-4 bg-[#161A23] border-t border-slate-800">
          <div className="flex items-center justify-between mb-2.5 text-xs">
            <span className="text-slate-300 font-medium">
              逐弦调音进度（点击可手动锁定或播放标准音）
            </span>
            <span className="font-bold text-emerald-400 tabular-nums">
              已调准 {tunedStrings.length} / 6 弦
            </span>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {preset.strings.map((str) => {
              const isSelected = targetString.stringNumber === str.stringNumber;
              const isDone = tunedStrings.includes(str.stringNumber);
              return (
                <div
                  key={str.stringNumber}
                  className={`rounded-xl p-2.5 border transition-all flex flex-col items-center gap-1 ${
                    isDone
                      ? 'bg-emerald-500/15 border-emerald-500/50'
                      : isSelected
                        ? 'bg-sky-500/15 border-sky-400'
                        : 'bg-slate-900/90 border-slate-800'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedStringNum(str.stringNumber);
                      setAutoMode(false);
                      void guitarEngine.playReferenceString(str.midi, progress.settings.guitarMode);
                    }}
                    className="w-full flex flex-col items-center gap-0.5"
                  >
                    <span className="text-[10px] text-slate-400">{str.stringNumber}弦</span>
                    <span className="text-base font-bold text-white">{str.noteName}</span>
                    <span className="text-[10px] text-slate-400 tabular-nums">
                      {str.frequency.toFixed(1)}Hz
                    </span>
                  </button>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    {isDone ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          void guitarEngine.playReferenceString(str.midi, progress.settings.guitarMode)
                        }
                        className="text-amber-400 hover:text-amber-300"
                        aria-label={`播放${str.stringNumber}弦参考音`}
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Environment Noise Gate */}
          <div className="mt-3.5 pt-3 border-t border-slate-800/80 flex items-center justify-between gap-3 text-xs text-slate-400">
            <span>环境降噪门限（环境嘈杂时向右调高）</span>
            <input
              type="range"
              min={0.006}
              max={0.05}
              step={0.002}
              value={noiseGate}
              onChange={(e) => setNoiseGate(parseFloat(e.target.value))}
              className="w-28 accent-emerald-500"
              aria-label="环境降噪门限"
            />
          </div>
        </div>
      </div>

      {/* Beginner Tuning Tips Card */}
      <div className="rounded-2xl bg-white border border-stone-200 p-4 text-xs text-stone-600 space-y-1.5">
        <p className="font-semibold text-stone-900 text-sm">零基础调音安全守则</p>
        <p>1. 每次只拨响一根空弦，用另一只手捂住其余五根弦防止串音干扰。</p>
        <p>2. 转动弦钮前先确认你拧的是当前拨响那根弦对应的旋钮，避免拧断 1 弦！</p>
        <p>3. 若当前音偏高，请先拧松到略低于目标音，再缓慢“由低向高”拧准，保持音准更持久。</p>
      </div>
    </div>
  );
};
