import React from 'react';
import { fonts } from '../../gameTheme.js';

// Top-right pill badge: "ankgames.tv" on one line, the room code below.
export default function RoomCodeBadge({ roomCode }) {
  return (
    <div
      className="rounded-2xl px-6 py-3 text-right shadow-lg"
      style={{ background: '#1a1a2e', border: '3px solid rgba(255,255,255,0.4)' }}
    >
      <div className="leading-none" style={{ fontFamily: fonts.display, fontSize: '1.7rem', letterSpacing: '0.02em', color: '#ffd23f', textShadow: '2px 2px 0 rgba(0,0,0,0.4)' }}>
        ankgames.tv
      </div>
      <div className="text-white leading-tight tracking-[0.28em]" style={{ fontFamily: fonts.display, fontSize: '2.6rem' }}>
        {roomCode || '----'}
      </div>
    </div>
  );
}
