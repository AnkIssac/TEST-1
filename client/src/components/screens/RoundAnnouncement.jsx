import React from 'react';
import { motion } from 'framer-motion';
import { useGame } from '../../context/GameContext.jsx';
import BlobCharacter from '../characters/BlobCharacter.jsx';
import { fonts } from '../../gameTheme.js';

const clayShadow = '3px 3px 0 #000, 6px 6px 0 rgba(0,0,0,0.35)';

// Rounds 1 & 2 announcement: giant "ROUND X / OF 3" + a parade of characters
// marching left-to-right. (Server auto-advances after ~4s.)
export default function RoundAnnouncement() {
  const { players, payload } = useGame();
  const active = players.filter((p) => !p.isAudience);

  return (
    <div className="relative flex flex-col items-center justify-center text-center px-6" style={{ minHeight: '70vh' }}>
      <motion.h1
        initial={{ scale: 0.3, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 14 }}
        className="text-white leading-none"
        style={{ fontFamily: fonts.heading, fontSize: 'clamp(4rem, 16vw, 12rem)', textShadow: clayShadow }}
      >
        ROUND {payload.round}
      </motion.h1>
      <motion.div
        initial={{ y: 30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="text-quipgold"
        style={{ fontFamily: fonts.heading, fontSize: 'clamp(2rem, 6vw, 4rem)', textShadow: clayShadow }}
      >
        OF 3
      </motion.div>

      {/* Character parade */}
      <div className="relative w-full h-32 mt-10 overflow-hidden">
        {active.map((p, i) => (
          <motion.div
            key={p.id}
            className="absolute bottom-0"
            initial={{ x: '-20vw' }}
            animate={{ x: '110vw' }}
            transition={{ duration: 6, delay: i * 0.5, repeat: Infinity, ease: 'linear' }}
          >
            <BlobCharacter type={p.avatar} size={90} mood="excited" />
          </motion.div>
        ))}
      </div>
    </div>
  );
}
