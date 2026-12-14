import React from 'react';
import {
  Guitar,
  Radio,
  Play,
  Flame,
  Clock,
  CheckCircle2,
  Circle,
  ChevronRight,
  Music2,
  Grid3X3,
  Timer,
} from 'lucide-react';
import { useProgress } from '../context/ProgressContext';
import { BASIC_LESSONS } from '../data/basics';
import { TECHNIQUE_LESSONS } from '../data/techniques';
import { THEORY_TOPICS } from '../data/theory';
import { SONGS } from '../data/songs';
import type { GuitarToolTab } from './GuitarHubView';
import type { LearnSubTab } from './LearnView';

interface HomeViewProps {
  onOpenGuitarTool: (tool: GuitarToolTab) => void;
  onOpenLearn: (tab: LearnSubTab, lessonId?: string) => void;
  onOpenSong: (songId: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onOpenGuitarTool,
  onOpenLearn,
  onOpenSong,
}) => {
  const { progress, todayMinutes } = useProgress();

  const totalItems = BASIC_LESSONS.length + TECHNIQUE_LESSONS.length + THEORY_TOPICS.length;
  const completedItems =
    progress.completedLessons.length +
    progress.completedTechniques.length +
    progress.completedTheory.length;
  const coursePercent = Math.round((completedItems / totalItems) * 100);

  const goalMinutes = progress.settings.dailyGoalMinutes;
  const goalPercent = Math.min(100, Math.round((todayMinutes / Math.max(1, goalMinutes)) * 100));

  // Derive realistic learning stage from actual user progress
  const currentStage =
    progress.completedLessons.length < 3
      ? { num: 1, label: '第一阶段 · 认识吉他与六弦入门' }
      : progress.learnedChords.length < 5
        ? { num: 2, label: '第二阶段 · 开放和弦与稳定换弦' }
        : progress.completedTechniques.length < 5
          ? { num: 3, label: '第三阶段 · 扫弦律动与分解伴奏' }
          : { num: 4, label: '第四阶段 · 曲目实战与横按进阶' };

  const nextLesson =
    BASIC_LESSONS.find((l) => !progress.completedLessons.includes(l.id)) ?? BASIC_LESSONS[0];

  const todayTasks = [
    {
      id: 'task-tune',
      title: '给吉他校音或听一遍标准空弦音',
      done: progress.tunerHistory.length > 0,
      action: () => onOpenGuitarTool('tuner'),
      cta: '去调音',
    },
    {
      id: 'task-lesson',
      title: `学习基础第 ${nextLesson.chapterNumber} 章：${nextLesson.title}`,
      done: progress.completedLessons.includes(nextLesson.id),
      action: () => onOpenLearn('basics', nextLesson.id),
      cta: '去学习',
    },
    {
      id: 'task-chord',
      title: '练习开放和弦指法与 C → G 切换',
      done: progress.learnedChords.length >= 2 || Object.keys(progress.chordSwitchRecords).length > 0,
      action: () => onOpenGuitarTool('chords'),
      cta: '练和弦',
    },
    {
      id: 'task-practice',
      title: '完成 1 项互动实操训练',
      done: Object.keys(progress.practiceRecords).length > 0,
      action: () => onOpenLearn('practice'),
      cta: '去练习',
    },
  ];

  const recentSongDefs = (
    progress.recentSongs.length > 0
      ? progress.recentSongs
      : ['twinkle-melody', 'farewell-song', 'auld-lang-syne']
  )
    .map((id) => SONGS.find((s) => s.id === id))
    .filter((s): s is NonNullable<typeof s> => Boolean(s))
    .slice(0, 3);

  return (
    <div className="space-y-5">
      {/* Studio Hero Control Center */}
      <section className="rounded-3xl bg-[#1C1816] text-stone-100 p-5 shadow-md relative overflow-hidden">
        <div
          className="pointer-events-none absolute -right-10 -top-10 w-44 h-44 rounded-full opacity-20"
          style={{ background: 'radial-gradient(circle, #D97706 0%, transparent 70%)' }}
        />

        <div className="flex items-start justify-between gap-3 relative z-10">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
              Guitar Academy · 吉他自学课堂
            </p>
            <h1 className="text-xl font-black text-white mt-1 leading-snug">
              {currentStage.label}
            </h1>
          </div>

          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-500/35 text-amber-300 text-xs font-bold tabular-nums shrink-0">
            <Flame className="w-3.5 h-3.5" />
            连续 {progress.streakDays} 天
          </div>
        </div>

        {/* Today's Goal + Overall Progress Metrics */}
        <div className="grid grid-cols-3 gap-2.5 mt-4 relative z-10 tabular-nums">
          <div className="rounded-2xl bg-white/8 border border-white/10 p-3">
            <div className="text-[11px] text-stone-400 flex items-center gap-1">
              <Clock className="w-3 h-3 text-amber-400" />
              今日练习
            </div>
            <div className="text-lg font-black text-white mt-0.5">
              {todayMinutes}
              <span className="text-xs font-normal text-stone-400"> / {goalMinutes}分</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-white/15 mt-2 overflow-hidden">
              <div
                className="h-full bg-amber-400 rounded-full transition-all"
                style={{ width: `${goalPercent}%` }}
              />
            </div>
          </div>

          <div className="rounded-2xl bg-white/8 border border-white/10 p-3">
            <div className="text-[11px] text-stone-400">课程总进度</div>
            <div className="text-lg font-black text-white mt-0.5">{coursePercent}%</div>
            <div className="text-[10px] text-stone-400 mt-1">
              已学 {completedItems}/{totalItems} 节
            </div>
          </div>

          <div className="rounded-2xl bg-white/8 border border-white/10 p-3">
            <div className="text-[11px] text-stone-400">已掌握和弦</div>
            <div className="text-lg font-black text-emerald-400 mt-0.5">
              {progress.learnedChords.length}
              <span className="text-xs font-normal text-stone-400"> 个</span>
            </div>
            <div className="text-[10px] text-stone-400 mt-1">含开放与横按</div>
          </div>
        </div>

        {/* Continue Last Course / Smart Resume */}
        <button
          type="button"
          onClick={() => {
            if (progress.recentActivity?.type === 'song') {
              onOpenSong(progress.recentActivity.id);
            } else if (progress.recentActivity?.type === 'lesson') {
              onOpenLearn('basics', progress.recentActivity.id);
            } else if (progress.recentActivity?.type === 'technique') {
              onOpenLearn('techniques');
            } else if (progress.recentActivity?.type === 'chord') {
              onOpenGuitarTool('chords');
            } else {
              onOpenLearn('basics', nextLesson.id);
            }
          }}
          className="w-full mt-4 rounded-2xl bg-amber-500 hover:bg-amber-400 text-stone-950 px-4 py-3 flex items-center justify-between gap-3 transition-colors active:scale-[0.99] relative z-10"
        >
          <div className="text-left min-w-0">
            <div className="text-[11px] font-bold opacity-80">
              {progress.recentActivity ? '继续上次学习' : '从零开始第一课'}
            </div>
            <div className="text-sm font-black truncate">
              {progress.recentActivity
                ? progress.recentActivity.title
                : `第${nextLesson.chapterNumber}章：${nextLesson.title}`}
            </div>
          </div>
          <span className="w-8 h-8 rounded-xl bg-stone-950/15 flex items-center justify-center shrink-0">
            <Play className="w-4 h-4 fill-current" />
          </span>
        </button>
      </section>

      {/* Primary Quick Entry: Virtual Guitar & Tuner (High Prominence per Section 4) */}
      <section className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onOpenGuitarTool('virtual')}
          className="rounded-3xl bg-white border border-stone-200/90 p-4 text-left hover:border-amber-400 shadow-2xs active:scale-[0.98] transition-all flex flex-col justify-between gap-3"
        >
          <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center">
            <Guitar className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-black text-stone-900">虚拟吉他</h2>
            <p className="text-xs text-stone-500 mt-0.5">原声 / 电吉他双模式真实发声</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenGuitarTool('tuner')}
          className="rounded-3xl bg-white border border-stone-200/90 p-4 text-left hover:border-emerald-400 shadow-2xs active:scale-[0.98] transition-all flex flex-col justify-between gap-3"
        >
          <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
            <Radio className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-black text-stone-900">吉他调音器</h2>
            <p className="text-xs text-stone-500 mt-0.5">麦克风实时精准识别六弦音高</p>
          </div>
        </button>
      </section>

      {/* Secondary Quick Tools Row */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onOpenGuitarTool('chords')}
          className="rounded-2xl bg-[#F4EFE6] border border-stone-200/70 px-4 py-3 flex items-center justify-between text-left hover:bg-[#EFE8DC]"
        >
          <div className="flex items-center gap-2.5">
            <Grid3X3 className="w-4 h-4 text-amber-800" />
            <span className="text-xs font-bold text-stone-900">和弦库与切换</span>
          </div>
          <ChevronRight className="w-4 h-4 text-stone-400" />
        </button>

        <button
          type="button"
          onClick={() => onOpenGuitarTool('metronome')}
          className="rounded-2xl bg-[#F4EFE6] border border-stone-200/70 px-4 py-3 flex items-center justify-between text-left hover:bg-[#EFE8DC]"
        >
          <div className="flex items-center gap-2.5">
            <Timer className="w-4 h-4 text-amber-800" />
            <span className="text-xs font-bold text-stone-900">节拍与扫弦训练</span>
          </div>
          <ChevronRight className="w-4 h-4 text-stone-400" />
        </button>
      </div>

      {/* Today's Practice Tasks */}
      <section className="rounded-3xl bg-white border border-stone-200/90 p-4 space-y-3 shadow-2xs">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-stone-900">今日练习任务</h3>
          <span className="text-xs font-bold text-amber-800 tabular-nums">
            {todayTasks.filter((t) => t.done).length}/{todayTasks.length} 已完成
          </span>
        </div>

        <div className="divide-y divide-stone-100">
          {todayTasks.map((task) => (
            <div key={task.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                {task.done ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <Circle className="w-4 h-4 text-stone-300 shrink-0" />
                )}
                <span
                  className={`text-xs font-medium truncate ${
                    task.done ? 'text-stone-400 line-through' : 'text-stone-800'
                  }`}
                >
                  {task.title}
                </span>
              </div>
              <button
                type="button"
                onClick={task.action}
                className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-amber-50 text-stone-700 hover:text-amber-800 text-[11px] font-bold shrink-0"
              >
                {task.cta}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Recently Studied / Recommended Songs */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-black text-stone-900">
            {progress.recentSongs.length > 0 ? '最近学习的歌曲' : '零基础推荐入门曲目'}
          </h3>
          <span className="text-[11px] text-stone-500">点击进入跟练</span>
        </div>
        <div className="space-y-2">
          {recentSongDefs.map((song) => {
            const pct = progress.songProgress[song.id]?.percent ?? 0;
            return (
              <button
                key={song.id}
                type="button"
                onClick={() => onOpenSong(song.id)}
                className="w-full rounded-2xl bg-white border border-stone-200 p-3.5 flex items-center justify-between gap-3 hover:border-amber-400 transition-all text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-800 flex items-center justify-center shrink-0">
                    <Music2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-stone-900 truncate">{song.title}</div>
                    <div className="text-[11px] text-stone-500 truncate">
                      {song.stageLabel} · {song.requiredChords.join(' / ')}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-bold text-amber-700 tabular-nums shrink-0">
                  {pct > 0 ? `${pct}%` : '去弹 →'}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
