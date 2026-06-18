import React from 'react';
import { motion } from 'framer-motion';
import { useGame } from '../../context/GameContext.jsx';

const EMOJIS = ['😂', '😮', '🔥', '💀', '👏', '❤️', '🤡', '😬'];

// Tappable emoji reactions that float up on the host screen. Shown for everyone
// (players + audience) during the watching phases.
export default function EmojiBar() {
  const { me, actions } = useGame();
  if (!me) return null;
  return (
    <div className="flex flex-wrap justify-center gap-2 px-4 py-3">
      {EMOJIS.map((e) => (
        <motion.button
          key={e}
          whileTap={{ scale: 0.8 }}
          onClick={() => actions.emojiReaction(me.roomCode, e)}
          className="text-2xl rounded-full w-12 h-12 flex items-center justify-center"
          style={{ background: 'rgba(255,255,255,0.08)', border: '2px solid rgba(255,255,255,0.15)' }}
          aria-label={`React ${e}`}
        >
          {e}
        </motion.button>
      ))}
    </div>
  );
}
