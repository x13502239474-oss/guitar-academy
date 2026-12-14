import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Circle,
  Volume2,
  Sparkles,
  Music,
  Target,
  Sliders,
} from 'lucide-react';
import { BASIC_LESSONS } from '../data/basics';
import { TECHNIQUE_LESSONS } from '../data/techniques';
import { THEORY_TOPICS } from '../data/theory';
import { CHORD_MAP } from '../data/chords';
import { InteractiveAnatomy } from './InteractiveAnatomy';
import { FretboardNoteExplorer } from './FretboardNoteExplorer';
import { PracticeCenterView } from './PracticeCenterView';
import { guitarEngine } from '../audio/guitarEngine';
import { useProgress } from '../context/ProgressContext';
import type { BasicLesson, TechniqueCategory, TechniqueLesson, TheoryTopic } from '../types';
import { chordFretsToMidis, TUNING_PRESETS } from '../utils/music';

export type LearnSubTab = 'basics' | 'techniques' | 'theory' | 'practice';

interface LearnViewProps {
  initialSubTab?: LearnSubTab;
  initialLessonId?: string | null;
  onClearInitialLesson?: () => void;
}

export const LearnView: React.FC<LearnViewProps> = ({
  initialSubTab = 'basics',
  initialLessonId,
  onClearInitialLesson,
}) => {
  const {
    progress,
    toggleLessonComplete,
    toggleTechniqueComplete,
    toggleTheoryComplete,
    setRecentActivity,
  } = useProgress();
  const mode = progress.settings.guitarMode;

  const [subTab, setSubTab] = useState<LearnSubTab>(initialSubTab);
  const [activeBasic, setActiveBasic] = useState<BasicLesson | null>(() =>
    initialLessonId ? BASIC_LESSONS.find((l) => l.id === initialLessonId) ?? null : null
  );
  const [techFilter, setTechFilter] = useState<'all' | TechniqueCategory>('all');
  const [activeTech, setActiveTech] = useState<TechniqueLesson | null>(null);
  const [playingTechStep, setPlayingTechStep] = useState<number>(-1);
  const [activeTheoryGroup, setActiveTheoryGroup] = useState<'all' | TheoryTopic['group']>('all');

  React.useEffect(() => {
    if (initialLessonId) {
      const found = BASIC_LESSONS.find((l) => l.id === initialLessonId);
      if (found) {
        setSubTab('basics');
        setActiveBasic(found);
      }
      onClearInitialLesson?.();
    }
  }, [initialLessonId, onClearInitialLesson]);

  const openBasicLesson = (lesson: BasicLesson) => {
    setActiveBasic(lesson);
    setRecentActivity({
      type: 'lesson',
      id: lesson.id,
      title: `第${lesson.chapterNumber}章：${lesson.title}`,
      subtitle: lesson.subtitle,
      timestamp: new Date().toISOString(),
    });
  };

  const playLessonDemo = (lesson: BasicLesson) => {
    if (!lesson.demoAction) return;
    if (lesson.demoAction.chordId && CHORD_MAP[lesson.demoAction.chordId]) {
      const midis = chordFretsToMidis(
        CHORD_MAP[lesson.demoAction.chordId].frets,
        'standard'
      ).map((x) => x.midi);
      void guitarEngine.strumNotes(midis, { mode, direction: 'down', spreadMs: 120 });
    } else if (lesson.demoAction.notes) {
      lesson.demoAction.notes.forEach((m, i) => {
        window.setTimeout(() => {
          void guitarEngine.playNote(m, { mode, velocity: 0.85 });
        }, i * 380);
      });
    }
  };

  const playTechniqueDemo = (tech: TechniqueLesson) => {
    const seqSteps = (notes: { midi: number; delay: number; opts?: Parameters<typeof guitarEngine.playNote>[1] }[]) => {
      notes.forEach((n, idx) => {
        window.setTimeout(() => {
          setPlayingTechStep(idx);
          void guitarEngine.playNote(n.midi, { mode, velocity: 0.84, ...n.opts });
        }, n.delay);
      });
      window.setTimeout(() => setPlayingTechStep(-1), (notes[notes.length - 1]?.delay ?? 0) + 500);
    };

    switch (tech.demoType) {
      case 'single-pick':
        seqSteps([
          { midi: 40, delay: 0 }, { midi: 55, delay: 320 }, { midi: 59, delay: 640 }, { midi: 64, delay: 960 },
          { midi: 45, delay: 1280 }, { midi: 55, delay: 1600 }, { midi: 59, delay: 1920 }, { midi: 64, delay: 2240 },
        ]);
        break;
      case 'thumb-pick':
        seqSteps([
          { midi: 40, delay: 0 }, { midi: 45, delay: 420 }, { midi: 50, delay: 840 }, { midi: 45, delay: 1260 },
        ]);
        break;
      case 'alt-pick':
        seqSteps([
          { midi: 65, delay: 0 }, { midi: 66, delay: 240 }, { midi: 67, delay: 480 }, { midi: 68, delay: 720 },
          { midi: 68, delay: 960 }, { midi: 67, delay: 1200 }, { midi: 66, delay: 1440 }, { midi: 65, delay: 1680 },
        ]);
        break;
      case 'strum-down': {
        const gMidis = chordFretsToMidis(CHORD_MAP.G.frets, 'standard').map((x) => x.midi);
        [0, 1, 2, 3, 4, 5, 6, 7].forEach((i) => {
          window.setTimeout(() => {
            setPlayingTechStep(i);
            void guitarEngine.strumNotes(gMidis, {
              mode,
              direction: i % 2 === 0 ? 'down' : 'up',
              spreadMs: 18,
              velocity: i % 4 === 0 ? 0.88 : 0.62,
            });
          }, i * 320);
        });
        window.setTimeout(() => setPlayingTechStep(-1), 2700);
        break;
      }
      case 'strum-pattern': {
        const cMidis = chordFretsToMidis(CHORD_MAP.C.frets, 'standard').map((x) => x.midi);
        const dirs: (string | null)[] = ['down', null, 'down', 'up', null, 'up', 'down', 'up'];
        dirs.forEach((d, i) => {
          window.setTimeout(() => {
            setPlayingTechStep(i);
            if (d === 'down' || d === 'up') {
              void guitarEngine.strumNotes(cMidis, { mode, direction: d, spreadMs: 18, velocity: 0.78 });
            }
          }, i * 310);
        });
        window.setTimeout(() => setPlayingTechStep(-1), 2700);
        break;
      }
      case 'arpeggio-53231323':
        // C chord: 5(C3=48), 3(G3=55), 2(C4=60), 3(55), 1(E4=64), 3(55), 2(60), 3(55)
        seqSteps([
          { midi: 48, delay: 0 }, { midi: 55, delay: 300 }, { midi: 60, delay: 600 }, { midi: 55, delay: 900 },
          { midi: 64, delay: 1200 }, { midi: 55, delay: 1500 }, { midi: 60, delay: 1800 }, { midi: 55, delay: 2100 },
        ]);
        break;
      case 'arpeggio-6321':
        // G chord: 6(G2=43), 3(G3=55), 2(B3=59), 1(G4=67), 2(59), 3(55)
        seqSteps([
          { midi: 43, delay: 0 }, { midi: 55, delay: 320 }, { midi: 59, delay: 640 },
          { midi: 67, delay: 960 }, { midi: 59, delay: 1280 }, { midi: 55, delay: 1600 },
        ]);
        break;
      case 'barre': {
        const fMidis = chordFretsToMidis(CHORD_MAP['F-barre'].frets, 'standard').map((x) => x.midi);
        fMidis.forEach((m, i) => {
          window.setTimeout(() => {
            setPlayingTechStep(i);
            void guitarEngine.playNote(m, { mode, velocity: 0.82 });
          }, i * 240);
        });
        window.setTimeout(() => setPlayingTechStep(-1), 1900);
        break;
      }
      case 'hammer-on':
      case 'pull-off':
        seqSteps([
          { midi: 55, delay: 0, opts: { velocity: 0.88 } },
          { midi: 57, delay: 240, opts: { velocity: 0.72 } },
          { midi: 67, delay: 780, opts: { velocity: 0.88 } },
          { midi: 65, delay: 1020, opts: { velocity: 0.72 } },
        ]);
        break;
      case 'slide':
      case 'bend':
        seqSteps([
          { midi: 57, delay: 0, opts: { slideToMidi: 59, duration: 1.3 } },
          { midi: 62, delay: 1100, opts: { bendSemitones: 2, duration: 1.5 } },
        ]);
        break;
      case 'palm-mute':
      case 'harmonic':
        seqSteps([
          { midi: 40, delay: 0, opts: { palmMute: true } },
          { midi: 40, delay: 260, opts: { palmMute: true } },
          { midi: 40, delay: 520, opts: { palmMute: true } },
          { midi: 40, delay: 780, opts: { palmMute: false } },
          { midi: 64, delay: 1300, opts: { harmonic: true, duration: 2.2 } },
          { midi: 59, delay: 1850, opts: { harmonic: true, duration: 2.2 } },
        ]);
        break;
    }
  };

  const playTheoryDemo = (topic: TheoryTopic) => {
    if (topic.example.midiNotes) {
      topic.example.midiNotes.forEach((m, i) => {
        window.setTimeout(() => {
          void guitarEngine.playNote(m, { mode, velocity: 0.85, duration: 1.3 });
        }, i * 320);
      });
    } else if (topic.example.chordIds) {
      topic.example.chordIds.forEach((cid, i) => {
        const ch = CHORD_MAP[cid];
        if (!ch) return;
        window.setTimeout(() => {
          const midis = chordFretsToMidis(ch.frets, 'standard').map((x) => x.midi);
          void guitarEngine.strumNotes(midis, { mode, direction: 'down', spreadMs: 24 });
        }, i * 950);
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* Top 4-Section Switcher (hidden while inside a deep detail reader for cleaner back path) */}
      {!activeBasic && !activeTech && (
        <div className="grid grid-cols-4 gap-1 bg-stone-200/75 p-1 rounded-2xl">
          {(
            [
              { id: 'basics', label: '基础知识', icon: BookOpen },
              { id: 'techniques', label: '吉他技巧', icon: Sliders },
              { id: 'theory', label: '吉他乐理', icon: Music },
              { id: 'practice', label: '互动练习', icon: Target },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`py-2 px-1 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1 transition-all ${
                subTab === id
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0 hidden sm:block" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      )}

      {/* ==================== 1. 基础知识课程 ==================== */}
      {subTab === 'basics' && !activeBasic && (
        <div className="space-y-3">
          <div className="rounded-2xl bg-[#FAF7F2] border border-stone-200 p-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-black text-stone-900">零基础入门必修五章</h3>
              <p className="text-xs text-stone-500 mt-0.5">
                按顺序学完 5 章，彻底掌握吉他结构、六弦音高、科学姿势与保养。
              </p>
            </div>
            <span className="text-sm font-black text-amber-800 tabular-nums shrink-0">
              {progress.completedLessons.length}/{BASIC_LESSONS.length}
            </span>
          </div>

          <div className="space-y-2.5">
            {BASIC_LESSONS.map((lesson) => {
              const done = progress.completedLessons.includes(lesson.id);
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => openBasicLesson(lesson)}
                  className="w-full rounded-2xl bg-white border border-stone-200 p-4 text-left hover:border-amber-400 transition-all flex items-start gap-3.5 shadow-2xs"
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm shrink-0 ${
                      done ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-50 text-amber-800'
                    }`}
                  >
                    {done ? <CheckCircle2 className="w-5 h-5" /> : `0${lesson.chapterNumber}`}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-stone-900">
                        第 {lesson.chapterNumber} 章 · {lesson.title}
                      </h4>
                      <span className="text-[11px] text-stone-400 shrink-0">
                        约 {lesson.durationMinutes} 分钟
                      </span>
                    </div>
                    <p className="text-xs text-stone-500 mt-1 line-clamp-2">{lesson.summary}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Basic Lesson Detail Reader */}
      {subTab === 'basics' && activeBasic && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setActiveBasic(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-xs font-bold text-stone-700"
            >
              <ArrowLeft className="w-4 h-4" />
              返回基础课程
            </button>
            <span className="text-xs font-bold text-amber-800">
              第 {activeBasic.chapterNumber} 章 / 共 5 章
            </span>
          </div>

          <div className="rounded-3xl bg-white border border-stone-200 p-5 space-y-5 shadow-xs">
            <div className="border-b border-stone-100 pb-4">
              <h2 className="text-xl font-black text-stone-900">
                第 {activeBasic.chapterNumber} 章：{activeBasic.title}
              </h2>
              <p className="text-xs text-stone-500 mt-1">{activeBasic.subtitle}</p>
            </div>

            {/* Chapter 2: Interactive Guitar Anatomy */}
            {activeBasic.hasAnatomyInteractive && <InteractiveAnatomy />}

            {/* Chapter 3: Interactive Six Strings Sound Tester */}
            {activeBasic.hasSixStringsInteractive && (
              <div className="rounded-2xl bg-[#1A1614] text-amber-50 p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-amber-300">点击试听六根标准空弦音（由粗到细）</span>
                  <span className="text-stone-400">标准调弦 EADGBE</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {TUNING_PRESETS.standard.strings.map((s) => (
                    <button
                      key={s.stringNumber}
                      type="button"
                      onClick={() => void guitarEngine.playNote(s.midi, { mode, velocity: 0.9 })}
                      className="rounded-xl bg-white/10 hover:bg-amber-500/25 border border-white/10 p-2.5 text-left transition-colors active:scale-95"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-amber-300">{s.gaugeLabel}</span>
                        <Volume2 className="w-3.5 h-3.5 text-amber-200" />
                      </div>
                      <div className="text-lg font-black text-white mt-0.5">{s.noteName}</div>
                      <div className="text-[11px] text-stone-300 tabular-nums">
                        {s.frequency.toFixed(2)} Hz · MIDI {s.midi}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Structured Sections */}
            <div className="space-y-5">
              {activeBasic.sections.map((sec, idx) => (
                <section key={idx} className="space-y-2.5">
                  <h3 className="text-base font-bold text-stone-900">{sec.heading}</h3>
                  {sec.body.map((p, pi) => (
                    <p key={pi} className="text-sm text-stone-700 leading-relaxed">
                      {p}
                    </p>
                  ))}

                  {sec.comparison && (
                    <div className="grid grid-cols-1 gap-2 pt-1">
                      {sec.comparison.map((c, ci) => (
                        <div
                          key={ci}
                          className="rounded-xl bg-[#FAF7F2] border border-stone-200/80 p-3"
                        >
                          <div className="text-xs font-bold text-amber-900">{c.label}</div>
                          <div className="text-xs text-stone-600 mt-1 leading-relaxed">{c.detail}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  {sec.keyTakeaway && (
                    <div className="rounded-xl bg-amber-50 border border-amber-200/80 p-3 text-xs text-amber-950 font-medium leading-relaxed">
                      <Sparkles className="w-3.5 h-3.5 inline mr-1.5 text-amber-700" />
                      <strong>核心要点：</strong>
                      {sec.keyTakeaway}
                    </div>
                  )}
                </section>
              ))}
            </div>

            {/* Audio Demo Box */}
            {activeBasic.demoAction && (
              <div className="rounded-2xl bg-stone-900 text-white p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-bold">{activeBasic.demoAction.label}</div>
                  <div className="text-xs text-stone-300 mt-0.5">{activeBasic.demoAction.description}</div>
                </div>
                <button
                  type="button"
                  onClick={() => playLessonDemo(activeBasic)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 text-stone-950 text-xs font-black shrink-0 active:scale-95"
                >
                  <Volume2 className="w-4 h-4" />
                  立即试听
                </button>
              </div>
            )}

            {/* Practice Task & Completion Toggle */}
            <div className="rounded-2xl bg-[#FAF7F2] border border-stone-200 p-4 space-y-2.5">
              <div className="text-sm font-bold text-stone-900">{activeBasic.practiceTask.title}</div>
              <ol className="list-decimal pl-5 space-y-1 text-xs text-stone-700 leading-relaxed">
                {activeBasic.practiceTask.steps.map((s, si) => (
                  <li key={si}>{s}</li>
                ))}
              </ol>
              <button
                type="button"
                onClick={() => toggleLessonComplete(activeBasic.id)}
                className={`w-full mt-2 py-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors ${
                  progress.completedLessons.includes(activeBasic.id)
                    ? 'bg-emerald-600 text-white'
                    : 'bg-stone-900 text-white hover:bg-stone-800'
                }`}
              >
                {progress.completedLessons.includes(activeBasic.id) ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    已完成本章学习（点击可取消）
                  </>
                ) : (
                  <>
                    <Circle className="w-4 h-4" />
                    {activeBasic.practiceTask.checkPrompt}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 2. 吉他技巧课程 ==================== */}
      {subTab === 'techniques' && !activeTech && (
        <div className="space-y-3">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {(
              [
                { id: 'all', label: '全部技巧' },
                { id: 'picking', label: '基础拨弦' },
                { id: 'strumming', label: '扫弦' },
                { id: 'arpeggio', label: '分解和弦' },
                { id: 'advanced', label: '进阶技巧' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTechFilter(t.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 ${
                  techFilter === t.id
                    ? 'bg-stone-900 text-white'
                    : 'bg-white text-stone-600 border border-stone-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            {TECHNIQUE_LESSONS.filter((t) => techFilter === 'all' || t.category === techFilter).map(
              (tech) => {
                const done = progress.completedTechniques.includes(tech.id);
                return (
                  <button
                    key={tech.id}
                    type="button"
                    onClick={() => {
                      setActiveTech(tech);
                      setPlayingTechStep(-1);
                      setRecentActivity({
                        type: 'technique',
                        id: tech.id,
                        title: tech.title,
                        subtitle: tech.categoryLabel,
                        timestamp: new Date().toISOString(),
                      });
                    }}
                    className="w-full rounded-2xl bg-white border border-stone-200 p-4 text-left hover:border-amber-400 transition-all flex items-start justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-800">
                          {tech.categoryLabel}
                        </span>
                        {done && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                      </div>
                      <h4 className="text-sm font-bold text-stone-900 mt-1.5">{tech.title}</h4>
                      <p className="text-xs text-stone-500 mt-0.5">{tech.subtitle}</p>
                    </div>
                    <span className="text-xs font-bold text-amber-700 shrink-0 self-center">
                      学习 →
                    </span>
                  </button>
                );
              }
            )}
          </div>
        </div>
      )}

      {/* Technique Detail Reader */}
      {subTab === 'techniques' && activeTech && (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => {
              setActiveTech(null);
              setPlayingTechStep(-1);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-xs font-bold text-stone-700"
          >
            <ArrowLeft className="w-4 h-4" />
            返回技巧列表
          </button>

          <div className="rounded-3xl bg-white border border-stone-200 p-5 space-y-4 shadow-xs">
            <div>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                {activeTech.categoryLabel}
              </span>
              <h2 className="text-xl font-black text-stone-900 mt-2">{activeTech.title}</h2>
              <p className="text-xs text-stone-500 mt-0.5">{activeTech.subtitle}</p>
            </div>

            {/* Dynamic Visual Pattern + Real Audio Demo */}
            <div className="rounded-2xl bg-stone-900 text-white p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-amber-300">{activeTech.visualNotation.label}</span>
                <button
                  type="button"
                  onClick={() => playTechniqueDemo(activeTech)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500 text-stone-950 text-xs font-black active:scale-95"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  播放动态声音示范
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {activeTech.visualNotation.pattern.map((item, idx) => {
                  const isPlayingHere = playingTechStep === idx;
                  const isAccent = activeTech.visualNotation.highlightIndices?.includes(idx);
                  return (
                    <div
                      key={idx}
                      className={`px-3 py-2 rounded-xl text-xs font-mono font-bold transition-all ${
                        isPlayingHere
                          ? 'bg-amber-400 text-stone-950 scale-110 shadow-md'
                          : isAccent
                            ? 'bg-white/20 text-amber-200 border border-amber-400/40'
                            : 'bg-white/10 text-stone-200'
                      }`}
                    >
                      {item}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 text-sm text-stone-700 leading-relaxed">
              <div>
                <h4 className="font-bold text-stone-900 mb-1">原理解释</h4>
                <p>{activeTech.principle}</p>
              </div>
              <div className="rounded-xl bg-amber-50 border border-amber-200/70 p-3 text-xs text-amber-950">
                <strong>手指位置与分工：</strong>
                {activeTech.fingerGuide}
              </div>
              <div>
                <h4 className="font-bold text-stone-900 mb-1">演奏步骤</h4>
                <ol className="list-decimal pl-5 space-y-1.5 text-xs text-stone-700">
                  {activeTech.steps.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ol>
              </div>
              <div className="rounded-xl bg-stone-50 border border-stone-200 p-3 text-xs text-stone-700">
                <strong>对应实操练习：</strong>
                {activeTech.practicePrompt}
              </div>
            </div>

            <button
              type="button"
              onClick={() => toggleTechniqueComplete(activeTech.id)}
              className={`w-full py-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 ${
                progress.completedTechniques.includes(activeTech.id)
                  ? 'bg-emerald-600 text-white'
                  : 'bg-stone-900 text-white'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              {progress.completedTechniques.includes(activeTech.id)
                ? '已掌握该技巧'
                : '完成练习，标记为已掌握'}
            </button>
          </div>
        </div>
      )}

      {/* ==================== 3. 吉他乐理课程 ==================== */}
      {subTab === 'theory' && (
        <div className="space-y-4">
          {/* Interactive Fretboard Notes Explorer (Section 11 core highlight) */}
          <FretboardNoteExplorer />

          {/* Group Filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'all', label: '全部乐理 (12)' },
                { id: 'pitch', label: '音高与律制' },
                { id: 'notation', label: '记谱与节奏' },
                { id: 'scales', label: '音阶与调性' },
                { id: 'harmony', label: '和弦与进行' },
              ] as const
            ).map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setActiveTheoryGroup(g.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 ${
                  activeTheoryGroup === g.id
                    ? 'bg-stone-900 text-white'
                    : 'bg-white text-stone-600 border border-stone-200'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {THEORY_TOPICS.filter(
              (t) => activeTheoryGroup === 'all' || t.group === activeTheoryGroup
            ).map((topic) => {
              const done = progress.completedTheory.includes(topic.id);
              return (
                <div
                  key={topic.id}
                  className="rounded-2xl bg-white border border-stone-200 p-4 space-y-3 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-stone-100 text-stone-600">
                        {topic.order}. {topic.groupLabel}
                      </span>
                      <h4 className="text-base font-bold text-stone-900 mt-1">{topic.title}</h4>
                      <p className="text-xs text-stone-500">{topic.subtitle}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleTheoryComplete(topic.id)}
                      className={`p-1.5 rounded-xl shrink-0 ${
                        done ? 'bg-emerald-100 text-emerald-700' : 'bg-stone-100 text-stone-400'
                      }`}
                      aria-label="标记乐理已学"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-2 text-xs text-stone-700 leading-relaxed">
                    {topic.explanation.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </div>

                  <div className="rounded-xl bg-[#FAF7F2] border border-stone-200/80 p-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-stone-900">{topic.example.title}</div>
                      <div className="text-[11px] text-stone-500">{topic.example.detail}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => playTheoryDemo(topic)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-700 text-white text-xs font-bold shrink-0 active:scale-95"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      听实例
                    </button>
                  </div>

                  <p className="text-xs text-amber-900 bg-amber-50/70 rounded-xl px-3 py-2 border border-amber-200/60">
                    <strong>吉他实战联结：</strong>
                    {topic.guitarConnection}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== 4. 互动练习系统 ==================== */}
      {subTab === 'practice' && <PracticeCenterView />}
    </div>
  );
};
