import React from 'react';

// Color shifts green -> yellow -> red as time runs low.
function timeColor(frac) {
  if (frac > 0.5) return '#22c55e';
  if (frac > 0.25) return '#eab308';
  return '#ef4444';
}

/**
 * Circular depleting ring (host screen).
 */
export function CircularTimer({ secondsRemaining, total, size = 120 }) {
  const safeTotal = total > 0 ? total : 1;
  const frac = Math.max(0, Math.min(1, secondsRemaining / safeTotal));
  const stroke = 10;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - frac); // deplete clockwise
  const color = timeColor(frac);
  const low = secondsRemaining <= 10 && secondsRemaining > 0;

  return (
    <div className={`relative ${low ? 'ring-pulse' : ''}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.12)" strokeWidth={stroke} fill="none" />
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
        className="absolute inset-0 flex items-center justify-center font-display"
        style={{ color, fontSize: size * 0.34 }}
      >
        {Math.max(0, secondsRemaining)}
      </div>
    </div>
  );
}

/**
 * Horizontal depleting bar (player screen, across the top).
 */
export function BarTimer({ secondsRemaining, total }) {
  const safeTotal = total > 0 ? total : 1;
  const frac = Math.max(0, Math.min(1, secondsRemaining / safeTotal));
  const color = timeColor(frac);
  return (
    <div className="w-full">
      <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
        <div
          className="h-full rounded-full"
          style={{
            width: `${frac * 100}%`,
            backgroundColor: color,
            transition: 'width 1s linear, background-color 0.5s linear',
          }}
        />
      </div>
      <div className="mt-1 text-center text-sm font-semibold" style={{ color }}>
        {Math.max(0, secondsRemaining)}s
      </div>
    </div>
  );
}

export default CircularTimer;
