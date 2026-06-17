import React from 'react';
import { motion } from 'framer-motion';
import { useGame } from '../../context/GameContext.jsx';
import CharacterAvatar from '../characters/CharacterAvatar.jsx';
import { fonts } from '../../gameTheme.js';

// Player reaction after a prompt's votes are revealed.
export default function ResultsReaction() {
  const { me, payload } = useGame();
  const r = payload?.results;
  if (!r) return null;

  const mine = r.breakdown.find((b) => b.optionId === me.playerId);
  const maxVotes = Math.max(0, ...r.breakdown.map((b) => b.votes));

  // Spectator (not an author of this prompt, or audience).
  if (!mine) {
    const top = r.breakdown[0];
    return (
      <div className="flex flex-col items-center text-center px-6 py-16">
        <div className="text-5xl mb-3">🗳️</div>
        <p className="text-white/80 text-lg mb-4" style={{ fontFamily: fonts.display }}>Votes are in!</p>
        {top && (
          <div className="rounded-2xl px-4 py-3" style={{ background: 'rgba(0,0,0,0.3)' }}>
            <div className="text-quipgold" style={{ fontFamily: fonts.display }}>{top.percent}% — {top.authorName}</div>
            <div className="text-white/80 italic mt-1" style={{ fontFamily: fonts.body }}>{top.text}</div>
          </div>
        )}
      </div>
    );
  }

  const won = mine.votes === maxVotes && mine.votes > 0;
  const zero = mine.votes === 0;
  const mood = won ? 'excited' : zero ? 'sad' : 'idle';
  const emoji = won ? '👑' : zero ? '😬' : '😊';
  const headline = won ? 'You got the most votes!' : zero ? 'Ouch — no votes this time.' : 'Nice — you got some votes!';

  return (
    <div className="flex flex-col items-center text-center px-6 py-12">
      <div className="text-6xl mb-2">{emoji}</div>
      <CharacterAvatar avatar={me.avatar} color={me.color} size={120} mood={mood} />
      <h2 className="mt-4 text-quipgold" style={{ fontFamily: fonts.heading, fontSize: '1.6rem' }}>{headline}</h2>
      <p className="text-white/80 mt-2 italic" style={{ fontFamily: fonts.body }}>"{mine.text}"</p>
      <div className="mt-3 text-white text-xl" style={{ fontFamily: fonts.display }}>
        {mine.votes} vote{mine.votes === 1 ? '' : 's'} • {mine.percent}%
      </div>
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 12, delay: 0.3 }}
        className="mt-2 text-quipgold"
        style={{ fontFamily: fonts.heading, fontSize: '2rem' }}
      >
        +{mine.points}
      </motion.div>
      {mine.quiplash && <div className="mt-1 text-quipgold animate-float" style={{ fontFamily: fonts.heading }}>QUIPLASH! 🎉</div>}
    </div>
  );
}
