import React from 'react';

// Full-screen flash with giant gold "QUIPLASH!" text + CSS star-burst.
// Pure CSS animation (no canvas), driven by keyframes in index.html.
export default function QuiplashAnimation({ text = 'QUIPLASH!' }) {
  const rays = Array.from({ length: 16 });
  return (
    <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden animate-flash-bg">
      {/* Star burst */}
      <div className="absolute inset-0 flex items-center justify-center">
        {rays.map((_, i) => (
          <span
            key={i}
            className="starburst-ray absolute top-1/2 left-1/2 text-quipgold"
            style={{ '--rot': `${(360 / rays.length) * i}deg`, fontSize: '2.5rem' }}
          >
            ★
          </span>
        ))}
      </div>
      {/* Giant text */}
      <h1
        className="animate-quiplash font-display text-quipgold text-center leading-none"
        style={{
          fontSize: 'min(22vw, 12rem)',
          textShadow: '0 0 30px rgba(255,210,63,0.9), 0 8px 0 rgba(0,0,0,0.3)',
          WebkitTextStroke: '3px rgba(0,0,0,0.25)',
        }}
      >
        {text}
      </h1>
    </div>
  );
}
