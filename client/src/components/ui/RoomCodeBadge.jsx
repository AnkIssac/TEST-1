import React from 'react';
import { fonts } from '../../gameTheme.js';

// Top-right pill badge: "ankgames.tv" on one line, the room code below.
export default function RoomCodeBadge({ roomCode }) {
  return (
    <div
      className="rounded-2xl px-5 py-2 text-right shadow-lg"
      style={{ background: '#1a1a2e', border: '2px solid rgba(255,255,255,0.35)' }}
    >
      <div className="text-white/70 leading-none" style={{ fontFamily: fonts.display, fontSize: '0.95rem', letterSpacing: '0.02em' }}>
        ankgames.tv
      </div>
      <div className="text-white leading-tight tracking-[0.25em]" style={{ fontFamily: fonts.display, fontSize: '2rem' }}>
        {roomCode || '----'}
      </div>
    </div>
  );
}
