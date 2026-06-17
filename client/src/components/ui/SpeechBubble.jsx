import React from 'react';
import { motion } from 'framer-motion';
import { fonts, palette } from '../../gameTheme.js';

// Off-white clay speech bubble with a tail at the bottom. Used for answer cards
// during voting/reveal. Slots: children (answer text), `voters` (mini-avatar
// stack above), `author` (amber name below), and an optional growing vote bar.
export default function SpeechBubble({
  children,
  voters = null,
  author = null,
  accent = '#f97316',
  percent = null, // when set, render a growing bar + %
  isSafety = false,
  popDelay = 0,
}) {
  return (
    <div className="flex flex-col items-center w-full">
      {/* Voter avatars stack above the bubble */}
      {voters && <div className="flex flex-wrap justify-center gap-1 mb-2 min-h-[44px] items-end">{voters}</div>}

      <motion.div
        initial={{ scale: 0, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 16, delay: popDelay }}
        className="relative w-full"
      >
        <div
          className="relative rounded-[28px] px-6 py-7 text-center"
          style={{
            background: 'linear-gradient(180deg, #fffaf0 0%, #f0e4cf 100%)',
            border: `4px solid ${accent}`,
            boxShadow: '0 8px 0 rgba(0,0,0,0.25)',
            minHeight: 120,
          }}
        >
          <p
            className="uppercase break-words"
            style={{
              fontFamily: fonts.body,
              fontWeight: 800,
              color: palette.clayText,
              fontSize: 'clamp(1.1rem, 2.4vw, 2rem)',
              lineHeight: 1.15,
              opacity: isSafety ? 0.65 : 1,
              fontStyle: isSafety ? 'italic' : 'normal',
            }}
          >
            {children}
          </p>
          {isSafety && (
            <span className="text-xs mt-1 inline-block" style={{ color: '#8a7a5a', fontFamily: fonts.body }}>
              (auto)
            </span>
          )}

          {/* Growing vote bar after voting closes */}
          {percent !== null && (
            <div className="mt-4">
              <div className="h-4 w-full rounded-full overflow-hidden" style={{ background: 'rgba(0,0,0,0.12)' }}>
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: accent }}
                  initial={{ width: 0 }}
                  animate={{ width: `${percent}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
                />
              </div>
              <div className="mt-1" style={{ fontFamily: fonts.display, color: palette.clayText, fontSize: '1.5rem' }}>
                {percent}%
              </div>
            </div>
          )}

          {/* Bubble tail */}
          <div
            className="absolute left-1/2 -bottom-3 -translate-x-1/2"
            style={{
              width: 0,
              height: 0,
              borderLeft: '18px solid transparent',
              borderRight: '18px solid transparent',
              borderTop: `20px solid ${accent}`,
            }}
          />
          <div
            className="absolute left-1/2 -bottom-[6px] -translate-x-1/2"
            style={{
              width: 0,
              height: 0,
              borderLeft: '12px solid transparent',
              borderRight: '12px solid transparent',
              borderTop: '14px solid #f0e4cf',
            }}
          />
        </div>
      </motion.div>

      {/* Author name (amber) below the tail */}
      {author && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-4"
          style={{ fontFamily: fonts.display, color: palette.amber, fontSize: '1.25rem' }}
        >
          {author}
        </motion.div>
      )}
    </div>
  );
}
