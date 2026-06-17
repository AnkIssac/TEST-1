import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useGame } from '../../context/GameContext.jsx';
import CharacterAvatar from '../characters/CharacterAvatar.jsx';
import { fonts } from '../../gameTheme.js';

// Player voting. Authors of the current prompt are locked out (character covers
// its eyes). Otherwise: tappable speech-bubble buttons, one vote, live counts.
export default function VotingPanel() {
  const { me, payload, voteCounts, actions } = useGame();
  const prompt = payload?.prompt;
  const [choice, setChoice] = useState(null);

  useEffect(() => {
    setChoice(null);
  }, [prompt?.id]);

  if (!prompt) return null;
  const myId = me?.playerId;
  const answers = prompt.answers || [];
  const iAmAuthor = answers.some((a) => a.optionId === myId);
  const counts = voteCounts && voteCounts.promptId === prompt.id ? voteCounts.counts : {};

  if (iAmAuthor) {
    return (
      <div className="px-6 text-center text-white mt-16">
        <motion.div animate={{ rotate: [0, -3, 3, 0] }} transition={{ duration: 1.5, repeat: Infinity }}>
          <CharacterAvatar avatar={me.avatar} color={me.color} size={120} mood="sad" />
        </motion.div>
        <h2 className="mt-4 text-quipgold" style={{ fontFamily: fonts.heading, fontSize: '1.6rem' }}>You wrote one of these —</h2>
        <p className="text-xl mt-1" style={{ fontFamily: fonts.display }}>no peeking, no voting!</p>
      </div>
    );
  }

  function vote(optionId) {
    if (choice) return;
    setChoice(optionId);
    actions.submitVote(me.roomCode, prompt.id, optionId);
  }
  const locked = !!choice;

  return (
    <div className="px-4 pb-10">
      <p className="text-white text-lg text-center mt-4 mb-5" style={{ fontFamily: fonts.body, fontWeight: 800 }}>
        {prompt.text}
      </p>

      {locked && <div className="text-center text-green-300 mb-4" style={{ fontFamily: fonts.display, fontSize: '1.3rem' }}>VOTED! 👍</div>}

      <div className="space-y-3 max-h-[68vh] overflow-y-auto no-scrollbar">
        {answers.map((a) => {
          const isChoice = choice === a.optionId;
          const count = counts[a.optionId] || 0;
          return (
            <motion.button
              key={a.optionId}
              onClick={() => vote(a.optionId)}
              disabled={locked}
              whileTap={locked ? {} : { scale: 0.97 }}
              animate={isChoice ? { scale: [1, 1.06, 1] } : {}}
              className="w-full text-left rounded-[22px] px-4 py-4"
              style={{
                background: isChoice ? 'linear-gradient(180deg,#dff7e0,#bdecc2)' : 'linear-gradient(180deg,#fffaf0,#f0e4cf)',
                border: `3px solid ${isChoice ? '#22c55e' : '#c79a5a'}`,
                boxShadow: '0 5px 0 rgba(0,0,0,0.25)',
                opacity: locked && !isChoice ? 0.5 : 1,
              }}
            >
              <div className="flex items-center justify-between gap-3">
                <span style={{ fontFamily: fonts.body, fontWeight: 800, color: '#2a1a0a', fontStyle: a.isSafety ? 'italic' : 'normal', opacity: a.isSafety ? 0.7 : 1 }}>
                  {a.text}
                  {a.isSafety && <span className="text-xs ml-2 opacity-60">(auto)</span>}
                </span>
                {locked && <span style={{ fontFamily: fonts.display, color: '#c07a20', fontSize: '1.3rem' }}>{count}</span>}
              </div>
            </motion.button>
          );
        })}
      </div>

      {locked && <p className="text-center text-white/50 text-sm mt-4" style={{ fontFamily: fonts.body }}>Live votes update in real time…</p>}
    </div>
  );
}
