import React from 'react';
import { motion } from 'framer-motion';
import { useGame } from '../../context/GameContext.jsx';
import { CountdownTimer } from '../ui/CountdownTimer.jsx';
import BlobCharacter from '../characters/BlobCharacter.jsx';
import SpeechBubble from '../ui/SpeechBubble.jsx';
import { fonts } from '../../gameTheme.js';

// Host view while players type answers on their phones.
export default function AnsweringPhase() {
  const { payload, timer, players } = useGame();
  const a = payload.answering || {};
  const submitted = new Set(a.submittedIds || []);
  const active = players.filter((p) => !p.isAudience);

  return (
    <div className="flex flex-col items-center text-center px-6 pt-2 pb-32 w-full">
      <h2 className="text-white mb-4" style={{ fontFamily: fonts.heading, fontSize: 'clamp(2rem,5vw,3.5rem)', textShadow: '2px 2px 0 #000' }}>
        {a.isThriplash ? 'EVERYONE, ANSWER THIS!' : 'ANSWER YOUR PROMPTS!'}
      </h2>

      {a.isThriplash && a.thriPrompt && (
        <div className="w-full max-w-3xl mb-6">
          <div className="text-quipgold mb-3" style={{ fontFamily: fonts.display, fontSize: '1.5rem' }}>
            Prompt {(a.thriIndex ?? 0) + 1} of {a.thriTotal}
          </div>
          <SpeechBubble accent="#a855f7">{a.thriPrompt}</SpeechBubble>
        </div>
      )}

      <div className="my-2">
        <CountdownTimer secondsRemaining={timer.secondsRemaining} total={timer.total} size={140} />
      </div>

      <p className="text-white text-2xl mt-2" style={{ fontFamily: fonts.display }}>
        ✍️ {a.submittedCount} / {a.expectedCount} submitted
      </p>

      {/* Characters "thinking", checkmark + bounce when submitted */}
      <div className="flex flex-wrap justify-center items-end gap-6 mt-8">
        {active.map((p) => {
          const done = submitted.has(p.id);
          return (
            <div key={p.id} className="relative flex flex-col items-center">
              {done && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 14 }}
                  className="absolute -top-2 -right-1 z-10 bg-green-500 text-white rounded-full w-7 h-7 flex items-center justify-center text-sm shadow"
                >
                  ✓
                </motion.div>
              )}
              <BlobCharacter type={p.avatar} size={76} mood={done ? 'excited' : 'idle'} />
              <div className="mt-1 px-2 py-0.5 rounded-lg text-white text-sm" style={{ background: '#1a2a6e', fontFamily: fonts.display }}>
                {p.username}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
