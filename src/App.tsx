import React, { useState } from 'react';
import { Home, BookOpen, Guitar, Music2, User, WifiOff, Volume2 } from 'lucide-react';
import { ProgressProvider, useProgress } from './context/ProgressContext';
import { HomeView } from './components/HomeView';
import { LearnView, type LearnSubTab } from './components/LearnView';
import { GuitarHubView, type GuitarToolTab } from './components/GuitarHubView';
import { SongsView } from './components/SongsView';
import { ProfileView } from './components/ProfileView';
import type { NavTab } from './types';

const AppShell: React.FC = () => {
  const { isOnline, audioReady, unlockAudio, progress } = useProgress();
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [guitarTool, setGuitarTool] = useState<GuitarToolTab>('virtual');
  const [learnSubTab, setLearnSubTab] = useState<LearnSubTab>('basics');
  const [targetLessonId, setTargetLessonId] = useState<string | null>(null);
  const [targetSongId, setTargetSongId] = useState<string | null>(null);

  const navigateToGuitarTool = (tool: GuitarToolTab) => {
    setGuitarTool(tool);
    setActiveTab('guitar');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToLearn = (tab: LearnSubTab, lessonId?: string) => {
    setLearnSubTab(tab);
    if (lessonId) setTargetLessonId(lessonId);
    setActiveTab('learn');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToSong = (songId: string) => {
    setTargetSongId(songId);
    setActiveTab('songs');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const switchTab = (tab: NavTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'home', label: '首页', icon: Home },
    { id: 'learn', label: '学习', icon: BookOpen },
    { id: 'guitar', label: '吉他', icon: Guitar },
    { id: 'songs', label: '歌曲', icon: Music2 },
    { id: 'profile', label: '我的', icon: User },
  ];

  const headerTitle: Record<NavTab, string> = {
    home: 'Guitar Academy',
    learn: '系统学习中心',
    guitar: '虚拟吉他与工具',
    songs: '歌曲实战中心',
    profile: '个人学习档案',
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#F9F6F0] text-stone-900">
      {/* Safe-Area Sticky Top Header (Never obscured by iPhone Notch / Dynamic Island) */}
      <header className="sticky top-0 z-40 bg-[#F9F6F0]/90 backdrop-blur-md border-b border-stone-200/80 pt-safe">
        <div className="max-w-3xl mx-auto px-4 h-12 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src="./favicon.svg"
              alt="Guitar Academy"
              className="w-7 h-7 rounded-lg shrink-0 shadow-2xs"
            />
            <div className="min-w-0">
              <div className="text-sm font-black tracking-tight text-stone-900 truncate leading-none">
                {headerTitle[activeTab]}
              </div>
              <div className="text-[10px] font-medium text-stone-500 mt-0.5 leading-none">
                吉他自学课堂 · {progress.settings.guitarMode === 'acoustic' ? '原声模式' : '电吉他模式'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!isOnline && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                <WifiOff className="w-3 h-3" />
                离线中
              </span>
            )}
            {!audioReady && (
              <button
                type="button"
                onClick={() => void unlockAudio()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-stone-900 text-amber-300 text-[11px] font-bold active:scale-95"
              >
                <Volume2 className="w-3 h-3" />
                开启声音
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 pt-4 pb-safe-nav">
        {activeTab === 'home' && (
          <HomeView
            onOpenGuitarTool={navigateToGuitarTool}
            onOpenLearn={navigateToLearn}
            onOpenSong={navigateToSong}
          />
        )}

        {activeTab === 'learn' && (
          <LearnView
            initialSubTab={learnSubTab}
            initialLessonId={targetLessonId}
            onClearInitialLesson={() => setTargetLessonId(null)}
          />
        )}

        {activeTab === 'guitar' && (
          <GuitarHubView
            initialTool={guitarTool}
            onToolChanged={setGuitarTool}
          />
        )}

        {activeTab === 'songs' && (
          <SongsView
            initialSongId={targetSongId}
            onClearInitialSong={() => setTargetSongId(null)}
          />
        )}

        {activeTab === 'profile' && <ProfileView />}
      </main>

      {/* Safe-Area Bottom Navigation Bar (5 Tabs, clears Home Indicator) */}
      <nav
        aria-label="主导航栏"
        className="fixed bottom-0 inset-x-0 z-50 bg-white/95 backdrop-blur-md border-t border-stone-200/90 bottom-nav-safe shadow-[0_-4px_20px_rgba(28,25,23,0.05)]"
      >
        <div className="max-w-3xl mx-auto px-2 pt-1.5 grid grid-cols-5">
          {navItems.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => switchTab(id)}
                className={`flex flex-col items-center justify-center py-1 rounded-xl transition-colors ${
                  active ? 'text-amber-700' : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                <div
                  className={`p-1.5 rounded-xl transition-colors ${
                    active ? 'bg-amber-50' : 'bg-transparent'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
                </div>
                <span className={`text-[10px] mt-0.5 ${active ? 'font-black' : 'font-medium'}`}>
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

export default function App() {
  return (
    <ProgressProvider>
      <AppShell />
    </ProgressProvider>
  );
}
