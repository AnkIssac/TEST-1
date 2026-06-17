import React, { useId } from 'react';
import { motion } from 'framer-motion';

// ---------------------------------------------------------------------------
// Eight clay characters + the audience ghost, all SVG (crisp at any size via
// viewBox). Each has a feTurbulence clay texture, eyes with personality, and a
// mood-driven mouth. Idle/excited/sad animations come from Framer Motion.
// ---------------------------------------------------------------------------

// Per-character config: intrinsic body color, the body shape, and the face
// anchor (where eyes/mouth sit) + personality hints.
const CHAR = {
  droplet: {
    color: '#4aa3df',
    body: (c, s) => (
      <path d="M50 8 C70 38 80 58 80 72 a30 30 0 1 1 -60 0 C20 58 30 38 50 8 Z" fill={c} stroke={s} strokeWidth="2.5" />
    ),
    face: { cx: 50, cy: 64, spread: 13, eyeR: 7, lookY: 2 }, // sad/tired -> looks down
    personality: 'tired',
  },
  brick: {
    color: '#e8836b',
    body: (c, s) => <rect x="16" y="26" width="68" height="58" rx="12" fill={c} stroke={s} strokeWidth="2.5" />,
    face: { cx: 50, cy: 50, spread: 14, eyeR: 7, lookY: 0 },
    personality: 'buckteeth',
  },
  blob: {
    color: '#a25fd6',
    body: (c, s) => (
      <path d="M50 16 C74 14 86 34 84 54 C82 76 66 88 50 88 C32 88 16 76 16 54 C14 32 28 18 50 16 Z" fill={c} stroke={s} strokeWidth="2.5" />
    ),
    face: { cx: 50, cy: 50, spread: 16, eyeR: 9, lookY: -1 }, // wide curious
    personality: 'curious',
  },
  crescent: {
    color: '#f2c14e',
    body: (c, s) => (
      <path d="M62 12 A40 40 0 1 0 62 88 A30 30 0 1 1 62 12 Z" fill={c} stroke={s} strokeWidth="2.5" />
    ),
    face: { cx: 44, cy: 50, spread: 11, eyeR: 6, lookY: 0 }, // cheerful squint
    personality: 'squint',
  },
  pebble: {
    color: '#5bb567',
    body: (c, s) => (
      <path d="M50 14 L80 32 L74 70 L40 86 L16 58 L24 26 Z" fill={c} stroke={s} strokeWidth="2.5" strokeLinejoin="round" />
    ),
    face: { cx: 49, cy: 50, spread: 13, eyeR: 7, lookY: 0 },
    personality: 'angry',
  },
  wedge: {
    color: '#3fb6ad',
    body: (c, s) => <polygon points="22,82 78,82 64,26 36,26" fill={c} stroke={s} strokeWidth="2.5" strokeLinejoin="round" />,
    face: { cx: 50, cy: 56, spread: 12, eyeR: 6.5, lookY: 0 },
    personality: 'nervous',
  },
  nugget: {
    color: '#e85aa8',
    body: (c, s) => <ellipse cx="50" cy="58" rx="34" ry="28" fill={c} stroke={s} strokeWidth="2.5" />,
    face: { cx: 50, cy: 56, spread: 12, eyeR: 5, lookY: 0 }, // happy dots
    personality: 'dots',
  },
  splat: {
    color: '#f08a3c',
    body: (c, s) => (
      <path d="M48 12 C58 18 60 8 70 16 C76 22 88 20 84 34 C92 42 84 52 88 60 C90 74 76 72 72 82 C62 90 58 80 48 86 C38 92 34 80 24 82 C12 80 18 66 12 58 C6 48 16 40 14 30 C16 18 30 24 36 16 C40 10 42 16 48 12 Z" fill={c} stroke={s} strokeWidth="2.5" strokeLinejoin="round" />
    ),
    face: { cx: 49, cy: 50, spread: 14, eyeR: 8, lookY: -1 }, // surprised
    personality: 'surprised',
  },
  ghost: {
    color: '#b8bcc8',
    body: (c, s) => (
      <path d="M50 14 C32 14 22 30 22 48 L22 84 L32 76 L40 84 L50 76 L60 84 L68 76 L78 84 L78 48 C78 30 68 14 50 14 Z" fill={c} stroke={s} strokeWidth="2.5" opacity="0.92" />
    ),
    face: { cx: 50, cy: 46, spread: 13, eyeR: 7, lookY: 0 },
    personality: 'ghost',
  },
};

function darken(hex, amt = 0.78) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.floor(((n >> 16) & 255) * amt));
  const g = Math.max(0, Math.floor(((n >> 8) & 255) * amt));
  const b = Math.max(0, Math.floor((n & 255) * amt));
  return `rgb(${r},${g},${b})`;
}

// Eyes with mood + personality.
function Eyes({ face, mood, personality }) {
  const { cx, cy, spread, eyeR, lookY } = face;
  const lx = cx - spread;
  const rx = cx + spread;
  const sad = mood === 'sad';
  const excited = mood === 'excited';

  // Squint / dots characters have smaller eyes.
  const r = personality === 'dots' ? eyeR * 0.7 : eyeR;
  const pupilR = Math.max(2, r * 0.5);
  const pupilDy = sad ? r * 0.4 : lookY; // look down when sad

  const eyeShapes = (x) => {
    if (personality === 'squint' && !excited) {
      // cheerful squint: upward arcs
      return <path d={`M${x - r} ${cy} Q ${x} ${cy - r} ${x + r} ${cy}`} stroke="#1a1a1a" strokeWidth="2.6" fill="none" strokeLinecap="round" />;
    }
    if (personality === 'dots' && !excited) {
      return <circle cx={x} cy={cy} r={pupilR + 1} fill="#1a1a1a" />;
    }
    return (
      <g>
        <ellipse cx={x} cy={cy} rx={r} ry={excited ? r * 1.15 : r} fill="#fff" stroke="#1a1a1a" strokeWidth="1.4" />
        <circle cx={x} cy={cy + pupilDy} r={pupilR} fill="#1a1a1a" />
        <circle cx={x - pupilR * 0.4} cy={cy + pupilDy - pupilR * 0.4} r={pupilR * 0.35} fill="#fff" />
        {sad && <path d={`M${x - r} ${cy - r * 0.9} Q ${x} ${cy - r * 1.4} ${x + r} ${cy - r * 0.6}`} stroke="#1a1a1a" strokeWidth="2" fill="none" strokeLinecap="round" />}
      </g>
    );
  };

  // Eyebrows for personality.
  const brows = () => {
    if (excited) return null;
    if (personality === 'angry') {
      return (
        <g stroke="#1a1a1a" strokeWidth="3" strokeLinecap="round">
          <line x1={lx - r} y1={cy - r - 4} x2={lx + r} y2={cy - r + 2} />
          <line x1={rx - r} y1={cy - r + 2} x2={rx + r} y2={cy - r - 4} />
        </g>
      );
    }
    if (personality === 'nervous') {
      return (
        <g stroke="#1a1a1a" strokeWidth="2.4" strokeLinecap="round">
          <line x1={lx - r} y1={cy - r - 2} x2={lx + r} y2={cy - r - 5} />
          <line x1={rx - r} y1={cy - r - 5} x2={rx + r} y2={cy - r - 2} />
        </g>
      );
    }
    return null;
  };

  return (
    <g>
      {eyeShapes(lx)}
      {eyeShapes(rx)}
      {brows()}
    </g>
  );
}

// Mouth with mood + personality.
function Mouth({ face, mood, personality }) {
  const { cx, cy } = face;
  const my = cy + face.eyeR + 12;
  if (mood === 'excited') {
    return <path d={`M${cx - 13} ${my - 2} Q ${cx} ${my + 16} ${cx + 13} ${my - 2} Q ${cx} ${my + 4} ${cx - 13} ${my - 2} Z`} fill="#7a1f2b" stroke="#1a1a1a" strokeWidth="1.5" />;
  }
  if (mood === 'sad') {
    return <path d={`M${cx - 11} ${my + 6} Q ${cx} ${my - 6} ${cx + 11} ${my + 6}`} stroke="#1a1a1a" strokeWidth="3" fill="none" strokeLinecap="round" />;
  }
  if (personality === 'buckteeth') {
    return (
      <g>
        <path d={`M${cx - 12} ${my - 2} Q ${cx} ${my + 10} ${cx + 12} ${my - 2}`} stroke="#1a1a1a" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <rect x={cx - 6} y={my - 1} width="12" height="9" rx="2" fill="#fff" stroke="#1a1a1a" strokeWidth="1.2" />
        <line x1={cx} y1={my - 1} x2={cx} y2={my + 8} stroke="#1a1a1a" strokeWidth="1" />
      </g>
    );
  }
  if (personality === 'tired') {
    return <line x1={cx - 9} y1={my} x2={cx + 9} y2={my} stroke="#1a1a1a" strokeWidth="2.6" strokeLinecap="round" />;
  }
  if (personality === 'surprised') {
    return <ellipse cx={cx} cy={my} rx="6" ry="8" fill="#7a1f2b" stroke="#1a1a1a" strokeWidth="1.6" />;
  }
  // default gentle smile
  return <path d={`M${cx - 11} ${my - 2} Q ${cx} ${my + 9} ${cx + 11} ${my - 2}`} stroke="#1a1a1a" strokeWidth="2.6" fill="none" strokeLinecap="round" />;
}

// Framer Motion animation per mood.
const moodVariants = {
  idle: { y: [0, -3, 0, 3, 0], rotate: [0, 0.5, 0, -0.5, 0], transition: { duration: 2.4, repeat: Infinity, ease: 'easeInOut' } },
  excited: { y: [0, -14, 0, -8, 0], rotate: [0, -8, 8, -4, 0], transition: { duration: 0.7, repeat: Infinity, ease: 'easeInOut' } },
  sad: { y: 4, rotate: -6, transition: { duration: 0.5 } },
};

/**
 * @param {string} type - droplet|brick|blob|crescent|pebble|wedge|nugget|splat|ghost
 * @param {string} mood - idle|excited|sad
 * @param {number} size - px
 * @param {boolean} animate - enable motion (default true)
 */
export default function BlobCharacter({ type = 'blob', mood = 'idle', size = 96, animate = true }) {
  const id = useId().replace(/:/g, '');
  const cfg = CHAR[type] || CHAR.blob;
  const stroke = darken(cfg.color, 0.7);

  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      variants={moodVariants}
      animate={animate ? mood : false}
      style={{ overflow: 'visible' }}
    >
      <defs>
        <filter id={`clay-${id}`} x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.2" />
        </filter>
        <radialGradient id={`shine-${id}`} cx="35%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
          <stop offset="55%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* soft ground shadow */}
      <ellipse cx="50" cy="93" rx="30" ry="6" fill="rgba(0,0,0,0.25)" />

      {/* textured body + clay shine */}
      <g filter={`url(#clay-${id})`}>
        {cfg.body(cfg.color, stroke)}
        {cfg.body('url(#shine-' + id + ')', 'transparent')}
      </g>

      {/* crisp face on top (not displaced) */}
      <Eyes face={cfg.face} mood={mood} personality={cfg.personality} />
      <Mouth face={cfg.face} mood={mood} personality={cfg.personality} />
    </motion.svg>
  );
}

export const CHARACTER_TYPES = Object.keys(CHAR).filter((k) => k !== 'ghost');
export { CHAR };
