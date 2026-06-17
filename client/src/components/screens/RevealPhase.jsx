import React from 'react';
import { motion } from 'framer-motion';
import { useGame } from '../../context/GameContext.jsx';
import SpeechBubble from '../ui/SpeechBubble.jsx';
import { MiniAvatar } from '../characters/CharacterAvatar.jsx';
import ImageRevealFrame from '../ui/ImageRevealFrame.jsx';
import QuiplashAnimation from '../../components/QuiplashAnimation.jsx';
import { fonts } from '../../gameTheme.js';

const RAINBOW = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#a855f7', '#ec4899'];
function accentFor(idx, isThriplash) {
  if (isThriplash) return RAINBOW[idx % RAINBOW.length];
  return idx === 0 ? '#f97316' : '#a855f7';
}

export default function RevealPhase() {
  const { payload, revealImage, narratorQuip } = useGame();
  const r = payload.results;
  if (!r) return null;

  return (
    <div className="flex flex-col items-center text-center px-6 pt-2 pb-32 w-full">
      {r.anyQuiplash && <QuiplashAnimation text={r.isItAQuiplash ? "IT'S A QUIPLASH!" : 'QUIPLASH!'} />}

      <h2
        className="text-quipgold mb-6 max-w-4xl"
        style={{ fontFamily: fonts.heading, fontSize: 'clamp(1.5rem,4vw,3rem)', textShadow: '2px 2px 0 #000' }}
      >
        {r.promptText}
      </h2>

      <div className={`w-full max-w-5xl grid gap-8 mb-8 ${r.breakdown.length > 2 ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-2'}`}>
        {r.breakdown.map((b, idx) => (
          <div key={b.optionId} className="relative">
            <SpeechBubble
              accent={accentFor(idx, r.isThriplash)}
              isSafety={b.isSafety}
              percent={b.percent}
              voters={
                <div className="flex flex-wrap justify-center gap-1 items-end min-h-[40px]">
                  {(b.voters || []).map((v, i) => (
                    <MiniAvatar key={i} avatar={v.avatar} size={36} delay={i * 0.08} />
                  ))}
                </div>
              }
              author={
                <span>
                  {b.authorName} {b.isAudience ? '👥' : ''}
                </span>
              }
            >
              {b.text}
            </SpeechBubble>

            {/* +points float */}
            <motion.div
              initial={{ opacity: 0, y: 0 }}
              animate={{ opacity: [0, 1, 1, 0], y: [-4, -36, -56, -76] }}
              transition={{ duration: 1.6, delay: 0.6 }}
              className="absolute left-1/2 -translate-x-1/2 top-1/2 pointer-events-none"
              style={{ fontFamily: fonts.display, color: '#22c55e', fontSize: '2rem', textShadow: '1px 1px 0 #000' }}
            >
              +{b.points}
            </motion.div>

            {b.quiplash && (
              <div className="mt-2 text-quipgold" style={{ fontFamily: fonts.heading }}>
                QUIPLASH! +500
              </div>
            )}
          </div>
        ))}
      </div>

      {/* AI image reveal + narrator quip caption */}
      <ImageRevealFrame image={revealImage} caption={narratorQuip} />
    </div>
  );
}
