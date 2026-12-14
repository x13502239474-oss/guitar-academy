import React, { useState } from 'react';
import { GUITAR_ANATOMY_PARTS } from '../data/basics';
import type { GuitarAnatomyPart } from '../types';
import { CheckCircle2, Info } from 'lucide-react';

export const InteractiveAnatomy: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>('headstock');
  const [exploredIds, setExploredIds] = useState<string[]>(['headstock']);

  const selected: GuitarAnatomyPart =
    GUITAR_ANATOMY_PARTS.find((p) => p.id === selectedId) ?? GUITAR_ANATOMY_PARTS[0];

  const handleSelect = (partId: string) => {
    setSelectedId(partId);
    setExploredIds((prev) => (prev.includes(partId) ? prev : [...prev, partId]));
  };

  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div>
          <h4 className="text-sm font-semibold text-stone-900">可交互吉他结构示意图</h4>
          <p className="text-xs text-stone-500">点击任意高亮圆点，查看部件功能与新手注意要点</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 border border-amber-200 tabular-nums">
          <CheckCircle2 className="w-3.5 h-3.5" />
          {exploredIds.length}/{GUITAR_ANATOMY_PARTS.length}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        {/* Interactive Guitar SVG */}
        <div className="md:col-span-5 flex justify-center bg-[#FBF8F3] rounded-xl border border-stone-200/80 py-3">
          <svg
            viewBox="0 0 320 550"
            className="w-full max-w-[245px] h-auto select-none"
            role="img"
            aria-label="交互式吉他结构图"
          >
            <defs>
              <linearGradient id="spruceBody" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#F0D7B2" />
                <stop offset="55%" stopColor="#DFAF74" />
                <stop offset="100%" stopColor="#C18749" />
              </linearGradient>
              <linearGradient id="rosewoodNeck" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#4A2B1B" />
                <stop offset="50%" stopColor="#3B2114" />
                <stop offset="100%" stopColor="#2B170D" />
              </linearGradient>
            </defs>

            {/* Acoustic Body Silhouette */}
            <path
              d="M118 302 C72 304 52 332 58 370 C62 394 74 405 62 426 C42 460 44 516 96 534 C132 546 188 546 224 534 C276 516 278 460 258 426 C246 405 258 394 262 370 C268 332 248 304 202 302 Z"
              fill="url(#spruceBody)"
              stroke="#7C4B23"
              strokeWidth="4"
            />

            {/* Pickguard */}
            <path
              d="M204 358 C226 368 236 396 226 424 C216 440 198 432 192 414 C202 396 206 376 204 358 Z"
              fill="#422111"
              opacity="0.72"
            />

            {/* Soundhole & Rosette */}
            <circle cx="160" cy="374" r="42" fill="#23140D" stroke="#F5E1C0" strokeWidth="4" />
            <circle cx="160" cy="374" r="49" fill="none" stroke="#8C5324" strokeWidth="2.5" strokeDasharray="5 4" />

            {/* Pickup illustration (electro-acoustic / electric reference) */}
            <rect x="122" y="415" width="76" height="16" rx="4" fill="#1F242D" stroke="#64748B" strokeWidth="1.5" />
            {[132, 143, 154, 166, 177, 188].map((px) => (
              <circle key={px} cx={px} cy="423" r="2.2" fill="#CBD5E1" />
            ))}

            {/* Bridge & Saddle */}
            <path d="M112 466 L208 466 L214 494 L106 494 Z" fill="#2E1910" rx="4" />
            <rect x="124" y="471" width="72" height="5.5" rx="2" fill="#F8F5EE" />
            {[132, 143, 154, 166, 177, 188].map((px) => (
              <circle key={`pin-${px}`} cx={px} cy="485" r="2.6" fill="#E7D8C0" />
            ))}

            {/* Headstock */}
            <path
              d="M134 108 L124 30 C124 22 134 18 160 18 C186 18 196 22 196 30 L186 108 Z"
              fill="#2B180F"
              stroke="#5C3620"
              strokeWidth="2"
            />
            {/* Tuning Pegs (3 left, 3 right) */}
            {[42, 66, 90].map((py) => (
              <g key={`pegs-${py}`}>
                <rect x="104" y={py - 5} width="20" height="10" rx="3" fill="#CBD5E1" stroke="#64748B" strokeWidth="1" />
                <rect x="196" y={py - 5} width="20" height="10" rx="3" fill="#CBD5E1" stroke="#64748B" strokeWidth="1" />
              </g>
            ))}

            {/* Neck & Fretboard */}
            <polygon points="136,112 184,112 194,328 126,328" fill="url(#rosewoodNeck)" />

            {/* Nut */}
            <rect x="135" y="110" width="50" height="7" rx="1.5" fill="#F8F4EC" />

            {/* Internal Truss Rod dotted indicator */}
            <line x1="160" y1="120" x2="160" y2="316" stroke="#F59E0B" strokeWidth="2" strokeDasharray="4 4" opacity="0.4" />

            {/* Frets */}
            {[136, 158, 179, 199, 218, 236, 253, 269, 284, 298, 311].map((fy, i) => (
              <g key={`fy-${fy}`}>
                <line x1={135 - i * 0.8} y1={fy} x2={185 + i * 0.8} y2={fy} stroke="#D6CFC4" strokeWidth="1.8" />
                {(i === 2 || i === 4 || i === 6 || i === 8) && (
                  <circle cx="160" cy={fy - 9} r="3" fill="#F5EFE6" opacity="0.85" />
                )}
              </g>
            ))}

            {/* 6 Strings */}
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const topX = 142 + i * 7.2;
              const botX = 134 + i * 10.4;
              return (
                <line
                  key={`gstr-${i}`}
                  x1={topX}
                  y1="112"
                  x2={botX}
                  y2="473"
                  stroke={i < 4 ? '#E5C087' : '#F3EDE2'}
                  strokeWidth={2.0 - i * 0.22}
                  opacity="0.9"
                />
              );
            })}

            {/* Interactive Hotspots */}
            {GUITAR_ANATOMY_PARTS.map((part) => {
              const active = part.id === selectedId;
              const visited = exploredIds.includes(part.id);
              return (
                <g
                  key={part.id}
                  onClick={() => handleSelect(part.id)}
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  aria-label={`查看${part.name}`}
                >
                  {active && (
                    <circle cx={part.x} cy={part.y} r="17" fill="#D97706" opacity="0.28" />
                  )}
                  <circle
                    cx={part.x}
                    cy={part.y}
                    r={active ? 10.5 : 8.5}
                    fill={active ? '#B45309' : visited ? '#15803D' : '#1C1917'}
                    stroke="#FFFFFF"
                    strokeWidth="2.4"
                  />
                </g>
              );
            })}
          </svg>
        </div>

        {/* Part detail & quick-select pills */}
        <div className="md:col-span-7 flex flex-col gap-3">
          <div className="flex flex-wrap gap-1.5">
            {GUITAR_ANATOMY_PARTS.map((part) => {
              const active = part.id === selectedId;
              const visited = exploredIds.includes(part.id);
              return (
                <button
                  key={part.id}
                  type="button"
                  onClick={() => handleSelect(part.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    active
                      ? 'bg-amber-700 text-white shadow-xs'
                      : visited
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  }`}
                >
                  {part.name}
                </button>
              );
            })}
          </div>

          <div className="rounded-xl bg-[#FAF7F2] border border-stone-200 p-4 space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <h5 className="text-base font-bold text-stone-900">{selected.name}</h5>
              <span className="text-xs font-medium text-stone-500">{selected.english}</span>
            </div>
            <p className="text-sm font-medium text-stone-800">{selected.summary}</p>
            <p className="text-sm text-stone-600 leading-relaxed">{selected.functionDetail}</p>
            <div className="flex items-start gap-2 rounded-lg bg-amber-50/90 border border-amber-200/70 p-2.5 text-xs text-amber-950">
              <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>
                <strong>新手提示：</strong>
                {selected.beginnerTip}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
