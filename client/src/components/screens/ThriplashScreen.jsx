import React from 'react';
import { motion } from 'framer-motion';
import { useGame } from '../../context/GameContext.jsx';
import BlobCharacter from '../characters/BlobCharacter.jsx';
import { fonts } from '../../gameTheme.js';

const clayShadow = '3px 3px 0 #000, 6px 6px 0 rgba(0,0,0,0.4)';

// Round 3 announcement: "THRIPLASH!" in red/gold with a shake.
export default function ThriplashScreen() {
  const { players } = useGame();
  const active = players.filter((p) => !p.isAudience);

  return (
    <div className="relative flex flex-col items-center justify-center text-center px-6" style={{ minHeight: '70vh' }}>
      <motion.h1
        initial={{ scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1, x: [0, -8, 8, -6, 6, 0], rotate: [0, -2, 2, -1, 1, 0] }}
        transition={{ scale: { type: 'spring', stiffness: 220, damping: 12 }, x: { duration: 0.6, repeat: Infinity, repeatDelay: 0.6 }, rotate: { duration: 0.6, repeat: Infinity, repeatDelay: 0.6 } }}
        className="leading-none"
        style={{ fontFamily: fonts.heading, fontSize: 'clamp(3.5rem, 15vw, 11rem)', color: '#ef4444', textShadow: `0 0 25px rgba(255,210,63,0.8), ${clayShadow}` }}
      >
        THRIPLASH!
      </motion.h1>
      <motion.p
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="mt-4 text-2xl"
        style={{ fontFamily: fonts.display, color: '#ffd23f' }}
      >
        Everyone answers all 3 prompts — double the points!
      </motion.p>

      <div className="relative w-full h-32 mt-10 overflow-hidden">
        {active.map((p, i) => (
          <motion.div
            key={p.id}
            className="absolute bottom-0"
            initial={{ x: '110vw' }}
            animate={{ x: '-20vw' }}
            transition={{ duration: 5.5, delay: i * 0.4, repeat: Infinity, ease: 'linear' }}
          >
            <BlobCharacter type={p.avatar} size={92} mood="excited" />
          </motion.div>
        ))}
      </div>
    </div>
  );
}
