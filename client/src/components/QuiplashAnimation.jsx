import React from 'react';
import { motion } from 'framer-motion';

// Full-screen QUIPLASH! flash: gold burst, giant springy text, and a quick
// screen shake for impact (paired with the whip-crack sound).
export default function QuiplashAnimation({ text = 'QUIPLASH!' }) {
  const rays = Array.from({ length: 24 });
  return (
    <motion.div
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
      initial={{ x: 0, y: 0 }}
      animate={{ x: [0, -16, 14, -10, 8, -4, 0], y: [0, 10, -8, 6, -4, 2, 0] }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
    >
      {/* gold flash backdrop */}
      <div className="absolute inset-0 animate-flash-bg" />
      {/* radiating rays */}
      <div className="absolute inset-0 flex items-center justify-center">
        {rays.map((_, i) => (
          <span
            key={i}
            className="starburst-ray absolute top-1/2 left-1/2 text-quipgold"
            style={{ '--rot': `${(360 / rays.length) * i}deg`, fontSize: i % 2 ? '3rem' : '2rem' }}
          >
            ★
          </span>
        ))}
      </div>
      {/* giant springy text */}
      <motion.h1
        className="font-display text-quipgold text-center leading-none"
        initial={{ scale: 0.2, rotate: -10, opacity: 0 }}
        animate={{ scale: [0.2, 1.3, 1, 1.08, 1], rotate: [-10, 4, -2, 1, 0], opacity: [0, 1, 1, 1, 1] }}
        transition={{ duration: 1.1, ease: 'easeOut', times: [0, 0.25, 0.5, 0.75, 1] }}
        style={{
          fontSize: 'min(24vw, 13rem)',
          textShadow: '0 0 40px rgba(255,210,63,0.95), 4px 4px 0 rgba(0,0,0,0.4), 8px 8px 0 rgba(0,0,0,0.25)',
          WebkitTextStroke: '4px rgba(0,0,0,0.3)',
        }}
      >
        {text}
      </motion.h1>
    </motion.div>
  );
}
