import React, { useState } from 'react';
import {
  Download,
  Wifi,
  WifiOff,
  Trash2,
  CheckCircle2,
  Award,
  Flame,
  Clock,
  SlidersHorizontal,
  Smartphone,
} from 'lucide-react';
import { useProgress } from '../context/ProgressContext';
import { BASIC_LESSONS } from '../data/basics';
import { TECHNIQUE_LESSONS } from '../data/techniques';
import { THEORY_TOPICS } from '../data/theory';
import { CHORDS } from '../data/chords';
import { SONGS } from '../data/songs';
import { RealGuitarMicLab } from './RealGuitarMicLab';

export const ProfileView: React.FC = () => {
  const {
    progress,
    todayMinutes,
    isOnline,
    canInstallPwa,
    isStandalone,
    triggerInstallPwa,
    updateSettings,
    resetProgress,
  } = useProgress();

  const [installHint, setInstallHint] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const totalMinutes = Object.values(progress.dailyMinutesByDate).reduce((a, b) => a + b, 0);
  const totalChordPractice = Object.values(progress.chordPracticeCounts).reduce((a, b) => a + b, 0);
  const completedSongsCount = Object.values(progress.songProgress).filter((s) => s.percent >= 100).length;
  const practiceCount = Object.keys(progress.practiceRecords).length;

  const handleInstallClick = async () => {
    const res = await triggerInstallPwa();
    if (res === 'accepted') {
      setInstallHint('正在安装 Guitar Academy 到主屏幕！');
    } else if (res === 'unavailable') {
      setInstallHint(
        'iPhone Safari 安装方法：点击浏览器底部“分享”按钮 → 选择“添加到主屏幕”；Android Chrome：点击右上角菜单 → “添加到主屏幕 / 安装应用”。'
      );
    }
  };

  return (
    <div className="space-y-4">
      {/* Learning Statistics Dashboard */}
      <div className="rounded-3xl bg-white border border-stone-200 p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-black text-stone-900">我的学习档案</h2>
            <p className="text-xs text-stone-500 mt-0.5">所有记录自动保存在本地 IndexedDB，离线不丢失</p>
          </div>
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
              isOnline
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-amber-50 text-amber-800 border border-amber-200'
            }`}
          >
            {isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
            {isOnline ? '在线同步缓存' : '离线可用模式'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums">
          <div className="rounded-2xl bg-[#FAF7F2] border border-stone-200/80 p-3">
            <div className="text-[11px] text-stone-500 flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-amber-600" />
              连续学习
            </div>
            <div className="text-xl font-black text-stone-900 mt-1">{progress.streakDays} 天</div>
          </div>

          <div className="rounded-2xl bg-[#FAF7F2] border border-stone-200/80 p-3">
            <div className="text-[11px] text-stone-500 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              累计/今日时长
            </div>
            <div className="text-xl font-black text-stone-900 mt-1">
              {totalMinutes}
              <span className="text-xs font-medium text-stone-500"> 分 (今 {todayMinutes}分)</span>
            </div>
          </div>

          <div className="rounded-2xl bg-[#FAF7F2] border border-stone-200/80 p-3">
            <div className="text-[11px] text-stone-500 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              已掌握和弦
            </div>
            <div className="text-xl font-black text-stone-900 mt-1">
              {progress.learnedChords.length}
              <span className="text-xs font-medium text-stone-500"> / {CHORDS.length}</span>
            </div>
          </div>

          <div className="rounded-2xl bg-[#FAF7F2] border border-stone-200/80 p-3">
            <div className="text-[11px] text-stone-500 flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-amber-600" />
              完成曲目
            </div>
            <div className="text-xl font-black text-stone-900 mt-1">
              {completedSongsCount}
              <span className="text-xs font-medium text-stone-500"> / {SONGS.length}</span>
            </div>
          </div>
        </div>

        {/* Granular Module Breakdown */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs pt-2 border-t border-stone-100 tabular-nums">
          <div className="flex items-center justify-between py-1">
            <span className="text-stone-600">基础知识课程</span>
            <strong className="text-stone-900">
              {progress.completedLessons.length} / {BASIC_LESSONS.length} 章
            </strong>
          </div>
          <div className="flex items-center justify-between py-1">
            <span className="text-stone-600">吉他技巧训练</span>
            <strong className="text-stone-900">
              {progress.completedTechniques.length} / {TECHNIQUE_LESSONS.length} 项
            </strong>
          </div>
          <div className="flex items-center justify-between py-1">
            <span className="text-stone-600">乐理核心知识</span>
            <strong className="text-stone-900">
              {progress.completedTheory.length} / {THEORY_TOPICS.length} 节
            </strong>
          </div>
          <div className="flex items-center justify-between py-1">
            <span className="text-stone-600">和弦练习 / 互动训练</span>
            <strong className="text-stone-900">
              {totalChordPractice} 次 / {practiceCount} 项
            </strong>
          </div>
          <div className="flex items-center justify-between py-1">
            <span className="text-stone-600">完整调音记录</span>
            <strong className="text-stone-900">{progress.tunerHistory.length} 次</strong>
          </div>
        </div>
      </div>

      {/* Section 14: Real Guitar Microphone Recognition Extension */}
      <RealGuitarMicLab />

      {/* PWA Install & Offline Card */}
      <div className="rounded-3xl bg-white border border-stone-200 p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Smartphone className="w-5 h-5 text-amber-700" />
            <div>
              <h3 className="text-sm font-black text-stone-900">安装到手机主屏幕 (PWA)</h3>
              <p className="text-xs text-stone-500">
                {isStandalone
                  ? '当前已以独立 App 全屏模式运行，支持离线学习'
                  : '安装后全屏无地址栏、离线也能打开课程、和弦图与虚拟吉他'}
              </p>
            </div>
          </div>

          {!isStandalone && (
            <button
              type="button"
              onClick={() => void handleInstallClick()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              {canInstallPwa ? '立即安装' : '安装指引'}
            </button>
          )}
        </div>

        {installHint && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-950 leading-relaxed">
            {installHint}
          </div>
        )}
      </div>

      {/* App Settings */}
      <div className="rounded-3xl bg-white border border-stone-200 p-5 shadow-xs space-y-4">
        <h3 className="text-sm font-black text-stone-900 flex items-center gap-1.5">
          <SlidersHorizontal className="w-4 h-4 text-amber-700" />
          学习偏好设置
        </h3>

        <div className="space-y-3.5 text-xs">
          {/* Default Guitar Mode */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="font-bold text-stone-800">默认吉他音色模式</div>
              <div className="text-stone-500">同时应用于虚拟吉他、和弦与课程示范</div>
            </div>
            <div className="inline-flex rounded-xl bg-stone-100 p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => updateSettings({ guitarMode: 'acoustic' })}
                className={`px-3 py-1.5 rounded-lg font-bold whitespace-nowrap ${
                  progress.settings.guitarMode === 'acoustic'
                    ? 'bg-amber-700 text-white'
                    : 'text-stone-600'
                }`}
              >
                原声
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ guitarMode: 'electric' })}
                className={`px-3 py-1.5 rounded-lg font-bold whitespace-nowrap ${
                  progress.settings.guitarMode === 'electric'
                    ? 'bg-sky-600 text-white'
                    : 'text-stone-600'
                }`}
              >
                电吉他
              </button>
            </div>
          </div>

          {/* Daily Goal */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="font-bold text-stone-800">每日练习目标时长</div>
              <div className="text-stone-500">首页进度条以此目标计算</div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {[10, 15, 20, 30].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => updateSettings({ dailyGoalMinutes: m })}
                  className={`px-2.5 py-1.5 rounded-lg font-bold tabular-nums whitespace-nowrap ${
                    progress.settings.dailyGoalMinutes === m
                      ? 'bg-stone-900 text-white'
                      : 'bg-stone-100 text-stone-600'
                  }`}
                >
                  {m}分
                </button>
              ))}
            </div>
          </div>

          {/* Show Note Names Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="font-bold text-stone-800">指板常驻显示音名</div>
              <div className="text-stone-500">零基础推荐开启，熟手可关闭锻炼记忆</div>
            </div>
            <button
              type="button"
              onClick={() =>
                updateSettings({
                  showNoteNamesOnFretboard: !progress.settings.showNoteNamesOnFretboard,
                })
              }
              className={`px-3.5 py-1.5 rounded-xl font-bold whitespace-nowrap shrink-0 ${
                progress.settings.showNoteNamesOnFretboard
                  ? 'bg-emerald-600 text-white'
                  : 'bg-stone-200 text-stone-600'
              }`}
            >
              {progress.settings.showNoteNamesOnFretboard ? '已开启' : '已隐藏'}
            </button>
          </div>
        </div>

        {/* Reset Local Progress */}
        <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
          <span className="text-xs text-stone-500">清除全部本地进度与练习统计</span>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold hover:bg-rose-100"
            >
              <Trash2 className="w-3.5 h-3.5" />
              重置数据
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={async () => {
                  await resetProgress();
                  setConfirmReset(false);
                }}
                className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold"
              >
                确认清空
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-1.5 rounded-xl bg-stone-100 text-stone-700 text-xs font-bold"
              >
                取消
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
