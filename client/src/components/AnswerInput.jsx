import React, { useEffect, useState } from 'react';
import { useGame } from '../context/GameContext.jsx';
import { BarTimer } from './Timer.jsx';
import { playSound } from '../utils/sound.js';

const MAX_ANSWER = 45;

// Player's answer phase. Handles both the standard rounds (two prompts at once)
// and Thriplash (one prompt at a time). Server tells us which prompts to show
// via the `your_prompts` event (stored in context as myPrompts).
export default function AnswerInput() {
  const { me, myPrompts, timer, payload, actions } = useGame();
  const roomCode = me?.roomCode;

  const prompts = myPrompts?.prompts || [];
  const [drafts, setDrafts] = useState({}); // promptId -> text
  const [submitted, setSubmitted] = useState({}); // promptId -> true

  // Reset drafts when a new set of prompts arrives (e.g. next Thriplash prompt).
  useEffect(() => {
    setDrafts({});
    setSubmitted({});
  }, [myPrompts?.thriIndex, prompts.map((p) => p.id).join(',')]);

  if (me?.isAudience) {
    return (
      <div className="text-center text-white/80 mt-12 px-6">
        <div className="text-5xl mb-4">👥</div>
        <p className="text-lg">You are in the audience.</p>
        <p className="text-white/60 mt-2">Sit tight — you'll get to vote!</p>
      </div>
    );
  }

  if (!prompts.length) {
    return (
      <div className="text-center text-white/80 mt-12">
        <div className="animate-spin360 mx-auto h-10 w-10 rounded-full border-4 border-white/20 border-t-white" />
        <p className="mt-4">Getting your prompts…</p>
      </div>
    );
  }

  const allDone = prompts.every((p) => submitted[p.id]);

  function handleSubmit(promptId) {
    const text = (drafts[promptId] || '').trim();
    if (!text) return;
    actions.submitAnswer(roomCode, promptId, text);
    setSubmitted((s) => ({ ...s, [promptId]: true }));
    playSound('submit');
  }

  return (
    <div className="px-4 pb-10">
      {/* Timer across the top */}
      <div className="sticky top-0 z-10 quip-gradient pt-3 pb-2">
        <BarTimer secondsRemaining={timer.secondsRemaining} total={timer.total} />
        {myPrompts?.isThriplash && (
          <div className="text-center text-quipgold font-display tracking-wide mt-1">
            THRIPLASH — Prompt {(myPrompts.thriIndex ?? 0) + 1} of {myPrompts.thriTotal}
          </div>
        )}
      </div>

      {allDone ? (
        <div className="text-center text-white mt-16">
          <div className="text-6xl mb-4 animate-float">✍️</div>
          <h2 className="font-display text-3xl text-quipgold">Nice quip!</h2>
          <p className="text-white/70 mt-2">Waiting for others…</p>
        </div>
      ) : (
        <div className="space-y-6 mt-3">
          {prompts.map((p) => {
            const text = drafts[p.id] || '';
            const isDone = submitted[p.id];
            return (
              <div key={p.id} className="rounded-2xl bg-white/5 border border-white/10 p-4">
                <p className="text-white text-lg font-semibold leading-snug mb-3">{p.text}</p>
                {isDone ? (
                  <div className="rounded-xl bg-green-600/20 border border-green-500/40 text-green-200 px-3 py-3 text-center">
                    ✅ Submitted: <span className="italic">{drafts[p.id]}</span>
                  </div>
                ) : (
                  <>
                    <textarea
                      value={text}
                      maxLength={MAX_ANSWER}
                      onChange={(e) =>
                        setDrafts((d) => ({ ...d, [p.id]: e.target.value.slice(0, MAX_ANSWER) }))
                      }
                      rows={2}
                      placeholder="Type your funniest answer…"
                      className="w-full resize-none rounded-xl bg-black/30 text-white placeholder-white/40 px-3 py-3 outline-none focus:ring-2 focus:ring-quippurple"
                    />
                    <div className="flex items-center justify-between mt-2">
                      <span
                        className={`text-sm ${
                          text.length >= MAX_ANSWER ? 'text-red-300' : 'text-white/50'
                        }`}
                      >
                        {text.length}/{MAX_ANSWER}
                      </span>
                      <button
                        onClick={() => handleSubmit(p.id)}
                        disabled={!text.trim()}
                        className="rounded-xl bg-quippurple px-6 py-2 font-bold text-white disabled:opacity-40 active:scale-95 transition"
                      >
                        Submit
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
