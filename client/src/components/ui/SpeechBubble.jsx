import React from 'react';
import { motion } from 'framer-motion';
import { fonts, palette } from '../../gameTheme.js';

// Puffy 3D clay speech bubble: gradient body, soft inset highlight + drop
// shadow, little rounded "wing" nubs on the sides, and a tail at the bottom.
// Slots: children (answer text), `voters` (mini-avatar stack above), `author`
// (amber name below), `percent` (growing vote bar).
export default function SpeechBubble({
  children,
  voters = null,
  author = null,
  accent = '#f97316',
  percent = null,
  isSafety = false,
  popDelay = 0,
}) {
  return (
    <div className="flex flex-col items-center w-full">
      {voters && <div className="flex flex-wrap justify-center gap-1 mb-2 min-h-[44px] items-end">{voters}</div>}

      <motion.div
        initial={{ scale: 0, y: 24, rotate: -3, rotateX: 28 }}
        animate={{ scale: 1, y: 0, rotate: 0, rotateX: 8 }}
        transition={{ type: 'spring', stiffness: 240, damping: 14, delay: popDelay }}
        className="relative w-full"
        style={{ transformPerspective: 1000 }}
      >
        {/* side wing nubs */}
        <div className="absolute top-1/2 -left-3 -translate-y-1/2 w-7 h-12 rounded-full" style={{ background: 'linear-gradient(180deg,#f7eddc,#dcccae)', boxShadow: '0 4px 0 rgba(0,0,0,0.2)' }} />
        <div className="absolute top-1/2 -right-3 -translate-y-1/2 w-7 h-12 rounded-full" style={{ background: 'linear-gradient(180deg,#f7eddc,#dcccae)', boxShadow: '0 4px 0 rgba(0,0,0,0.2)' }} />

        <div
          className="relative rounded-[34px] px-7 py-8 text-center"
          style={{
            background: 'radial-gradient(120% 100% at 35% 20%, #fffdf6 0%, #f6ead2 55%, #e7d6b6 100%)',
            border: `4px solid ${accent}`,
            boxShadow: `0 10px 0 rgba(0,0,0,0.22), inset 0 3px 8px rgba(255,255,255,0.7), inset 0 -10px 16px rgba(0,0,0,0.08)`,
            minHeight: 130,
          }}
        >
          <p
            className="uppercase break-words"
            style={{
              fontFamily: fonts.body,
              fontWeight: 900,
              color: palette.clayText,
              fontSize: 'clamp(1.15rem, 2.5vw, 2.1rem)',
              lineHeight: 1.12,
              opacity: isSafety ? 0.65 : 1,
              fontStyle: isSafety ? 'italic' : 'normal',
              textShadow: '0 1px 0 rgba(255,255,255,0.6)',
            }}
          >
            {children}
          </p>
          {isSafety && (
            <span className="text-xs mt-1 inline-block" style={{ color: '#8a7a5a', fontFamily: fonts.body }}>
              (auto)
            </span>
          )}

          {percent !== null && (
            <div className="mt-4">
              <div className="h-5 w-full rounded-full overflow-hidden" style={{ background: 'rgba(0,0,0,0.14)', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.25)' }}>
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: `linear-gradient(180deg, ${accent}, ${accent}cc)` }}
                  initial={{ width: 0 }}
                  animate={{ width: `${percent}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
                />
              </div>
              <div className="mt-1" style={{ fontFamily: fonts.display, color: palette.clayText, fontSize: '1.6rem' }}>
                {percent}%
              </div>
            </div>
          )}

          {/* tail */}
          <div className="absolute left-10 -bottom-4" style={{ width: 0, height: 0, borderLeft: '20px solid transparent', borderRight: '8px solid transparent', borderTop: `24px solid ${accent}` }} />
          <div className="absolute left-[44px] -bottom-[7px]" style={{ width: 0, height: 0, borderLeft: '13px solid transparent', borderRight: '5px solid transparent', borderTop: '16px solid #e7d6b6' }} />
        </div>
      </motion.div>

      {author && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-5"
          style={{ fontFamily: fonts.display, color: palette.amber, fontSize: '1.4rem', textShadow: '0 2px 0 rgba(0,0,0,0.25)' }}
        >
          {author}
        </motion.div>
      )}
    </div>
  );
}
