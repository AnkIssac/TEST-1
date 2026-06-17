import React, { useEffect, useState } from 'react';
import { useGame } from '../../context/GameContext.jsx';
import CharacterAvatar from '../characters/CharacterAvatar.jsx';
import Character3D from '../characters/Character3DLazy.jsx';
import BlobCharacter from '../characters/BlobCharacter.jsx';
import { fonts } from '../../gameTheme.js';

const LOADING_MESSAGES = ['Sharpening your wit…', 'Warming up the crowd…', 'Getting the clay ready…', 'Molding the funny…'];

export default function WaitingRoom() {
  const { me, players } = useGame();
  const [msgIdx, setMsgIdx] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setMsgIdx((i) => (i + 1) % LOADING_MESSAGES.length), 3000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="px-6 py-8 text-center">
      <div className="flex flex-col items-center gap-2 mb-6">
        <Character3D type={me.avatar} size={180} mood="idle" />
        <p className="text-white/80" style={{ fontFamily: fonts.body }}>
          You're in as <span className="text-white" style={{ fontFamily: fonts.display }}>{me.colorName}</span>
        </p>
        {me.isAudience && <span className="text-xs bg-gray-600 px-3 py-1 rounded-full text-white">👥 Audience — you can vote</span>}
      </div>

      <div className="rounded-2xl px-4 py-3 mb-6" style={{ background: 'rgba(0,0,0,0.3)', border: '2px solid rgba(255,255,255,0.15)' }}>
        <div className="text-white/50 text-sm" style={{ fontFamily: fonts.display }}>Room Code</div>
        <div className="text-white tracking-[0.3em]" style={{ fontFamily: fonts.display, fontSize: '2rem' }}>{me.roomCode}</div>
      </div>

      <p className="text-white text-lg mb-3" style={{ fontFamily: fonts.display }}>In the room:</p>
      <div className="flex flex-wrap justify-center gap-3 mb-8">
        {players.map((p) => (
          <div key={p.id} className="flex items-center gap-1 bg-white/5 rounded-full pl-1 pr-3 py-1">
            <BlobCharacter type={p.avatar} size={28} animate={false} />
            <span className="text-white text-sm" style={{ fontFamily: fonts.body }}>{p.username}</span>
          </div>
        ))}
      </div>

      <div className="text-white/70 animate-float" style={{ fontFamily: fonts.display }}>
        {LOADING_MESSAGES[msgIdx]}
      </div>
    </div>
  );
}
