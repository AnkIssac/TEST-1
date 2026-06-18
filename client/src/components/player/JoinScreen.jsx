import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useGame } from '../../context/GameContext.jsx';
import ClayButton from '../ui/ClayButton.jsx';
import ClayTitle from '../ui/ClayTitle.jsx';
import { fonts } from '../../gameTheme.js';

const MAX_USERNAME = 16;
const REJOIN_WINDOW = 3 * 60 * 60 * 1000; // 3 hours

export default function JoinScreen({ onJoined }) {
  const { actions, joinError, me } = useGame();
  const [searchParams] = useSearchParams();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const bootRef = useRef(false);

  useEffect(() => {
    if (me && me.playerId) onJoined?.();
  }, [me, onJoined]);
  useEffect(() => {
    if (joinError) setSubmitting(false);
  }, [joinError]);

  // Bootstrap: a QR scan (?room=CODE) pre-fills the code; otherwise a recent
  // saved session auto-rejoins after a page refresh. Saved name pre-fills too.
  useEffect(() => {
    if (bootRef.current) return;
    bootRef.current = true;
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem('ql_player') || 'null'); } catch (e) { saved = null; }
    const qrRoom = (searchParams.get('room') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
    if (saved && saved.username) setName(saved.username);
    if (qrRoom) {
      setCode(qrRoom);
    } else if (saved && saved.roomCode && saved.username && Date.now() - (saved.ts || 0) < REJOIN_WINDOW) {
      // Resume the previous game (e.g. accidental refresh / phone locked).
      setCode(saved.roomCode);
      setSubmitting(true);
      actions.joinGame(saved.roomCode, saved.username);
    }
  }, [searchParams, actions]);

  function handleJoin(e) {
    e.preventDefault();
    if (code.length < 4 || !name.trim()) return;
    setSubmitting(true);
    actions.joinGame(code, name.trim());
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 py-10">
      <div className="w-full max-w-[480px]">
        <ClayTitle text="QUIPLASH" size="clamp(3rem,15vw,5rem)" arch={0.5} fan={3} depth={6} />
        <p className="text-center text-white/70 mb-8 mt-2" style={{ fontFamily: fonts.body }}>
          Type your answer. Win the votes.
        </p>

        <form onSubmit={handleJoin} className="space-y-4">
          <div>
            <label htmlFor="roomCode" className="block text-white/70 text-sm mb-1" style={{ fontFamily: fonts.display }}>
              Room Code
            </label>
            <input
              id="roomCode"
              aria-label="Room code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4))}
              placeholder="KBZP"
              inputMode="text"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              className="w-full rounded-2xl text-white text-center tracking-[0.4em] py-4 outline-none focus:ring-4 focus:ring-quipgold/50"
              style={{ background: 'rgba(0,0,0,0.35)', border: '3px solid #ffd23f', fontFamily: fonts.display, fontSize: '2.5rem' }}
            />
          </div>
          <div>
            <label htmlFor="username" className="block text-white/70 text-sm mb-1" style={{ fontFamily: fonts.display }}>
              Your Name
            </label>
            <input
              id="username"
              aria-label="Your name"
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, MAX_USERNAME))}
              placeholder="Funnybones"
              className="w-full rounded-2xl text-white text-center py-4 outline-none focus:ring-4 focus:ring-quippurple/50"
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
