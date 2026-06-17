// Basic profanity filter.
// Replaces flagged words with "****" before answers are displayed on the host screen.
// This is intentionally a small, hardcoded list — it is not meant to be exhaustive.

const BAD_WORDS = [
  'ass',
  'asshole',
  'bastard',
  'bitch',
  'bollocks',
  'bullshit',
  'crap',
  'damn',
  'dick',
  'dickhead',
  'douche',
  'dumbass',
  'fuck',
  'fucker',
  'fucking',
  'jackass',
  'jerkoff',
  'piss',
  'prick',
  'shit',
  'shithead',
  'slut',
  'twat',
  'wanker',
  'whore',
];

// Build one regex that matches any bad word as a whole word, case-insensitive.
// We escape each word just in case and use word boundaries so "class" isn't caught by "ass".
const escaped = BAD_WORDS.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
const profanityRegex = new RegExp(`\\b(${escaped.join('|')})\\b`, 'gi');

/**
 * Replace any profanity in the supplied text with asterisks of equal length.
 * @param {string} text
 * @returns {string}
 */
function filterProfanity(text) {
  if (!text || typeof text !== 'string') return text;
  return text.replace(profanityRegex, (match) => '*'.repeat(match.length));
}

module.exports = { filterProfanity, BAD_WORDS };
