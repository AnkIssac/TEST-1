// promptGen.js
// Optional AI-generated prompt bank via the OpenAI Chat Completions API. Holds
// no game state. Returns { standard:[], thriplash:[] } or null on any failure
// (no key, network blocked, timeout, bad JSON) — callers fall back to the
// built-in static bank, so the game always works.

const OPENAI_URL = 'https://api.openai.com/v1/chat/completions';

function sanitize(list, requireBlank) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (let item of list) {
    if (typeof item !== 'string') continue;
    let s = item.trim().replace(/\s+/g, ' ');
    if (!s) continue;
    if (requireBlank && !s.includes('_')) s += ': ___'; // enforce fill-in-the-blank shape
    if (s.length > 120) continue;
    const key = s.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
  }
  return out;
}

/**
 * Generate fresh prompts. Always resolves (never throws).
 * @param {{ standardCount?: number, thriplashCount?: number, timeoutMs?: number }} [opts]
 * @returns {Promise<{ standard: string[], thriplash: string[] } | null>}
 */
async function generatePrompts(opts = {}) {
  const standardCount = opts.standardCount || 36;
  const thriplashCount = opts.thriplashCount || 12;
  const timeoutMs = opts.timeoutMs || 12000;
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(OPENAI_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 1.05,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'You write short, original, very funny party-game prompts in the style of Quiplash. ' +
              'Keep them clean-ish (PG-13): absurd and specific, never hateful or explicit. ' +
              'STANDARD prompts are fill-in-the-blank that END with "___". ' +
              'THRIPLASH prompts are imperative openers like "Name..." or "Invent..." with NO blank.',
          },
          {
            role: 'user',
            content:
              `Return JSON only with this exact shape: {"standard": string[], "thriplash": string[]}. ` +
              `Provide ${standardCount} standard prompts (each ending in "___") and ${thriplashCount} thriplash prompts. ` +
              `All unique, no numbering, no commentary.`,
          },
        ],
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!content) return null;
    const parsed = JSON.parse(content);
    const standard = sanitize(parsed.standard, true);
    const thriplash = sanitize(parsed.thriplash, false);
    if (standard.length < 3) return null; // not enough to be useful
    return { standard, thriplash };
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { generatePrompts };
