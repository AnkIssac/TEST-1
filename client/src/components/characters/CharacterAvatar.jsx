import React from 'react';
import { motion } from 'framer-motion';
import BlobCharacter from './BlobCharacter.jsx';
import { fonts } from '../../gameTheme.js';

// A clay character plus an optional dark-blue rounded name plate. This is the
// drop-in replacement for the old geometric Avatar — it reads the server
// `avatar` string (one of the 8 clay names, or 'ghost' for audience).
export default function CharacterAvatar({
  avatar = 'blob',
  color = '#1a2a6e',
  name,
  mood = 'idle',
  size = 88,
  showName = false,
  audienceTag = false,
  animate = true,
}) {
  return (
    <div className="flex flex-col items-center gap-1">
      <BlobCharacter type={avatar} mood={mood} size={size} animate={animate} />
      {showName && name && (
        <div
          className="px-3 py-1 rounded-xl text-white text-center leading-tight shadow-md max-w-[140px] truncate"
          style={{
            background: '#1a2a6e',
            border: `2px solid ${color}`,
            fontFamily: fonts.display,
            fontSize: Math.max(11, size * 0.16),
          }}
        >
          <span className="truncate inline-block max-w-[120px] align-middle">{name}</span>
          {audienceTag && <span className="ml-1 text-[10px] opacity-80">👥</span>}
        </div>
      )}
    </div>
  );
}

// Tiny version used for voter stacks above speech bubbles (with pop-in).
export function MiniAvatar({ avatar = 'blob', size = 40, delay = 0 }) {
  return (
    <motion.div
      initial={{ scale: 0, y: -10 }}
      animate={{ scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 500, damping: 18, delay }}
      style={{ width: size, height: size }}
    >
      <BlobCharacter type={avatar} size={size} animate={false} />
    </motion.div>
  );
}
