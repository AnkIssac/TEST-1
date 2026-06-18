import React from 'react';
import { motion } from 'framer-motion';
import { useGame } from '../../context/GameContext.jsx';
import BlobCharacter from '../characters/BlobCharacter.jsx';
import Character3D from '../characters/Character3DLazy.jsx';
import ConfettiCanvas from '../ui/ConfettiCanvas.jsx';
import ClayButton from '../ui/ClayButton.jsx';
import { fonts } from '../../gameTheme.js';

const clayShadow = '3px 3px 0 #000, 6px 6px 0 rgba(0,0,0,0.35)';

// A simple cupped clay hand the winner stands on.
function ClayHand({ width = 320 }) {
  return (
    <svg width={width} height={width * 0.5} viewBox="0 0 320 160" style={{ display: 'block' }}>
      <ellipse cx="160" cy="150" rx="150" ry="12" fill="rgba(0,0,0,0.25)" />
      <path
        d="M30 120 C20 70 50 60 70 70 C75 50 100 50 105 70 C112 48 138 48 142 70 C150 48 176 50 178 72 C200 58 230 72 224 100 C260 96 270 120 250 138 C230 156 70 156 50 140 C40 134 32 128 30 120 Z"
        fill="#f0c89a"
        stroke="#c79a5a"
        strokeWidth="4"
      />
    </svg>
  );
}

function Crown({ size = 70 }) {
  return (
    <svg width={size} height={size * 0.7} viewBox="0 0 100 70">
      <path d="M10 60 L18 22 L34 44 L50 12 L66 44 L82 22 L90 60 Z" fill="#ffd23f" stroke="#b88a10" strokeWidth="4" strokeLinejoin="round" />
      <rect x="10" y="58" width="80" height="10" rx="3" fill="#ffd23f" stroke="#b88a10" strokeWidth="3" />
      <circle cx="50" cy="14" r="5" fill="#ef4444" stroke="#b88a10" strokeWidth="2" />
    </svg>
  );
}

export default function WinnerScreen() {
  const { payload, hostRoomCode, actions } = useGame();
  const winners = payload.winners || [];
  const board = payload.scoreboard || [];
  const awards = payload.awards || [];
  const roomCode = hostRoomCode || payload.roomCode;

  return (
    <div className="relative flex flex-col items-center px-6 pt-2 pb-20 w-full">
      <ConfettiCanvas count={200} />

      <motion.h1
        initial={{ scale: 0.3, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 240, damping: 13 }}
        className="text-white"
        style={{ fontFamily: fonts.heading, fontSize: 'clamp(3.5rem,12vw,9rem)', textShadow: clayShadow }}
      >
        WINNER
      </motion.h1>

      <div className="flex items-end justify-center gap-12 mt-4 flex-wrap">
        {winners.length === 0 && <p className="text-white text-2xl" style={{ fontFamily: fonts.display }}>No winner this time!</p>}
        {winners.map((w) => (
          <div key={w.id} className="relative flex flex-col items-center">
            {/* Real 3D winner (crown built into the model), on a clay hand */}
            <motion.div
              initial={{ scale: 0.2, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 240, damping: 13, delay: 0.3 }}
              className="z-10 -mb-8"
            >
              <Character3D type={w.avatar} size={240} mood="excited" crown />
            </motion.div>
            <div className="-mt-4">
              <ClayHand width={300} />
            </div>
            <div className="px-4 py-1 rounded-xl text-white -mt-6 z-10" style={{ background: '#1a2a6e', fontFamily: fonts.display, fontSize: '1.5rem' }}>
              {w.username} — {w.score}
            </div>
          </div>
        ))}
      </div>

      {/* Final standings */}
      <div className="w-full max-w-2xl mt-12">
        <h3 className="text-center text-white mb-4" style={{ fontFamily: fonts.heading, fontSize: '2rem', textShadow: '2px 2px 0 #000' }}>
          FINAL SCORES
        </h3>
        <div className="space-y-2">
          {board.map((p, i) => (
            <motion.div
              key={p.id}
              initial={{ x: -60, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.8 + i * 0.1 }}
              className="flex items-center gap-3 rounded-xl px-3 py-2"
              style={{ background: 'rgba(255,255,255,0.1)' }}
            >
              <span className="text-quipgold w-8 text-center" style={{ fontFamily: fonts.heading, fontSize: '1.4rem' }}>{p.rank}</span>
              <BlobCharacter type={p.avatar} size={36} animate={false} />
              <span className="flex-1 text-white truncate" style={{ fontFamily: fonts.display }}>
                {p.username} {p.isAudience ? '👥' : ''}
              </span>
              <span className="text-white" style={{ fontFamily: fonts.display }}>{p.score}</span>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Fun end-game superlatives */}
      {awards.length > 0 && (
        <div className="w-full max-w-3xl mt-12">
          <h3 className="text-center text-white mb-4" style={{ fontFamily: fonts.heading, fontSize: '2rem', textShadow: '2px 2px 0 #000' }}>
            AWARDS
          </h3>
          <div className="grid sm:grid-cols-2 gap-3">
            {awards.map((a, i) => (
              <motion.div
                key={a.title}
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 1.0 + i * 0.15 }}
                className="flex items-center gap-3 rounded-2xl px-4 py-3"
                style={{ background: 'rgba(255,255,255,0.08)', border: '2px solid rgba(255,255,255,0.12)' }}
              >
                <span className="text-4xl">{a.emoji}</span>
                <BlobCharacter type={a.avatar} size={44} animate={false} />
                <div className="min-w-0 text-left flex-1">
                  <div className="text-quipgold truncate" style={{ fontFamily: fonts.heading, fontSize: '1.2rem' }}>{a.title}</div>
                  <div className="text-white truncate" style={{ fontFamily: fonts.display }}>{a.username}</div>
                  <div className="text-white/50 text-sm" style={{ fontFamily: fonts.body }}>{a.detail}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 1.2, type: 'spring', stiffness: 300, damping: 14 }}
        className="mt-10"
      >
        <ClayButton size="lg" variant="primary" onClick={() => actions.hostPlayAgain(roomCode)}>
          PLAY AGAIN
        </ClayButton>
        <p className="text-white/50 text-sm mt-2 text-center" style={{ fontFamily: fonts.body }}>
          Same players — fresh questions (no repeats)
        </p>
      </motion.div>
    </div>
  );
}
