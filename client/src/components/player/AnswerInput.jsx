import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useGame } from '../../context/GameContext.jsx';
import { BarTimer } from '../ui/CountdownTimer.jsx';
import ClayButton from '../ui/ClayButton.jsx';
import CharacterAvatar from '../characters/CharacterAvatar.jsx';
import { fonts } from '../../gameTheme.js';
import { playSound } from '../../utils/sound.js';

const MAX_ANSWER = 45;

export default function AnswerInput() {
  const { me, myPrompts, timer, actions } = useGame();
  const roomCode = me?.roomCode;
  const prompts = myPrompts?.prompts || [];
  const [drafts, setDrafts] = useState({});
  const [submitted, setSubmitted] = useState({});

  useEffect(() => {
    setDrafts({});
    setSubmitted({});
  }, [myPrompts?.thriIndex, prompts.map((p) => p.id).join(',')]);

  if (me?.isAudience) {
    return (
      <div className="text-center text-white/80 mt-12 px-6">
        <CharacterAvatar avatar="ghost" size={90} />
        <p className="text-lg mt-4" style={{ fontFamily: fonts.display }}>You're in the audience.</p>
        <p className="text-white/60 mt-2" style={{ fontFamily: fonts.body }}>Sit tight — you'll get to vote!</p>
      </div>
    );
  }

  if (!prompts.length) {
    return (
      <div className="text-center text-white/80 mt-12">
        <div className="animate-spin360 mx-auto h-10 w-10 rounded-full border-4 border-white/20 border-t-white" />
        <p className="mt-4" style={{ fontFamily: fonts.display }}>Getting your prompts…</p>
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
      <div className="sticky top-0 z-10 pt-3 pb-2" style={{ background: 'linear-gradient(180deg,#3b1010 70%,transparent)' }}>
        <BarTimer secondsRemaining={timer.secondsRemaining} total={timer.total} />
        {myPrompts?.isThriplash && (
          <div className="text-center text-quipgold mt-1" style={{ fontFamily: fonts.display }}>
            THRIPLASH — Prompt {(myPrompts.thriIndex ?? 0) + 1} of {myPrompts.thriTotal}
          </div>
        )}
      </div>

      {allDone ? (
        <div className="text-center text-white mt-12">
          <motion.div animate={{ rotate: [0, -10, 10, -6, 6, 0], y: [0, -8, 0] }} transition={{ duration: 0.8, repeat: Infinity }}>
            <CharacterAvatar avatar={me.avatar} color={me.color} size={120} mood="excited" />
          </motion.div>
          <h2 className="mt-4 text-quipgold" style={{ fontFamily: fonts.heading, fontSize: '2rem' }}>Quip submitted! 🎉</h2>
          <p className="text-white/70 mt-2" style={{ fontFamily: fonts.body }}>Waiting for others…</p>
        </div>
      ) : (
        <div className="space-y-6 mt-3">
          {prompts.map((p) => {
            const text = drafts[p.id] || '';
            const isDone = submitted[p.id];
            const remaining = MAX_ANSWER - text.length;
            return (
              <div key={p.id} className="rounded-2xl p-4" style={{ background: 'rgba(0,0,0,0.25)', border: '2px solid rgba(255,255,255,0.12)' }}>
                <p className="text-white text-lg mb-3" style={{ fontFamily: fonts.body, fontWeight: 800 }}>{p.text}</p>
                {isDone ? (
                  <div className="rounded-xl px-3 py-3 text-center text-green-200" style={{ background: 'rgba(22,120,40,0.25)', border: '2px solid rgba(34,197,94,0.4)', fontFamily: fonts.body }}>
                    ✅ Submitted: <span className="italic">{drafts[p.id]}</span>
                  </div>
                ) : (
                  <>
                    <textarea
                      value={text}
                      maxLength={MAX_ANSWER}
                      onChange={(e) => setDrafts((d) => ({ ...d, [p.id]: e.target.value.slice(0, MAX_ANSWER) }))}
                      rows={2}
                      placeholder="Type your funniest answer…"
                      className="w-full resize-none rounded-xl text-white placeholder-white/40 px-3 py-3 outline-none"
                      style={{ background: 'rgba(0,0,0,0.4)', border: '2px solid #a855f7', fontFamily: fonts.body, fontSize: '1.1rem' }}
                    />
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-sm" style={{ color: remaining < 10 ? '#fca5a5' : 'rgba(255,255,255,0.5)', fontFamily: fonts.display }}>
                        {text.length}/{MAX_ANSWER}
                      </span>
                      <ClayButton size="sm" variant="purple" onClick={() => handleSubmit(p.id)} disabled={!text.trim()}>
                        Submit
                      </ClayButton>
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
