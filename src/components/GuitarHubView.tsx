import React, { useEffect, useState } from 'react';
import { Guitar, Radio, Grid3X3, Timer } from 'lucide-react';
import { VirtualGuitarStudio } from './VirtualGuitarStudio';
import { TunerView } from './TunerView';
import { ChordsCenterView } from './ChordsCenterView';
import { RhythmMetronomeView } from './RhythmMetronomeView';

export type GuitarToolTab = 'virtual' | 'tuner' | 'chords' | 'metronome';

interface GuitarHubViewProps {
  initialTool?: GuitarToolTab;
  initialChordId?: string | null;
  onToolChanged?: (tool: GuitarToolTab) => void;
}

export const GuitarHubView: React.FC<GuitarHubViewProps> = ({
  initialTool = 'virtual',
  initialChordId = null,
  onToolChanged,
}) => {
  const [tool, setTool] = useState<GuitarToolTab>(initialTool);
  const [syncChordId, setSyncChordId] = useState<string | null>(initialChordId);

  useEffect(() => {
    setTool(initialTool);
  }, [initialTool]);

  const switchTool = (next: GuitarToolTab) => {
    setTool(next);
    onToolChanged?.(next);
  };

  return (
    <div className="space-y-4">
      {/* Tool Switcher Segmented Control */}
      <div className="grid grid-cols-4 gap-1 bg-stone-200/75 p-1 rounded-2xl">
        {(
          [
            { id: 'virtual', label: '虚拟吉他', icon: Guitar },
            { id: 'tuner', label: '调音器', icon: Radio },
            { id: 'chords', label: '和弦库', icon: Grid3X3 },
            { id: 'metronome', label: '节拍节奏', icon: Timer },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => switchTool(id)}
            className={`py-2 px-1 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1 transition-all ${
              tool === id
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0 hidden sm:block" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {tool === 'virtual' && <VirtualGuitarStudio initialChordId={syncChordId} />}
      {tool === 'tuner' && <TunerView />}
      {tool === 'chords' && (
        <ChordsCenterView
          onOpenInVirtualGuitar={(chordId) => {
            setSyncChordId(chordId);
            switchTool('virtual');
          }}
        />
      )}
      {tool === 'metronome' && <RhythmMetronomeView />}
    </div>
  );
};
