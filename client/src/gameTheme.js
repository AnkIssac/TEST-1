// gameTheme.js — central clay/playdough design tokens.
// Per-screen background "variants" + the palette + font families. Screens and
// SwirlyBackground read themeFor(gameState, round) to stay consistent.

export const fonts = {
  heading: "'Luckiest Guy', 'Lilita One', system-ui, sans-serif", // titles, round labels
  display: "'Chewy', 'Fredoka One', system-ui, sans-serif", // names, scores, UI labels
  body: "'Nunito', system-ui, sans-serif", // prompts, answers, body
};

export const palette = {
  clayCream: '#f4e9d8',
  clayText: '#2a1a0a',
  amber: '#c07a20',
  gold: '#ffd23f',
  orange: '#f97316',
  purple: '#a855f7',
  nameplate: '#1a2a6e',
  badge: '#1a1a2e',
};

// Each variant fully describes a swirly background: base + two swirl tones,
// the pattern style, and the accent used for titles on that screen.
export const variants = {
  green: {
    base: '#1a4a1a',
    swirl1: '#2d6b2d',
    swirl2: '#3a8c3a',
    pattern: 'swirl',
    title: '#ffe9a8',
  },
  maroon: {
    base: '#3b1010',
    swirl1: '#5a1a1a',
    swirl2: '#7a2222',
    pattern: 'starburst',
    title: '#ffd9b0',
  },
  blue: {
    base: '#0a1a4a',
    swirl1: '#1a2d6b',
    swirl2: '#26409a',
    pattern: 'swirl',
    title: '#ffd23f',
  },
  purple: {
    base: '#1a0a3b',
    swirl1: '#2d145a',
    swirl2: '#3f1f8a',
    pattern: 'swirl',
    title: '#e9d5ff',
  },
  burgundy: {
    base: '#4a0a1a',
    swirl1: '#6b1226',
    swirl2: '#8c1a33',
    pattern: 'starburst',
    title: '#ffd23f',
  },
  hotpink: {
    base: '#d44a7a',
    swirl1: '#e85a8a',
    swirl2: '#ff7aa8',
    pattern: 'soft',
    title: '#ffffff',
  },
};

// Map a game state (+ round) to a background variant key.
export function themeKeyFor(gameState, round) {
  const isThri = round === 3;
  switch (gameState) {
    case 'LOBBY':
      return 'green';
    case 'ROUND_START':
      return isThri ? 'burgundy' : 'maroon';
    case 'ANSWERING':
    case 'COLLECTING':
      return isThri ? 'burgundy' : 'maroon';
    case 'REVEAL_PROMPT':
    case 'VOTING':
    case 'REVEAL_VOTES':
      return 'blue';
    case 'SCOREBOARD':
      return 'purple';
    case 'WINNER_SCREEN':
      return 'hotpink';
    default:
      return 'green';
  }
}

export function themeFor(gameState, round) {
  return variants[themeKeyFor(gameState, round)];
}

// Server avatar name -> intrinsic clay character base color (for fallbacks).
export const characterColors = {
  droplet: '#4aa3df',
  brick: '#e8836b',
  blob: '#a25fd6',
  crescent: '#f2c14e',
  pebble: '#5bb567',
  wedge: '#3fb6ad',
  nugget: '#e85aa8',
  splat: '#f08a3c',
  ghost: '#b8bcc8',
};
