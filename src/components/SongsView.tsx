import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Play,
  Square,
  Repeat,
  CheckCircle2,
  Music2,
  Gauge,
  Volume2,
} from 'lucide-react';
import { SONGS } from '../data/songs';
import { CHORD_MAP } from '../data/chords';
import { ChordDiagram } from './ChordDiagram';
import { guitarEngine } from '../audio/guitarEngine';
import { useProgress } from '../context/ProgressContext';
import type { SongDef } from '../types';
import { chordFretsToMidis } from '../utils/music';

interface SongsViewProps {
  initialSongId?: string | null;
  onClearInitialSong?: () => void;
}

const STAGE_TABS: { stage: 0 | 1 | 2 | 3 | 4; label: string }[] = [
  { stage: 0, label: '全部曲目' },
  { stage: 1, label: '一阶·单音' },
  { stage: 2, label: '二阶·开放和弦' },
  { stage: 3, label: '三阶·扫弦分解' },
  { stage: 4, label: '四阶·横按进阶' },
];

export const SongsView: React.FC<SongsViewProps> = ({ initialSongId, onClearInitialSong }) => {
  const { progress, updateSongProgress, setRecentActivity } = useProgress();
  const mode = progress.settings.guitarMode;

  const [stageFilter, setStageFilter] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [selectedSong, setSelectedSong] = useState<SongDef | null>(() =>
    initialSongId ? SONGS.find((s) => s.id === initialSongId) ?? null : null
  );

  // Song player states
  const [selectedSectionId, setSelectedSectionId] = useState<string>('all');
  const [speedPercent, setSpeedPercent] = useState<number>(100);
  const [loopEnabled, setLoopEnabled] = useState<boolean>(true);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [activeLineIndex, setActiveLineIndex] = useState<number>(-1);
  const [activeChordBadge, setActiveChordBadge] = useState<string>('');
  const playbackTimerRef = useRef<number | null>(null);
  const playingFlagRef = useRef<boolean>(false);

  useEffect(() => {
    if (initialSongId) {
      const found = SONGS.find((s) => s.id === initialSongId);
      if (found) {
        setSelectedSong(found);
        setSelectedSectionId('all');
        setSpeedPercent(100);
      }
      onClearInitialSong?.();
    }
  }, [initialSongId, onClearInitialSong]);

  const stopPlayback = () => {
    playingFlagRef.current = false;
    setIsPlaying(false);
    setActiveLineIndex(-1);
    setActiveChordBadge('');
    if (playbackTimerRef.current !== null) {
      window.clearTimeout(playbackTimerRef.current);
      playbackTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopPlayback();
  }, []);

  const filteredSongs = useMemo(
    () => (stageFilter === 0 ? SONGS : SONGS.filter((s) => s.stage === stageFilter)),
    [stageFilter]
  );

  const openSong = (song: SongDef) => {
    stopPlayback();
    setSelectedSong(song);
    setSelectedSectionId('all');
    setSpeedPercent(100);
    setRecentActivity({
      type: 'song',
      id: song.id,
      title: song.title,
      subtitle: song.stageLabel,
      timestamp: new Date().toISOString(),
    });
  };

  const activeLines = useMemo(() => {
    if (!selectedSong) return [];
    const sections =
      selectedSectionId === 'all'
        ? selectedSong.sections
        : selectedSong.sections.filter((sec) => sec.id === selectedSectionId);
    return sections.flatMap((sec) =>
      sec.lines.map((line) => ({ sectionId: sec.id, sectionName: sec.name, line }))
    );
  }, [selectedSong, selectedSectionId]);

  const startDemoPlayback = async () => {
    if (!selectedSong || activeLines.length === 0) return;
    await guitarEngine.ensureReady();
    stopPlayback();

    playingFlagRef.current = true;
    setIsPlaying(true);

    const effectiveBpm = Math.max(36, Math.round((selectedSong.bpm * speedPercent) / 100));
    const msPerBeat = 60000 / effectiveBpm;

    // Flatten playable events across active lines
    interface SongEvent {
      lineIdx: number;
      sectionId: string;
      chordId?: string;
      midi?: number;
      durationMs: number;
    }

    const events: SongEvent[] = [];
    activeLines.forEach((item, lineIdx) => {
      if (selectedSong.isSingleNote && item.line.melody && item.line.melody.length > 0) {
        item.line.melody.forEach((note) => {
          events.push({
            lineIdx,
            sectionId: item.sectionId,
            midi: note.midi,
            chordId: `${note.stringNum}弦${note.fret}品`,
            durationMs: note.beats * msPerBeat,
          });
        });
      } else {
        const chords = item.line.chords;
        chords.forEach((c, cIdx) => {
          const nextBeat =
            cIdx < chords.length - 1
              ? chords[cIdx + 1].beatOffset
              : c.beatOffset + (selectedSong.timeSignature === '3/4' ? 3 : 4);
          const beats = Math.max(1, nextBeat - c.beatOffset);
          events.push({
            lineIdx,
            sectionId: item.sectionId,
            chordId: c.chordId,
            durationMs: beats * msPerBeat,
          });
        });
      }
    });

    let idx = 0;
    const step = () => {
      if (!playingFlagRef.current) return;
      if (idx >= events.length) {
        updateSongProgress(
          selectedSong.id,
          selectedSectionId === 'all' ? selectedSong.sections[0]?.id : selectedSectionId,
          selectedSectionId === 'all' ? 100 : 60
        );
        if (loopEnabled) {
          idx = 0;
        } else {
          stopPlayback();
          return;
        }
      }

      const ev = events[idx];
      setActiveLineIndex(ev.lineIdx);
      setActiveChordBadge(ev.chordId ?? '');

      if (ev.midi !== undefined) {
        void guitarEngine.playNote(ev.midi, { mode, velocity: 0.85, duration: 1.4 });
      } else if (ev.chordId && CHORD_MAP[ev.chordId]) {
        const midis = chordFretsToMidis(
          CHORD_MAP[ev.chordId].frets,
          progress.settings.defaultTuning
        ).map((x) => x.midi);
        void guitarEngine.strumNotes(midis, { mode, direction: 'down', spreadMs: 26, velocity: 0.8 });
        // Add subtle second beat up-strum for longer chord spans
        if (ev.durationMs >= msPerBeat * 2.5) {
          window.setTimeout(() => {
            if (!playingFlagRef.current) return;
            void guitarEngine.strumNotes(midis.slice(-4), {
              mode,
              direction: 'up',
              spreadMs: 18,
              velocity: 0.56,
            });
          }, msPerBeat * 1.5);
        }
      }

      idx++;
      playbackTimerRef.current = window.setTimeout(step, ev.durationMs);
    };

    step();
  };

  // ========== Song List View ==========
  if (!selectedSong) {
    return (
      <div className="space-y-4">
        <div>
          <h2 className="text-xl font-black text-stone-900">歌曲实战中心</h2>
          <p className="text-xs text-stone-500 mt-0.5">
            四阶段渐进曲库（全部为公有领域经典与原创分级练习曲），支持变速、分段与循环跟练。
          </p>
        </div>

        {/* Stage Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {STAGE_TABS.map((t) => (
            <button
              key={t.stage}
              type="button"
              onClick={() => setStageFilter(t.stage)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-colors ${
                stageFilter === t.stage
                  ? 'bg-stone-900 text-white'
                  : 'bg-white text-stone-600 border border-stone-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {filteredSongs.map((song) => {
            const p = progress.songProgress[song.id]?.percent ?? 0;
            return (
              <button
                key={song.id}
                type="button"
                onClick={() => openSong(song)}
                className="w-full rounded-2xl bg-white border border-stone-200 p-4 text-left hover:border-amber-400 transition-all shadow-2xs space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-block text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200/80">
                      {song.stageLabel}
                    </span>
                    <h3 className="text-base font-black text-stone-900 mt-1.5">{song.title}</h3>
                    <p className="text-xs text-stone-500 mt-0.5">{song.subtitle}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-bold text-stone-700">{song.bpm} BPM</div>
                    <div className="text-[11px] text-stone-400">{song.timeSignature} · {song.keyName}</div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-100">
                  <div className="flex flex-wrap items-center gap-1">
                    {song.requiredChords.map((cid) => (
                      <span
                        key={cid}
                        className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-800 text-[11px] font-bold"
                      >
                        {CHORD_MAP[cid]?.name ?? cid}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
                    {p >= 100 ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        已掌握
                      </span>
                    ) : p > 0 ? (
                      <span className="text-amber-700">进度 {p}%</span>
                    ) : (
                      <span className="text-stone-400">开始学习 →</span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ========== Song Detail & Interactive Player View ==========
  const songPct = progress.songProgress[selectedSong.id]?.percent ?? 0;
  const effectiveBpm = Math.max(36, Math.round((selectedSong.bpm * speedPercent) / 100));

  return (
    <div className="space-y-4">
      {/* Back Header */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            stopPlayback();
            setSelectedSong(null);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-xs font-bold text-stone-700"
        >
          <ArrowLeft className="w-4 h-4" />
          返回曲库
        </button>
        <button
          type="button"
          onClick={() => updateSongProgress(selectedSong.id, undefined, songPct >= 100 ? 50 : 100)}
          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold ${
            songPct >= 100
              ? 'bg-emerald-600 text-white'
              : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          {songPct >= 100 ? '已完成练习' : '标记已掌握'}
        </button>
      </div>

      {/* Song Hero Card */}
      <div className="rounded-3xl bg-white border border-stone-200 p-4 sm:p-5 shadow-xs space-y-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
              {selectedSong.stageLabel}
            </span>
            <span className="text-[11px] text-stone-400">{selectedSong.originNote}</span>
          </div>
          <h2 className="text-xl font-black text-stone-900 mt-2">{selectedSong.title}</h2>
          <p className="text-xs text-stone-500 mt-0.5">{selectedSong.subtitle}</p>
        </div>

        {/* Rhythm & Strumming Summary */}
        <div className="rounded-2xl bg-[#FAF7F2] border border-stone-200/80 p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-stone-800 flex items-center gap-1.5">
              <Music2 className="w-4 h-4 text-amber-700" />
              节奏型：{selectedSong.rhythmName}
            </span>
            <span className="text-stone-500 font-semibold">
              {selectedSong.timeSignature} · {selectedSong.keyName}
            </span>
          </div>
          <div className="font-mono text-sm font-black text-amber-900 tracking-wider">
            {selectedSong.strumArrows}
          </div>
          <p className="text-xs text-stone-600 leading-relaxed">{selectedSong.tips}</p>
        </div>

        {/* Interactive Player Controls: Play, Speed, Section, Loop */}
        <div className="rounded-2xl bg-stone-900 text-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => (isPlaying ? stopPlayback() : void startDemoPlayback())}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black transition-all ${
                isPlaying ? 'bg-rose-500 text-white' : 'bg-amber-500 text-stone-950'
              }`}
            >
              {isPlaying ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isPlaying ? '停止示范' : '播放演奏示范'}
            </button>

            <div className="flex items-center gap-2">
              {activeChordBadge && (
                <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 text-xs font-black border border-amber-500/40">
                  正在弹：{activeChordBadge}
                </span>
              )}
              <button
                type="button"
                onClick={() => setLoopEnabled((v) => !v)}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold ${
                  loopEnabled ? 'bg-sky-500 text-slate-950' : 'bg-stone-800 text-stone-300'
                }`}
              >
                <Repeat className="w-3.5 h-3.5" />
                {loopEnabled ? '循环开' : '单次'}
              </button>
            </div>
          </div>

          {/* Speed Slider */}
          <div className="flex items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1 text-stone-300 shrink-0 tabular-nums">
              <Gauge className="w-3.5 h-3.5 text-amber-400" />
              速度 {speedPercent}% ({effectiveBpm} BPM)
            </span>
            <input
              type="range"
              min={50}
              max={120}
              step={5}
              value={speedPercent}
              onChange={(e) => {
                setSpeedPercent(Number(e.target.value));
                if (isPlaying) stopPlayback();
              }}
              className="flex-1 accent-amber-500 cursor-pointer"
              aria-label="播放速度调节"
            />
          </div>

          {/* Section Selector (分段练习) */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[11px] text-stone-400 shrink-0">分段练习:</span>
            <button
              type="button"
              onClick={() => {
                stopPlayback();
                setSelectedSectionId('all');
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold shrink-0 whitespace-nowrap ${
                selectedSectionId === 'all' ? 'bg-white text-stone-900' : 'bg-stone-800 text-stone-300'
              }`}
            >
              全曲连贯
            </button>
            {selectedSong.sections.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => {
                  stopPlayback();
                  setSelectedSectionId(sec.id);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold shrink-0 whitespace-nowrap ${
                  selectedSectionId === sec.id
                    ? 'bg-white text-stone-900'
                    : 'bg-stone-800 text-stone-300'
                }`}
              >
                {sec.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Required Chords Diagrams Strip */}
      <div className="rounded-3xl bg-white border border-stone-200 p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-bold text-stone-900">本曲所需和弦图（点击试听）</h4>
          <span className="text-[11px] text-stone-500">共 {selectedSong.requiredChords.length} 个</span>
        </div>
        <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
          {selectedSong.requiredChords.map((cid) => {
            const chord = CHORD_MAP[cid];
            if (!chord) return null;
            return (
              <button
                key={cid}
                type="button"
                onClick={() => {
                  const midis = chordFretsToMidis(
                    chord.frets,
                    progress.settings.defaultTuning
                  ).map((x) => x.midi);
                  void guitarEngine.strumNotes(midis, { mode, direction: 'down' });
                }}
                className="rounded-2xl bg-[#FAF7F2] border border-stone-200 p-2 shrink-0 hover:border-amber-400 active:scale-95 transition-all flex flex-col items-center"
              >
                <ChordDiagram chord={chord} size="sm" />
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 mt-0.5">
                  <Volume2 className="w-3 h-3" /> 试听
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Synced Lyrics & Chords / Melody Chart */}
      <div className="rounded-3xl bg-white border border-stone-200 p-4 sm:p-5 space-y-3">
        <h4 className="text-sm font-bold text-stone-900">
          {selectedSong.isSingleNote ? '单音指板谱与旋律对照' : '歌词与和弦对照谱'}
        </h4>
        <div className="space-y-3">
          {activeLines.map((item, idx) => {
            const lit = activeLineIndex === idx;
            return (
              <div
                key={`${item.sectionId}-${idx}`}
                className={`rounded-2xl p-3.5 border transition-all ${
                  lit
                    ? 'bg-amber-50 border-amber-400 ring-2 ring-amber-400/25'
                    : 'bg-[#FAF7F2] border-stone-200/80'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-bold text-stone-500">{item.sectionName}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {item.line.chords.map((c, ci) => (
                      <span
                        key={ci}
                        className="px-2 py-0.5 rounded-md bg-amber-700 text-white text-[11px] font-black"
                      >
                        {CHORD_MAP[c.chordId]?.name ?? c.chordId}
                      </span>
                    ))}
                  </div>
                </div>
                <p className="text-sm sm:text-base font-semibold text-stone-900 leading-relaxed tracking-wide">
                  {item.line.lyric}
                </p>

                {item.line.melody && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {item.line.melody.map((n, ni) => (
                      <button
                        key={ni}
                        type="button"
                        onClick={() => void guitarEngine.playNote(n.midi, { mode, velocity: 0.85 })}
                        className="px-2 py-1 rounded-lg bg-white border border-stone-200 text-[11px] font-mono text-stone-800 hover:border-amber-400"
                      >
                        <span className="font-bold text-amber-800">{n.stringNum}弦{n.fret}品</span>
                        {n.lyricChar ? ` (${n.lyricChar})` : ''}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
