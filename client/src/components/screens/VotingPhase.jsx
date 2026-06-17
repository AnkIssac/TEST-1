import React from 'react';
import { motion } from 'framer-motion';
import { useGame } from '../../context/GameContext.jsx';
import { CountdownTimer } from '../ui/CountdownTimer.jsx';
import SpeechBubble from '../ui/SpeechBubble.jsx';
import BlobCharacter from '../characters/BlobCharacter.jsx';
import { fonts } from '../../gameTheme.js';

const RAINBOW = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#a855f7', '#ec4899'];
function accentFor(idx, isThriplash) {
  if (isThriplash) return RAINBOW[idx % RAINBOW.length];
  return idx === 0 ? '#f97316' : '#a855f7';
}

// Anonymous voter blobs that stack above a bubble during live voting.
function VoterStack({ count }) {
  return (
    <div className="flex flex-wrap justify-center gap-1 items-end min-h-[40px]">
      {Array.from({ length: count }).map((_, i) => (
        <motion.div key={i} initial={{ scale: 0, y: -12 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 500, damping: 16 }}>
          <BlobCharacter type="blob" size={34} animate={false} />
        </motion.div>
      ))}
    </div>
  );
}

export default function VotingPhase() {
  const { gameState, payload, timer, voteCounts } = useGame();
  const prompt = payload.prompt;
  if (!prompt) return null;
  const isThriplash = payload.isThriplash;
  const isVoting = gameState === 'VOTING';
  const counts = voteCounts && voteCounts.promptId === prompt.id ? voteCounts.counts : {};
  const answers = prompt.answers || [];

  return (
    <div className="flex flex-col items-center text-center px-6 pt-2 pb-32 w-full">
      <div className="text-white/70 mb-1" style={{ fontFamily: fonts.display }}>
        Prompt {payload.promptNumber} of {payload.promptTotal}
      </div>
      <h2
        className="text-quipgold mb-6 max-w-4xl"
        style={{ fontFamily: fonts.heading, fontSize: 'clamp(1.8rem, 4.5vw, 3.5rem)', textShadow: '2px 2px 0 #000, 4px 4px 0 rgba(0,0,0,0.3)' }}
      >
        {prompt.text}
      </h2>

      {isVoting && (
        <div className="mb-6">
          <CountdownTimer secondsRemaining={timer.secondsRemaining} total={timer.total} size={104} />
        </div>
      )}

      <div className={`w-full max-w-5xl grid gap-6 ${answers.length > 2 ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-2'}`}>
        {answers.map((ans, idx) => (
          <SpeechBubble
            key={ans.optionId}
            accent={accentFor(idx, isThriplash)}
            isSafety={ans.isSafety}
            popDelay={idx * 0.12}
            voters={isVoting ? <VoterStack count={counts[ans.optionId] || 0} /> : null}
          >
            {ans.text}
          </SpeechBubble>
        ))}
      </div>

      <p className="text-white text-2xl mt-8" style={{ fontFamily: fonts.display }}>
        {isVoting ? '📱 Vote on your device!' : 'Get ready to vote…'}
      </p>
    </div>
  );
}
