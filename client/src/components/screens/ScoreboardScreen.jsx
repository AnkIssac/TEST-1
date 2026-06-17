import React from 'react';
import { motion } from 'framer-motion';
import { useGame } from '../../context/GameContext.jsx';
import BlobCharacter from '../characters/BlobCharacter.jsx';
import { fonts } from '../../gameTheme.js';

// Purple-swirl scoreboard. Entries slide in from the left, staggered. Each
// shows a mini character, name, animated bar, score, and a floating "+N".
export default function ScoreboardScreen() {
  const { payload } = useGame();
  const entries = payload.scoreboard || [];

  return (
    <div className="flex flex-col items-center px-6 pt-2 pb-32 w-full">
      <h2 className="text-white mb-8" style={{ fontFamily: fonts.heading, fontSize: 'clamp(2.5rem,7vw,5rem)', textShadow: '3px 3px 0 #000, 5px 5px 0 rgba(0,0,0,0.3)' }}>
        SCORES
      </h2>

      <div className="w-full max-w-3xl space-y-3">
        {entries.map((p, i) => (
          <motion.div
            key={p.id}
            initial={{ x: -80, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ delay: i * 0.15, type: 'spring', stiffness: 200, damping: 20 }}
            className="relative flex items-center gap-4 rounded-2xl px-4 py-3"
            style={{ background: 'rgba(255,255,255,0.06)', border: '2px solid rgba(255,255,255,0.12)' }}
          >
            <div className="w-10 text-center text-quipgold" style={{ fontFamily: fonts.heading, fontSize: '2rem' }}>
              {p.rank}
            </div>
            <BlobCharacter type={p.avatar} size={48} mood={p.rank === 1 ? 'excited' : 'idle'} animate={p.rank === 1} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-white truncate" style={{ fontFamily: fonts.display, fontSize: '1.3rem' }}>
                  {p.username}
                </span>
                {p.isAudience && <span className="text-xs bg-gray-600 px-2 py-0.5 rounded-full text-gray-200">👥</span>}
                {p.connected === false && <span className="text-xs bg-red-900/60 px-2 py-0.5 rounded-full text-red-200">offline</span>}
              </div>
              <div className="mt-1 h-3 w-full rounded-full overflow-hidden" style={{ background: 'rgba(0,0,0,0.3)' }}>
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: p.color }}
                  initial={{ width: 0 }}
                  animate={{ width: `${p.barPercent}%` }}
                  transition={{ delay: i * 0.15 + 0.2, duration: 0.8, ease: 'easeOut' }}
                />
              </div>
            </div>
            <div className="text-white text-right w-24 tabular-nums" style={{ fontFamily: fonts.display, fontSize: '1.6rem' }}>
              {p.score}
            </div>
            {p.roundPoints > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 0 }}
                animate={{ opacity: [0, 1, 1, 0], y: [-4, -28, -44, -60] }}
                transition={{ duration: 1.6, delay: i * 0.15 + 0.5 }}
                className="absolute right-4 top-1/2 pointer-events-none"
                style={{ fontFamily: fonts.display, color: '#22c55e', textShadow: '1px 1px 0 #000' }}
              >
                +{p.roundPoints}
              </motion.div>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
}
