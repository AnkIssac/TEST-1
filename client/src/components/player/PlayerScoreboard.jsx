import React from 'react';
import { motion } from 'framer-motion';
import { useGame } from '../../context/GameContext.jsx';
import CharacterAvatar from '../characters/CharacterAvatar.jsx';
import { fonts } from '../../gameTheme.js';

// Player's personal scoreboard view: their rank, score, and points this round.
export default function PlayerScoreboard() {
  const { me, payload } = useGame();
  const board = payload.scoreboard || [];
  const mine = board.find((p) => p.id === me.playerId);

  if (!mine) {
    return (
      <div className="flex flex-col items-center justify-center text-center px-6 py-16">
        <p className="text-white/70" style={{ fontFamily: fonts.display }}>Scores updating…</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center text-center px-6 py-12">
      <div className="text-white/60 mb-1" style={{ fontFamily: fonts.display }}>After Round {payload.round}</div>
      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 280, damping: 13 }} className="text-quipgold" style={{ fontFamily: fonts.heading, fontSize: '4rem' }}>
        #{mine.rank}
      </motion.div>
      <CharacterAvatar avatar={mine.avatar} color={mine.color} size={110} mood={mine.rank === 1 ? 'excited' : 'idle'} />
      <div className="text-white mt-3" style={{ fontFamily: fonts.display, fontSize: '1.8rem' }}>{mine.score} pts</div>
      {mine.roundPoints > 0 && <div className="text-green-300 mt-1" style={{ fontFamily: fonts.display }}>+{mine.roundPoints} this round</div>}
      <p className="text-white/50 mt-6" style={{ fontFamily: fonts.body }}>Full standings on the big screen.</p>
    </div>
  );
}
