import React, { useId, useState, useEffect } from 'react';
import { motion } from 'framer-motion';

// ---------------------------------------------------------------------------
// Eight clay characters + an audience ghost, drawn as SVG with volumetric
// shading (radial gradients for body volume, a glossy highlight, a soft ground
// shadow, and big "popping" googly eyes) so they read as 3D clay. Crisp at any
// size via viewBox. Idle / excited / sad animations come from Framer Motion.
// ---------------------------------------------------------------------------

// Per-character config: intrinsic body color, body shape, face anchor + traits.
const CHAR = {
  droplet: {
    color: '#3f95d8',
    body: (fill, stroke) => (
      <path d="M50 8 C70 38 80 58 80 72 a30 30 0 1 1 -60 0 C20 58 30 38 50 8 Z" fill={fill} stroke={stroke} strokeWidth="2" />
    ),
    face: { cx: 50, cy: 64, spread: 14, eyeR: 9, lookY: 3 },
    personality: 'tired',
  },
  brick: {
    color: '#e8745c',
    body: (fill, stroke) => <rect x="15" y="24" width="70" height="60" rx="14" fill={fill} stroke={stroke} strokeWidth="2" />,
    face: { cx: 50, cy: 48, spread: 15, eyeR: 10, lookY: 0 },
    personality: 'buckteeth',
  },
  blob: {
    color: '#9b54d3',
    body: (fill, stroke) => (
      <path d="M50 14 C76 12 88 34 86 55 C84 78 67 90 50 90 C33 90 16 78 16 55 C14 32 30 16 50 14 Z" fill={fill} stroke={stroke} strokeWidth="2" />
    ),
    face: { cx: 50, cy: 48, spread: 17, eyeR: 12, lookY: -1 },
    personality: 'curious',
  },
  crescent: {
    color: '#f2bd45',
    body: (fill, stroke) => (
      <path d="M62 10 A42 42 0 1 0 62 90 A31 31 0 1 1 62 10 Z" fill={fill} stroke={stroke} strokeWidth="2" />
    ),
    face: { cx: 45, cy: 50, spread: 12, eyeR: 9, lookY: 0 },
    personality: 'cheery',
  },
  pebble: {
    color: '#54b061',
    body: (fill, stroke) => (
      <path d="M50 12 L82 32 L75 72 L40 88 L14 58 L23 25 Z" fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
    ),
    face: { cx: 49, cy: 50, spread: 14, eyeR: 10, lookY: 0 },
    personality: 'angry',
  },
  wedge: {
    color: '#34b3aa',
    body: (fill, stroke) => <polygon points="20,84 80,84 65,24 35,24" fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />,
    face: { cx: 50, cy: 56, spread: 13, eyeR: 9, lookY: 0 },
    personality: 'nervous',
  },
  nugget: {
    color: '#e652a4',
    body: (fill, stroke) => <ellipse cx="50" cy="58" rx="36" ry="30" fill={fill} stroke={stroke} strokeWidth="2" />,
    face: { cx: 50, cy: 54, spread: 13, eyeR: 9, lookY: 0 },
    personality: 'happy',
  },
  splat: {
    color: '#f0863a',
    body: (fill, stroke) => (
      <path d="M48 10 C58 16 62 6 71 14 C78 20 90 18 85 33 C93 41 84 52 89 61 C91 76 76 73 71 84 C61 92 57 81 47 87 C37 93 33 80 23 83 C11 81 17 65 11 57 C5 47 16 39 13 29 C16 17 31 23 37 15 C41 9 42 15 48 10 Z" fill={fill} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
    ),
    face: { cx: 49, cy: 49, spread: 15, eyeR: 11, lookY: -1 },
    personality: 'surprised',
  },
  ghost: {
    color: '#c2c6d2',
    body: (fill, stroke) => (
      <path d="M50 12 C31 12 21 29 21 48 L21 86 L31 77 L40 86 L50 77 L60 86 L69 77 L79 86 L79 48 C79 29 69 12 50 12 Z" fill={fill} stroke={stroke} strokeWidth="2" opacity="0.9" />
    ),
    face: { cx: 50, cy: 46, spread: 14, eyeR: 9, lookY: 0 },
    personality: 'ghost',
  },
};

function toRGB(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function lighten(hex, f) {
  const [r, g, b] = toRGB(hex);
  return `rgb(${Math.round(r + (255 - r) * f)},${Math.round(g + (255 - g) * f)},${Math.round(b + (255 - b) * f)})`;
}
function darken(hex, f) {
  const [r, g, b] = toRGB(hex);
  return `rgb(${Math.round(r * f)},${Math.round(g * f)},${Math.round(b * f)})`;
}

// Big popping googly eye (white sphere + pupil + glint + soft socket shadow).
function Eye({ x, y, r, look, mood, personality, gradId, blink }) {
  const sad = mood === 'sad';
  const pupilR = r * 0.52;
  const pdy = sad ? r * 0.45 : look;
  if (blink) {
    // closed eye: a quick happy curved line
    return <path d={`M${x - r} ${y} Q ${x} ${y + r * 0.5} ${x + r} ${y}`} stroke="#15151c" strokeWidth="2.6" fill="none" strokeLinecap="round" />;
  }
  return (
    <g>
      <ellipse cx={x} cy={y + r * 0.85} rx={r * 0.95} ry={r * 0.4} fill="rgba(0,0,0,0.18)" />
      <circle cx={x} cy={y} r={r} fill={`url(#${gradId})`} stroke="rgba(0,0,0,0.25)" strokeWidth="0.8" />
      <circle cx={x} cy={y + pdy} r={pupilR} fill="#15151c" />
      <circle cx={x - pupilR * 0.35} cy={y + pdy - pupilR * 0.4} r={pupilR * 0.38} fill="#fff" />
      {(personality === 'tired' || sad) && (
        <path d={`M${x - r} ${y - r * 0.2} Q ${x} ${y - r * 0.9} ${x + r} ${y - r * 0.2}`} stroke="#15151c" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.85" />
      )}
    </g>
  );
}

function Brows({ face, personality, mood }) {
  if (mood === 'excited') return null;
  const { cx, cy, spread, eyeR } = face;
  const lx = cx - spread;
  const rx = cx + spread;
  const yy = cy - eyeR - 3;
  if (personality === 'angry') {
    return (
      <g stroke="#15151c" strokeWidth="3.4" strokeLinecap="round">
        <line x1={lx - eyeR} y1={yy - 4} x2={lx + eyeR} y2={yy + 3} />
        <line x1={rx - eyeR} y1={yy + 3} x2={rx + eyeR} y2={yy - 4} />
      </g>
    );
  }
  if (personality === 'nervous') {
    return (
      <g stroke="#15151c" strokeWidth="2.6" strokeLinecap="round">
        <line x1={lx - eyeR} y1={yy} x2={lx + eyeR} y2={yy - 5} />
        <line x1={rx - eyeR} y1={yy - 5} x2={rx + eyeR} y2={yy} />
      </g>
    );
  }
  return null;
}

function Mouth({ face, mood, personality }) {
  const { cx, cy, eyeR } = face;
  const my = cy + eyeR + 13;
  if (mood === 'excited' || personality === 'happy') {
    // big open laughing mouth (dark interior + tongue)
    return (
      <g>
        <path d={`M${cx - 16} ${my - 4} Q ${cx} ${my - 14} ${cx + 16} ${my - 4} Q ${cx + 12} ${my + 18} ${cx} ${my + 20} Q ${cx - 12} ${my + 18} ${cx - 16} ${my - 4} Z`} fill="#6e1326" stroke="#15151c" strokeWidth="2" />
        <path d={`M${cx - 9} ${my + 10} Q ${cx} ${my + 24} ${cx + 9} ${my + 10} Z`} fill="#e8627a" />
        <path d={`M${cx - 16} ${my - 4} Q ${cx} ${my + 2} ${cx + 16} ${my - 4}`} fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
      </g>
    );
  }
  if (personality === 'buckteeth') {
    return (
      <g>
        <path d={`M${cx - 14} ${my - 2} Q ${cx} ${my + 12} ${cx + 14} ${my - 2}`} stroke="#15151c" strokeWidth="2.8" fill="none" strokeLinecap="round" />
        <rect x={cx - 7} y={my - 1} width="14" height="11" rx="2.5" fill="#fff" stroke="#15151c" strokeWidth="1.4" />
        <line x1={cx} y1={my - 1} x2={cx} y2={my + 10} stroke="#15151c" strokeWidth="1.2" />
      </g>
    );
  }
  if (mood === 'sad') {
    return <path d={`M${cx - 13} ${my + 7} Q ${cx} ${my - 7} ${cx + 13} ${my + 7}`} stroke="#15151c" strokeWidth="3.2" fill="none" strokeLinecap="round" />;
  }
  if (personality === 'tired') {
    return <line x1={cx - 10} y1={my} x2={cx + 10} y2={my} stroke="#15151c" strokeWidth="3" strokeLinecap="round" />;
  }
  if (personality === 'surprised') {
    return <ellipse cx={cx} cy={my} rx="7" ry="9" fill="#6e1326" stroke="#15151c" strokeWidth="2" />;
  }
  return <path d={`M${cx - 13} ${my - 2} Q ${cx} ${my + 11} ${cx + 13} ${my - 2}`} stroke="#15151c" strokeWidth="3" fill="none" strokeLinecap="round" />;
}

const moodVariants = {
  idle: { y: [0, -3, 0, 3, 0], rotate: [0, 0.6, 0, -0.6, 0], transition: { duration: 2.6, repeat: Infinity, ease: 'easeInOut' } },
  excited: { y: [0, -16, 0, -9, 0], rotate: [0, -9, 9, -5, 0], scale: [1, 1.05, 1], transition: { duration: 0.7, repeat: Infinity, ease: 'easeInOut' } },
  sad: { y: 5, rotate: -7, transition: { duration: 0.5 } },
};

/**
 * @param {string} type droplet|brick|blob|crescent|pebble|wedge|nugget|splat|ghost
 * @param {string} mood idle|excited|sad
 * @param {number} size px
 * @param {boolean} animate enable motion
 */
export default function BlobCharacter({ type = 'blob', mood = 'idle', size = 96, animate = true }) {
  const uid = useId().replace(/:/g, '');
  const cfg = CHAR[type] || CHAR.blob;
  const c = cfg.color;
  const stroke = darken(c, 0.5);

  // Occasional blink brings the characters to life (only when animated).
  const [blink, setBlink] = useState(false);
  useEffect(() => {
    if (!animate) return undefined;
    let mounted = true;
    let t;
    const loop = () => {
      t = setTimeout(() => {
        if (!mounted) return;
        setBlink(true);
        setTimeout(() => mounted && setBlink(false), 130);
        loop();
      }, 2200 + Math.random() * 3600);
    };
    loop();
    return () => {
      mounted = false;
      clearTimeout(t);
    };
  }, [animate]);

  return (
    <motion.svg width={size} height={size} viewBox="0 0 100 104" variants={moodVariants} animate={animate ? mood : false} style={{ overflow: 'visible', filter: 'drop-shadow(0 6px 5px rgba(0,0,0,0.32))' }}>
      <defs>
        <radialGradient id={`body-${uid}`} cx="36%" cy="26%" r="78%">
          <stop offset="0%" stopColor={lighten(c, 0.5)} />
          <stop offset="50%" stopColor={c} />
          <stop offset="100%" stopColor={darken(c, 0.62)} />
        </radialGradient>
        <radialGradient id={`eye-${uid}`} cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="75%" stopColor="#f2f2f5" />
          <stop offset="100%" stopColor="#d6d8e0" />
        </radialGradient>
        <radialGradient id={`gloss-${uid}`} cx="34%" cy="22%" r="42%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <filter id={`clay-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="5" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" />
        </filter>
      </defs>

      {/* ground shadow */}
      <ellipse cx="50" cy="97" rx="33" ry="6.5" fill="rgba(0,0,0,0.28)" />

      {/* textured, shaded body + gloss highlight */}
      <g filter={`url(#clay-${uid})`}>
        {cfg.body(`url(#body-${uid})`, stroke)}
        {cfg.body(`url(#gloss-${uid})`, 'transparent')}
      </g>

      {/* crisp face on top */}
      <Brows face={cfg.face} personality={cfg.personality} mood={mood} />
      <Eye x={cfg.face.cx - cfg.face.spread} y={cfg.face.cy} r={cfg.face.eyeR} look={cfg.face.lookY} mood={mood} personality={cfg.personality} gradId={`eye-${uid}`} blink={blink} />
      <Eye x={cfg.face.cx + cfg.face.spread} y={cfg.face.cy} r={cfg.face.eyeR} look={cfg.face.lookY} mood={mood} personality={cfg.personality} gradId={`eye-${uid}`} blink={blink} />
      <Mouth face={cfg.face} mood={mood} personality={cfg.personality} />
    </motion.svg>
  );
}

export const CHARACTER_TYPES = Object.keys(CHAR).filter((k) => k !== 'ghost');
export { CHAR };
