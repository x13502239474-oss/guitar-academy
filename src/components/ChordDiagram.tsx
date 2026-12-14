import React from 'react';
import type { ChordDef } from '../types';

interface ChordDiagramProps {
  chord: ChordDef;
  size?: 'sm' | 'md' | 'lg';
  dark?: boolean;
  showTitle?: boolean;
}

/**
 * Standard vertical guitar chord diagram SVG.
 * Leftmost line = String 6 (thickest, E2), Rightmost line = String 1 (thinnest, E4).
 */
export const ChordDiagram: React.FC<ChordDiagramProps> = ({
  chord,
  size = 'md',
  dark = false,
  showTitle = true,
}) => {
  const dims =
    size === 'sm'
      ? { w: 108, h: 126 }
      : size === 'lg'
        ? { w: 196, h: 222 }
        : { w: 146, h: 168 };

  // ViewBox coordinate system (160 x 186)
  const padLeft = 28;
  const padTop = showTitle ? 42 : 24;
  const gridW = 104;
  const gridH = 116;
  const numFrets = 5;
  const colStep = gridW / 5; // 6 strings -> 5 intervals
  const rowStep = gridH / numFrets;

  const ink = dark ? '#F5F5F4' : '#1C1917';
  const gridLine = dark ? 'rgba(245,245,244,0.22)' : 'rgba(28,25,23,0.18)';
  const stringLine = dark ? 'rgba(245,245,244,0.45)' : 'rgba(28,25,23,0.45)';
  const accent = dark ? '#38BDF8' : '#B45309';
  const mutedColor = dark ? '#A8A29E' : '#78716C';

  // Determine display base fret if chord has higher frets
  const positiveFrets = chord.frets.filter((f) => f > 0);
  const maxFret = positiveFrets.length > 0 ? Math.max(...positiveFrets) : 4;
  const displayBase = maxFret > 5 ? Math.min(...positiveFrets) : chord.baseFret;

  return (
    <svg
      width={dims.w}
      height={dims.h}
      viewBox="0 0 160 186"
      className="select-none shrink-0"
      aria-label={`${chord.name} 和弦指法图`}
    >
      {showTitle && (
        <text
          x="80"
          y="20"
          textAnchor="middle"
          fill={ink}
          fontSize="18"
          fontWeight="700"
          fontFamily="system-ui, sans-serif"
        >
          {chord.name}
        </text>
      )}

      {/* Nut or base fret indicator */}
      {displayBase === 1 ? (
        <rect
          x={padLeft - 1}
          y={padTop - 3}
          width={gridW + 2}
          height={4.5}
          rx={1.5}
          fill={ink}
        />
      ) : (
        <text
          x={padLeft - 8}
          y={padTop + rowStep * 0.65}
          textAnchor="end"
          fill={mutedColor}
          fontSize="11"
          fontWeight="700"
        >
          {displayBase}品
        </text>
      )}

      {/* Horizontal fret lines */}
      {Array.from({ length: numFrets + 1 }).map((_, idx) => (
        <line
          key={`fret-${idx}`}
          x1={padLeft}
          y1={padTop + idx * rowStep}
          x2={padLeft + gridW}
          y2={padTop + idx * rowStep}
          stroke={gridLine}
          strokeWidth={idx === 0 ? 1.5 : 1.1}
        />
      ))}

      {/* Vertical string lines (String 6 thickest on left -> String 1 thinnest on right) */}
      {Array.from({ length: 6 }).map((_, idx) => {
        const x = padLeft + idx * colStep;
        const thickness = 2.0 - idx * 0.22;
        return (
          <line
            key={`str-${idx}`}
            x1={x}
            y1={padTop}
            x2={x}
            y2={padTop + gridH}
            stroke={stringLine}
            strokeWidth={thickness}
          />
        );
      })}

      {/* Open (O) & Muted (X) markers above nut */}
      {chord.frets.map((fret, idx) => {
        const x = padLeft + idx * colStep;
        const y = padTop - 11;
        if (fret === -1) {
          return (
            <g key={`mute-${idx}`} stroke={mutedColor} strokeWidth="1.7" strokeLinecap="round">
              <line x1={x - 3.6} y1={y - 3.6} x2={x + 3.6} y2={y + 3.6} />
              <line x1={x + 3.6} y1={y - 3.6} x2={x - 3.6} y2={y + 3.6} />
            </g>
          );
        }
        if (fret === 0) {
          return (
            <circle
              key={`open-${idx}`}
              cx={x}
              cy={y}
              r={4.2}
              fill="none"
              stroke={accent}
              strokeWidth="1.7"
            />
          );
        }
        return null;
      })}

      {/* Barre bars */}
      {chord.barres?.map((barre, bIdx) => {
        const relFret = barre.fret - displayBase + 1;
        if (relFret < 1 || relFret > numFrets) return null;
        // fromString 6 -> index 0; toString 1 -> index 5
        const startIdx = 6 - barre.fromString;
        const endIdx = 6 - barre.toString;
        const x1 = padLeft + Math.min(startIdx, endIdx) * colStep;
        const x2 = padLeft + Math.max(startIdx, endIdx) * colStep;
        const cy = padTop + (relFret - 0.5) * rowStep;
        return (
          <g key={`barre-${bIdx}`}>
            <rect
              x={x1 - 7}
              y={cy - 7}
              width={x2 - x1 + 14}
              height={14}
              rx={7}
              fill={accent}
            />
            <text
              x={(x1 + x2) / 2}
              y={cy + 3.8}
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="10"
              fontWeight="700"
            >
              {barre.finger}
            </text>
          </g>
        );
      })}

      {/* Individual finger dots */}
      {chord.frets.map((fret, idx) => {
        if (fret <= 0) return null;
        const relFret = fret - displayBase + 1;
        if (relFret < 1 || relFret > numFrets) return null;
        const stringNum = 6 - idx;
        // Skip dots covered by barre on the exact same fret & finger
        const isCoveredByBarre = chord.barres?.some(
          (b) =>
            b.fret === fret &&
            b.finger === chord.fingers[idx] &&
            stringNum <= b.fromString &&
            stringNum >= b.toString
        );
        if (isCoveredByBarre) return null;

        const cx = padLeft + idx * colStep;
        const cy = padTop + (relFret - 0.5) * rowStep;
        const finger = chord.fingers[idx];
        return (
          <g key={`dot-${idx}`}>
            <circle cx={cx} cy={cy} r={8.2} fill={ink} />
            {finger > 0 && (
              <text
                x={cx}
                y={cy + 3.5}
                textAnchor="middle"
                fill={dark ? '#111318' : '#FFFFFF'}
                fontSize="10"
                fontWeight="700"
              >
                {finger}
              </text>
            )}
          </g>
        );
      })}

      {/* String numbers along bottom (6 -> 1) */}
      {[6, 5, 4, 3, 2, 1].map((sNum, idx) => (
        <text
          key={`slabel-${sNum}`}
          x={padLeft + idx * colStep}
          y={padTop + gridH + 15}
          textAnchor="middle"
          fill={mutedColor}
          fontSize="9.5"
          fontWeight="600"
        >
          {sNum}
        </text>
      ))}
    </svg>
  );
};
