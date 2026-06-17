import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { fonts } from '../../gameTheme.js';

// AI image pop-up inside a clay picture frame.
//  - no image yet  -> "Developing…" shimmer placeholder
//  - image present  -> whoosh + scale/rotate pop-in
//  - <img onError>  -> clay placeholder (never a broken-image icon)
export default function ImageRevealFrame({ image, caption }) {
  const [errored, setErrored] = useState(false);
  useEffect(() => {
    setErrored(false);
  }, [image && image.imageUrl]);

  const hasImage = image && image.imageUrl && !errored;

  return (
    <div className="flex flex-col items-center">
      <div
        className="relative rounded-[24px] p-3"
        style={{
          background: 'linear-gradient(180deg, #c79a5a 0%, #9c7038 100%)',
          border: '6px solid #7a5526',
          boxShadow: '0 10px 0 rgba(0,0,0,0.3), inset 0 2px 6px rgba(255,255,255,0.3)',
          width: 'min(78vw, 460px)',
        }}
      >
        <div className="relative rounded-[14px] overflow-hidden bg-[#2a1a0a]" style={{ aspectRatio: '3 / 2' }}>
          <AnimatePresence mode="wait">
            {hasImage ? (
              <motion.img
                key={image.imageUrl}
                src={image.imageUrl}
                alt="reveal"
                onError={() => setErrored(true)}
                initial={{ scale: 0.2, rotate: -12, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 220, damping: 16 }}
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <motion.div
                key="placeholder"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex flex-col items-center justify-center"
                style={{
                  background:
                    'repeating-linear-gradient(45deg, #3a2a14 0 14px, #4a361c 14px 28px)',
                }}
              >
                {errored ? (
                  <>
                    <div className="text-5xl mb-2">🎨</div>
                    <div className="text-white/70" style={{ fontFamily: fonts.display }}>
                      Art unavailable
                    </div>
                  </>
                ) : (
                  <>
                    <div className="animate-spin360 h-10 w-10 rounded-full border-4 border-white/20 border-t-[#ffd23f]" />
                    <div className="mt-3 text-white/80" style={{ fontFamily: fonts.display }}>
                      Developing…
                    </div>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {caption && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-3 text-center max-w-[460px] px-4 italic"
          style={{ fontFamily: fonts.body, color: '#ffe9a8', fontSize: '1.05rem' }}
        >
          “{caption}”
        </motion.div>
      )}
    </div>
  );
}
