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
        <div className="relative -mt-1">
          {/* 3D pillow nameplate with rounded end-cap nubs */}
          <span className="absolute top-1/2 -left-2 -translate-y-1/2 w-4 h-4 rounded-full" style={{ background: '#152258', boxShadow: '0 2px 0 rgba(0,0,0,0.3)' }} />
          <span className="absolute top-1/2 -right-2 -translate-y-1/2 w-4 h-4 rounded-full" style={{ background: '#152258', boxShadow: '0 2px 0 rgba(0,0,0,0.3)' }} />
          <div
            className="relative px-4 py-1.5 rounded-full text-white text-center leading-tight max-w-[150px] truncate"
            style={{
              background: 'linear-gradient(180deg,#2a3d8f,#16235e)',
              boxShadow: '0 4px 0 rgba(0,0,0,0.3), inset 0 2px 3px rgba(255,255,255,0.25)',
              fontFamily: fonts.display,
              fontSize: Math.max(11, size * 0.16),
              letterSpacing: '0.04em',
            }}
          >
            <span className="truncate inline-block max-w-[120px] align-middle">{name}</span>
            {audienceTag && <span className="ml-1 text-[10px] opacity-80">👥</span>}
          </div>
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
