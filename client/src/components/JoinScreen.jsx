import React, { useEffect, useState } from 'react';
import { useGame } from '../context/GameContext.jsx';

const MAX_USERNAME = 16;

// Mobile-first join screen: room code (auto-caps) + username + Join button.
export default function JoinScreen({ onJoined }) {
  const { actions, joinError, me } = useGame();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Navigate to the play screen once the server confirms the join.
  useEffect(() => {
    if (me && me.playerId) {
      onJoined?.();
    }
  }, [me, onJoined]);

  // If a join error comes back, allow retrying.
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
    <div className="min-h-full quip-gradient flex flex-col items-center justify-center px-6 py-10">
      <div className="w-full max-w-[480px]">
        <h1
          className="font-display text-6xl text-center text-quipgold mb-1 animate-float"
          style={{ textShadow: '0 4px 0 rgba(0,0,0,0.3)' }}
        >
          QUIPLASH
        </h1>
        <p className="text-center text-white/60 mb-8">Type your answer. Win the votes.</p>

        <form onSubmit={handleJoin} className="space-y-4">
          <div>
            <label className="block text-white/70 text-sm mb-1">Room Code</label>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4))}
              placeholder="KBZP"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              className="w-full rounded-2xl bg-black/30 text-white text-center text-4xl font-display tracking-[0.4em] py-4 outline-none focus:ring-2 focus:ring-quipgold placeholder-white/20"
            />
          </div>
          <div>
            <label className="block text-white/70 text-sm mb-1">Your Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, MAX_USERNAME))}
              placeholder="Funnybones"
              className="w-full rounded-2xl bg-black/30 text-white text-center text-2xl py-4 outline-none focus:ring-2 focus:ring-quippurple placeholder-white/20"
            />
            <div className="text-right text-white/40 text-xs mt-1">
              {name.length}/{MAX_USERNAME}
            </div>
          </div>

          {joinError && (
            <div className="rounded-xl bg-red-900/40 border border-red-500/40 text-red-200 px-4 py-3 text-center">
              {joinError}
            </div>
          )}

          <button
            type="submit"
            disabled={code.length < 4 || !name.trim() || submitting}
            className="w-full rounded-2xl bg-quipgold text-quipbg1 font-display text-3xl py-4 disabled:opacity-40 active:scale-95 transition"
          >
            {submitting ? 'JOINING…' : 'JOIN'}
          </button>
        </form>

        <p className="text-center text-white/40 text-sm mt-8">
          On the big screen? Open <span className="text-white/70">/host</span> to start a room.
        </p>
      </div>
    </div>
  );
}
