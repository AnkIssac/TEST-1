import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGame } from '../../context/GameContext.jsx';
import CharacterAvatar from '../characters/CharacterAvatar.jsx';
import ClayButton from '../ui/ClayButton.jsx';
import { fonts } from '../../gameTheme.js';

const clayShadow = '3px 3px 0 #000, 5px 5px 0 rgba(0,0,0,0.3)';

export default function LobbyScreen() {
  const { players, hostRoomCode, payload, actions } = useGame();
  const roomCode = hostRoomCode || payload.roomCode || '----';
  const active = players.filter((p) => !p.isAudience);
  const audience = players.filter((p) => p.isAudience);
  const canStart = active.length >= (payload.minPlayers || 3);

  return (
    <div className="flex flex-col items-center text-center px-6 pt-4 pb-32">
      {/* Title: orange left, purple right, extruded clay */}
      <h1 className="leading-none" style={{ fontFamily: fonts.heading, fontSize: 'clamp(3.5rem, 11vw, 9rem)', textShadow: clayShadow }}>
        <span style={{ color: '#f97316' }}>QUIP</span>
        <span style={{ color: '#a855f7' }}>LASH</span>
      </h1>

      <p className="text-white text-2xl mt-2" style={{ fontFamily: fonts.body, fontWeight: 800 }}>
        Join at <span style={{ color: '#ffd23f' }}>ankgames.tv</span> with code:
      </p>
      <div
        className="mt-3 mb-8 px-8 py-3 rounded-2xl text-white tracking-[0.35em]"
        style={{
          fontFamily: fonts.display,
          fontSize: 'clamp(2.5rem, 7vw, 5rem)',
          background: '#1a1a2e',
          border: '3px solid rgba(255,255,255,0.4)',
          boxShadow: '0 0 35px rgba(255,210,63,0.6)',
        }}
      >
        {roomCode}
      </div>

      {/* Players walk in from the bottom with a spring bounce */}
      <div className="flex flex-wrap justify-center items-end gap-x-6 gap-y-4 min-h-[160px]">
        <AnimatePresence>
          {active.map((p, i) => (
            <motion.div
              key={p.id}
              initial={{ y: 180, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 120, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 18, delay: i * 0.04 }}
            >
              <CharacterAvatar avatar={p.avatar} color={p.color} name={p.username} size={96} showName mood="idle" />
            </motion.div>
          ))}
        </AnimatePresence>
        {active.length === 0 && (
          <p className="text-white/70 text-2xl self-center" style={{ fontFamily: fonts.display }}>
            Waiting for players…
          </p>
        )}
      </div>

      {audience.length > 0 && (
        <div className="mt-4 flex items-center gap-3 text-white/70" style={{ fontFamily: fonts.body }}>
          <span>👥 Audience:</span>
          {audience.map((a) => (
            <span key={a.id} className="px-2 py-1 rounded-lg bg-black/30">
              {a.username}
            </span>
          ))}
        </div>
      )}

      <p className="text-white/80 text-xl mt-8 mb-4" style={{ fontFamily: fonts.display }}>
        {active.length} joined — need at least 3 (up to 8)
      </p>

      {canStart && (
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }}>
          <ClayButton size="lg" variant="primary" onClick={() => actions.startGame(roomCode)}>
            START GAME
          </ClayButton>
        </motion.div>
      )}
    </div>
  );
}
