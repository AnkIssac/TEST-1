import React, { useMemo } from 'react';

// Full-viewport animated organic background. No flat colors: a layered radial
// base + a slowly-rotating SVG swirl/starburst layer (60s loop via the
// `swirl-rotate` keyframe in index.html). `prefers-reduced-motion` disables
// the rotation.
export default function SwirlyBackground({ variant, children, className = '' }) {
  const v = variant;
  const reduce =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const base = useMemo(
    () => ({
      background: `radial-gradient(circle at 30% 25%, ${v.swirl1} 0%, ${v.base} 55%), radial-gradient(circle at 75% 80%, ${v.swirl2}55 0%, ${v.base} 60%), ${v.base}`,
    }),
    [v]
  );

  return (
    <div className={`relative min-h-screen w-full overflow-hidden ${className}`} style={base}>
      {/* Far parallax layer — larger, slower, dim, counter-rotating for depth */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2"
        style={{
          width: '300vmax',
          height: '300vmax',
          transform: 'translate(-50%, -50%)',
          transformOrigin: 'center center',
          animation: reduce ? 'none' : 'swirl-rotate 110s linear infinite reverse',
          opacity: 0.28,
          filter: 'blur(2px)',
        }}
      >
        <Pattern v={v} />
      </div>
      {/* Near rotating pattern layer */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2"
        style={{
          width: '220vmax',
          height: '220vmax',
          transform: 'translate(-50%, -50%)',
          transformOrigin: 'center center',
          animation: reduce ? 'none' : 'swirl-rotate 60s linear infinite',
          opacity: 0.5,
        }}
      >
        <Pattern v={v} />
      </div>
      {/* Center depth glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: `radial-gradient(circle at 50% 42%, ${v.swirl2}44 0%, transparent 38%)` }}
      />
      {/* Vignette for depth */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: 'radial-gradient(circle at center, transparent 42%, rgba(0,0,0,0.5) 100%)' }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

function Pattern({ v }) {
  if (v.pattern === 'starburst') {
    const rays = Array.from({ length: 36 });
    return (
      <svg viewBox="0 0 100 100" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
        {rays.map((_, i) => {
          const a = (Math.PI * 2 * i) / rays.length;
          const x = 50 + Math.cos(a) * 80;
          const y = 50 + Math.sin(a) * 80;
          return (
            <line key={i} x1="50" y1="50" x2={x} y2={y} stroke={i % 2 ? v.swirl1 : v.swirl2} strokeWidth={i % 2 ? 2.2 : 1.2} opacity="0.7" />
          );
        })}
      </svg>
    );
  }
  if (v.pattern === 'soft') {
    const blobs = Array.from({ length: 8 });
    return (
      <svg viewBox="0 0 100 100" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
        {blobs.map((_, i) => {
          const a = (Math.PI * 2 * i) / blobs.length;
          return <circle key={i} cx={50 + Math.cos(a) * 28} cy={50 + Math.sin(a) * 28} r={22} fill={i % 2 ? v.swirl1 : v.swirl2} opacity="0.35" />;
        })}
      </svg>
    );
  }
  // swirl: concentric rotating-feel ovals
  const rings = Array.from({ length: 14 });
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
      {rings.map((_, i) => {
        const r = 4 + i * 3.4;
        return (
          <ellipse
            key={i}
            cx="50"
            cy="50"
            rx={r}
            ry={r * 0.78}
            fill="none"
            stroke={i % 2 ? v.swirl1 : v.swirl2}
            strokeWidth="1.6"
            opacity="0.6"
            transform={`rotate(${i * 12} 50 50)`}
          />
        );
      })}
    </svg>
  );
}
