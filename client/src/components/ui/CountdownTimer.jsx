import React from 'react';
import { fonts } from '../../gameTheme.js';

// Color shifts green -> yellow -> red as time runs low.
function timeColor(frac) {
  if (frac > 0.5) return '#22c55e';
  if (frac > 0.25) return '#eab308';
  return '#ef4444';
}

// SVG ring that depletes clockwise (stroke-dashoffset).
export function CountdownTimer({ secondsRemaining, total, size = 110 }) {
  const safeTotal = total > 0 ? total : 1;
  const frac = Math.max(0, Math.min(1, secondsRemaining / safeTotal));
  const stroke = 11;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - frac);
  const color = timeColor(frac);
  const low = secondsRemaining <= 10 && secondsRemaining > 0;

  return (
    <div className={`relative ${low ? 'ring-pulse' : ''}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(0,0,0,0.3)" strokeWidth={stroke + 4} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.15)" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.5s linear' }}
        />
      </svg>
      <div
        className="absolute inset-0 flex items-center justify-center"
        style={{ color, fontFamily: fonts.display, fontSize: size * 0.36 }}
      >
        {Math.max(0, secondsRemaining)}
      </div>
    </div>
  );
}

// Horizontal depleting bar (player screen).
export function BarTimer({ secondsRemaining, total }) {
  const safeTotal = total > 0 ? total : 1;
  const frac = Math.max(0, Math.min(1, secondsRemaining / safeTotal));
  const color = timeColor(frac);
  return (
    <div className="w-full">
      <div className="h-3 w-full rounded-full overflow-hidden" style={{ background: 'rgba(0,0,0,0.3)' }}>
        <div
          className="h-full rounded-full"
          style={{ width: `${frac * 100}%`, backgroundColor: color, transition: 'width 1s linear, background-color 0.5s linear' }}
        />
      </div>
      <div className="mt-1 text-center" style={{ color, fontFamily: fonts.display }}>
        {Math.max(0, secondsRemaining)}s
      </div>
    </div>
  );
}

export default CountdownTimer;
