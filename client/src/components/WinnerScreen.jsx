import React from 'react';
import { motion } from 'framer-motion';
import { useGame } from '../context/GameContext.jsx';
import CharacterAvatar from './characters/CharacterAvatar.jsx';
import ConfettiCanvas from './ui/ConfettiCanvas.jsx';
import { fonts } from '../gameTheme.js';

// Player-side winner view.
export default function WinnerScreen() {
  const { me, payload } = useGame();
  const winners = payload?.winners || [];
  const scoreboard = payload?.scoreboard || [];
  const myId = me?.playerId;
  const iWon = winners.some((w) => w.id === myId);
  const myEntry = scoreboard.find((p) => p.id === myId);

  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center min-h-[80vh] relative">
      {iWon && <ConfettiCanvas count={160} />}
      {iWon ? (
        <>
          <motion.div animate={{ y: [0, -10, 0], rotate: [0, 5, -5, 0] }} transition={{ duration: 1.4, repeat: Infinity }}>
            <CharacterAvatar avatar={me.avatar} color={me.color} size={150} mood="excited" />
          </motion.div>
          <h1 className="text-quipgold mt-4 mb-2" style={{ fontFamily: fonts.heading, fontSize: '3.5rem', textShadow: '3px 3px 0 #000' }}>
            YOU WIN!
          </h1>
          <p className="text-white/80 text-lg" style={{ fontFamily: fonts.body }}>
            {winners.length > 1 ? "It's a tie — you're a co-champion!" : "You're the QuipLash champion!"}
          </p>
          {myEntry && <p className="text-white/60 mt-3" style={{ fontFamily: fonts.display }}>Final score: {myEntry.score}</p>}
        </>
      ) : (
        <>
          <div className="text-6xl mb-3">🎉</div>
          {me && <CharacterAvatar avatar={me.avatar} color={me.color} size={110} mood="idle" />}
          <h1 className="text-white mt-4 mb-2" style={{ fontFamily: fonts.heading, fontSize: '2.2rem' }}>Good game!</h1>
          {myEntry ? (
            <div className="text-white/80 text-lg" style={{ fontFamily: fonts.body }}>
              You finished <span className="text-quipgold" style={{ fontFamily: fonts.display }}>#{myEntry.rank}</span> with{' '}
              <span className="text-quipgold" style={{ fontFamily: fonts.display }}>{myEntry.score}</span> points.
            </div>
          ) : (
            <p className="text-white/70" style={{ fontFamily: fonts.body }}>Thanks for playing!</p>
          )}
          {winners.length > 0 && (
            <div className="mt-6">
              <p className="text-white/60 mb-2" style={{ fontFamily: fonts.display }}>{winners.length > 1 ? 'Winners:' : 'Winner:'}</p>
              <div className="flex items-center justify-center gap-4 flex-wrap">
                {winners.map((w) => (
                  <div key={w.id} className="flex items-center gap-2 bg-white/5 rounded-xl px-3 py-2">
                    <CharacterAvatar avatar={w.avatar} color={w.color} size={36} animate={false} />
                    <span className="text-white" style={{ fontFamily: fonts.display }}>{w.username}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
