import React from 'react';

// CSS-only geometric avatars. Each shape is produced with clip-path (no images).
const CLIP_PATHS = {
  triangle: 'polygon(50% 0%, 0% 100%, 100% 100%)',
  square: 'polygon(0 0, 100% 0, 100% 100%, 0 100%)',
  diamond: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)',
  pentagon: 'polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%)',
  hexagon: 'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)',
  star: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)',
  heart:
    'path("M12 21s-8.5-5.6-8.5-11.2C3.5 6.4 6 4 9 4c1.9 0 3 1 3 1s1.1-1 3-1c3 0 5.5 2.4 5.5 5.8C20.5 15.4 12 21 12 21z")',
};

/**
 * @param {string} shape - one of circle/triangle/square/star/diamond/hexagon/pentagon/heart, or "audience"
 * @param {string} color - hex color
 * @param {number} size  - px size
 */
export default function Avatar({ shape = 'circle', color = '#888', size = 40 }) {
  if (shape === 'audience') {
    return (
      <span
        className="inline-flex items-center justify-center rounded-full bg-gray-500/40"
        style={{ width: size, height: size, fontSize: size * 0.55 }}
        aria-label="Audience member"
      >
        👥
      </span>
    );
  }

  if (shape === 'circle') {
    return (
      <span
        className="inline-block rounded-full"
        style={{ width: size, height: size, backgroundColor: color }}
        aria-hidden
      />
    );
  }

  if (shape === 'heart') {
    // Use an SVG path for a clean heart.
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        aria-hidden
        style={{ display: 'inline-block' }}
      >
        <path
          d="M12 21s-8.5-5.6-8.5-11.2C3.5 6.4 6 4 9 4c1.9 0 3 1 3 1s1.1-1 3-1c3 0 5.5 2.4 5.5 5.8C20.5 15.4 12 21 12 21z"
          fill={color}
        />
      </svg>
    );
  }

  return (
    <span
      className="inline-block"
      style={{
        width: size,
        height: size,
        backgroundColor: color,
        clipPath: CLIP_PATHS[shape] || 'none',
      }}
      aria-hidden
    />
  );
}
