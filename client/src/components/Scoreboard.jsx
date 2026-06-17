import React from 'react';
import Avatar from './Avatar.jsx';

// Vertical list of players sorted by score with animated bars proportional to
// score, rank number, name, and score. Rows slide in from the left, staggered.
export default function Scoreboard({ entries = [], title = 'SCOREBOARD' }) {
  return (
    <div className="w-full max-w-3xl mx-auto">
      <h2 className="font-display text-5xl text-center text-white mb-8 drop-shadow-lg">{title}</h2>
      <div className="space-y-3">
        {entries.map((p, i) => (
          <div
            key={p.id}
            className="animate-slide-in flex items-center gap-4 rounded-xl bg-white/5 px-4 py-3 border border-white/10"
            style={{ animationDelay: `${i * 0.12}s` }}
          >
            <div className="w-10 text-center font-display text-3xl text-quipgold">{p.rank}</div>
            <Avatar shape={p.avatar} color={p.color} size={42} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold text-white text-xl truncate">{p.username}</span>
                {p.isAudience && (
                  <span className="text-xs bg-gray-600 text-gray-200 px-2 py-0.5 rounded-full">
                    👥 Audience
                  </span>
                )}
                {p.connected === false && (
                  <span className="text-xs bg-red-900/60 text-red-200 px-2 py-0.5 rounded-full">
                    offline
                  </span>
                )}
              </div>
              {/* Score bar */}
              <div className="mt-1 h-3 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className="animate-bar h-full rounded-full"
                  style={{
                    width: `${p.barPercent}%`,
                    backgroundColor: p.color,
                    animationDelay: `${i * 0.12 + 0.2}s`,
                  }}
                />
              </div>
            </div>
            <div className="font-display text-3xl text-white w-24 text-right tabular-nums">
              {p.score}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
