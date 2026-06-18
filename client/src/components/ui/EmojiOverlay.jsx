import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import socket from '../../socket.js';

// Listens for emoji_burst events and floats the emoji up the host screen.
// Self-contained (subscribes to the socket directly) so it never re-renders the
// rest of the host UI.
export default function EmojiOverlay() {
  const [bursts, setBursts] = useState([]);

  useEffect(() => {
    function onBurst({ emoji, id }) {
      const item = {
        id: id || Math.random().toString(36).slice(2),
        emoji,
        left: 4 + Math.random() * 88, // vw
        drift: -40 + Math.random() * 80, // px horizontal drift
        size: 2.4 + Math.random() * 2.2, // rem
        dur: 2.4 + Math.random() * 1.2,
      };
      setBursts((b) => [...b.slice(-40), item]);
      setTimeout(() => setBursts((b) => b.filter((x) => x.id !== item.id)), (item.dur + 0.3) * 1000);
    }
    socket.on('emoji_burst', onBurst);
    return () => socket.off('emoji_burst', onBurst);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      <AnimatePresence>
        {bursts.map((b) => (
          <motion.div
            key={b.id}
            initial={{ y: 0, opacity: 0, scale: 0.4 }}
            animate={{ y: '-78vh', x: b.drift, opacity: [0, 1, 1, 0], scale: 1, rotate: b.drift * 0.4 }}
            exit={{ opacity: 0 }}
            transition={{ duration: b.dur, ease: 'easeOut' }}
            className="absolute bottom-10"
            style={{ left: `${b.left}vw`, fontSize: `${b.size}rem` }}
          >
            {b.emoji}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
