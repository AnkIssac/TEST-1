import React from 'react';
import { motion } from 'framer-motion';
import { fonts } from '../../gameTheme.js';

// Deep extrusion shadow (stacked offsets) so letters look like chunky 3D clay.
function extrusion(depth = 8, dark = 'rgba(0,0,0,0.85)') {
  const layers = [];
  for (let i = 1; i <= depth; i++) layers.push(`${i}px ${i}px 0 ${dark}`);
  layers.push('0 0 2px rgba(0,0,0,0.6)');
  return layers.join(', ');
}

/**
 * Arched, extruded clay word. Letters fan out along an arc; the left half and
 * right half can be colored differently (e.g. QUIP orange / LASH purple).
 */
export default function ClayTitle({
  text = 'QUIPLASH',
  leftColor = '#f97316',
  rightColor = '#a855f7',
  split = null, // index where the right color starts; defaults to half
  size = 'clamp(3.5rem, 11vw, 9rem)',
  arch = 0.9, // letter vertical spread (arch strength)
  fan = 4, // per-letter rotation degrees
  depth = 8,
}) {
  const letters = text.split('');
  const n = letters.length;
  const mid = (n - 1) / 2;
  const cut = split == null ? Math.ceil(n / 2) : split;

  return (
    <motion.div
      initial={{ scale: 0.4, opacity: 0, y: -20, rotateX: 35 }}
      animate={{ scale: 1, opacity: 1, y: 0, rotateX: 12 }}
      transition={{ type: 'spring', stiffness: 220, damping: 13 }}
      className="flex justify-center items-end leading-none select-none"
      style={{ fontFamily: fonts.heading, fontSize: size, transformPerspective: 700 }}
    >
      {letters.map((ch, i) => {
        const d = i - mid;
        const rot = d * fan;
        const lift = d * d * arch; // edges sit lower -> arch up in the middle
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              transform: `translateY(${lift}px) rotate(${rot}deg)`,
              color: i < cut ? leftColor : rightColor,
              textShadow: extrusion(depth),
              padding: '0 0.01em',
            }}
          >
            {ch}
          </span>
        );
      })}
    </motion.div>
  );
}
