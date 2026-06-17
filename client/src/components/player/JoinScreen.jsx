import React, { useEffect, useState } from 'react';
import { useGame } from '../../context/GameContext.jsx';
import ClayButton from '../ui/ClayButton.jsx';
import { fonts } from '../../gameTheme.js';

const MAX_USERNAME = 16;

export default function JoinScreen({ onJoined }) {
  const { actions, joinError, me } = useGame();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (me && me.playerId) onJoined?.();
  }, [me, onJoined]);
  useEffect(() => {
    if (joinError) setSubmitting(false);
  }, [joinError]);

  function handleJoin(e) {
    e.preventDefault();
    if (code.length < 4 || !name.trim()) return;
    setSubmitting(true);
    actions.joinGame(code, name.trim());
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 py-10">
      <div className="w-full max-w-[480px]">
        <h1 className="text-center leading-none mb-1" style={{ fontFamily: fonts.heading, fontSize: 'clamp(3rem,16vw,5rem)', textShadow: '3px 3px 0 #000' }}>
          <span style={{ color: '#f97316' }}>QUIP</span>
          <span style={{ color: '#a855f7' }}>LASH</span>
        </h1>
        <p className="text-center text-white/70 mb-8" style={{ fontFamily: fonts.body }}>
          Type your answer. Win the votes.
        </p>

        <form onSubmit={handleJoin} className="space-y-4">
          <div>
            <label className="block text-white/70 text-sm mb-1" style={{ fontFamily: fonts.display }}>
              Room Code
            </label>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4))}
              placeholder="KBZP"
              inputMode="text"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              className="w-full rounded-2xl text-white text-center tracking-[0.4em] py-4 outline-none"
              style={{ background: 'rgba(0,0,0,0.35)', border: '3px solid #ffd23f', fontFamily: fonts.display, fontSize: '2.5rem' }}
            />
          </div>
          <div>
            <label className="block text-white/70 text-sm mb-1" style={{ fontFamily: fonts.display }}>
              Your Name
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, MAX_USERNAME))}
              placeholder="Funnybones"
              className="w-full rounded-2xl text-white text-center py-4 outline-none"
              style={{ background: 'rgba(0,0,0,0.35)', border: '3px solid #a855f7', fontFamily: fonts.body, fontWeight: 800, fontSize: '1.5rem' }}
            />
            <div className="text-right text-white/40 text-xs mt-1">
              {name.length}/{MAX_USERNAME}
            </div>
          </div>

          {joinError && (
            <div className="rounded-xl px-4 py-3 text-center text-red-200" style={{ background: 'rgba(120,20,20,0.5)', border: '2px solid rgba(239,68,68,0.4)', fontFamily: fonts.body }}>
              {joinError}
            </div>
          )}

          <ClayButton type="submit" size="lg" variant="primary" className="w-full" disabled={code.length < 4 || !name.trim() || submitting}>
            {submitting ? 'JOINING…' : 'JOIN'}
          </ClayButton>
        </form>

        <p className="text-center text-white/40 text-sm mt-8" style={{ fontFamily: fonts.display }}>
          ankgames.tv
        </p>
      </div>
    </div>
  );
}
