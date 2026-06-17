import React, { useEffect, useState } from 'react';
import { useGame } from '../context/GameContext.jsx';

// Player voting screen. Works for both standard rounds (2 answers) and
// Thriplash (scrollable list of all answers). Authors of the current prompt
// are locked out. Live vote counts stream in via vote_update.
export default function VotingPanel() {
  const { me, payload, voteCounts, actions } = useGame();
  const prompt = payload?.prompt;
  const [choice, setChoice] = useState(null);

  // Reset selection whenever the prompt changes.
  useEffect(() => {
    setChoice(null);
  }, [prompt?.id]);

  if (!prompt) return null;

  const myId = me?.playerId;
  const answers = prompt.answers || [];
  const iAmAuthor = answers.some((a) => a.optionId === myId);
  const counts = voteCounts && voteCounts.promptId === prompt.id ? voteCounts.counts : {};

  // Authors of the current prompt cannot vote.
  if (iAmAuthor) {
    return (
      <div className="px-6 text-center text-white mt-16">
        <div className="text-6xl mb-4">🔒</div>
        <h2 className="font-display text-2xl text-quipgold">You wrote one of these —</h2>
        <p className="text-xl mt-1">no voting for you!</p>
        <p className="text-white/60 mt-4 italic">Sit back and watch the votes roll in.</p>
      </div>
    );
  }

  function vote(optionId) {
    if (choice) return; // one vote, locked
    setChoice(optionId);
    actions.submitVote(me.roomCode, prompt.id, optionId);
  }

  const locked = !!choice;

  return (
    <div className="px-4 pb-10">
      <p className="text-white text-lg font-semibold text-center mt-4 mb-5 leading-snug">
        {prompt.text}
      </p>

      {locked && (
        <div className="text-center text-green-300 font-bold mb-4">✅ Vote locked in!</div>
      )}

      <div className="space-y-3 max-h-[70vh] overflow-y-auto no-scrollbar">
        {answers.map((a, idx) => {
          const isChoice = choice === a.optionId;
          const count = counts[a.optionId] || 0;
          // R1/R2 color coding: first orange, second purple. Thriplash: neutral.
          const accent = payload.isThriplash
            ? 'border-white/15'
            : idx === 0
            ? 'border-quiporange'
            : 'border-quippurple';
          return (
            <button
              key={a.optionId}
              onClick={() => vote(a.optionId)}
              disabled={locked}
              className={`w-full text-left rounded-2xl border-2 px-4 py-4 transition ${accent} ${
                isChoice
                  ? 'bg-green-600/30 border-green-400 animate-pop'
                  : 'bg-white/5 active:scale-[0.98]'
              } ${locked && !isChoice ? 'opacity-50' : ''}`}
            >
              <div className="flex items-center justify-between gap-3">
                <span
                  className={`text-white text-lg ${a.isSafety ? 'italic text-white/60' : ''}`}
                >
                  {a.text}
                  {a.isSafety && <span className="text-xs ml-2 text-white/40">(auto)</span>}
                </span>
                {locked && (
                  <span className="font-display text-quipgold text-xl tabular-nums">{count}</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {locked && (
        <p className="text-center text-white/50 text-sm mt-4">Live votes update in real time…</p>
      )}
    </div>
  );
}
