import React, { useMemo } from 'react';
import { useGame } from '../context/GameContext.jsx';
import Avatar from './Avatar.jsx';

const CONFETTI_COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#a855f7', '#ec4899', '#ffd23f'];

// CSS-only confetti (keyframes in index.html). Reusable on host & player.
export function Confetti({ count = 80 }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }).map((_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 3,
        duration: 3 + Math.random() * 3,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        rotate: Math.random() * 360,
      })),
    [count]
  );
  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="confetti-piece"
          style={{
            left: `${p.left}%`,
            backgroundColor: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
            transform: `rotate(${p.rotate}deg)`,
            borderRadius: i % 3 === 0 ? '50%' : '2px',
          }}
        />
      ))}
    </div>
  );
}

// Player-side winner screen.
export default function WinnerScreen() {
  const { me, payload } = useGame();
  const winners = payload?.winners || [];
  const scoreboard = payload?.scoreboard || [];
  const myId = me?.playerId;
  const iWon = winners.some((w) => w.id === myId);
  const myEntry = scoreboard.find((p) => p.id === myId);

  return (
    <div className="min-h-full quip-gradient flex flex-col items-center justify-center px-6 py-12 text-center relative">
      {iWon && <Confetti />}
      {iWon ? (
        <>
          <div className="text-7xl mb-4 animate-float">👑</div>
          <h1 className="font-display text-6xl text-quipgold mb-3" style={{ textShadow: '0 4px 0 rgba(0,0,0,0.3)' }}>
            YOU WIN!
          </h1>
          <p className="text-white/80 text-xl">
            {winners.length > 1 ? "It's a tie — you're a co-champion!" : 'You are the Quiplash champion!'}
          </p>
          {myEntry && (
            <p className="text-white/60 mt-4 text-lg">Final score: {myEntry.score}</p>
          )}
        </>
      ) : (
        <>
          <div className="text-6xl mb-4">🎉</div>
          <h1 className="font-display text-4xl text-white mb-3">Good game!</h1>
          {myEntry ? (
            <div className="text-white/80 text-xl">
              You finished <span className="text-quipgold font-bold">#{myEntry.rank}</span> with{' '}
              <span className="text-quipgold font-bold">{myEntry.score}</span> points.
            </div>
          ) : (
            <p className="text-white/70">Thanks for playing!</p>
          )}
          {winners.length > 0 && (
            <div className="mt-8">
              <p className="text-white/60 mb-2">
                {winners.length > 1 ? 'Winners:' : 'Winner:'}
              </p>
              <div className="flex items-center justify-center gap-4 flex-wrap">
                {winners.map((w) => (
                  <div key={w.id} className="flex items-center gap-2 bg-white/5 rounded-xl px-3 py-2">
                    <Avatar shape={w.avatar} color={w.color} size={28} />
                    <span className="text-white font-bold">{w.username}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
