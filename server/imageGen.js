// imageGen.js
// DALL-E 3 image generation with a graceful fallback chain. This module holds
// NO game state. It must NEVER throw and NEVER block the game: every path
// resolves to { imageUrl, skipped }. When no API key is configured, or the
// network is blocked/slow, or OpenAI errors, we fall back to a random
// picsum.photos image so the reveal always has something to show.

const OPENAI_URL = 'https://api.openai.com/v1/images/generations';

function picsumFallback() {
  return `https://picsum.photos/seed/${Date.now()}-${Math.floor(Math.random() * 1e6)}/600/400`;
}

// Wrap the raw quip in the chosen art direction (host-configurable style).
function styleImagePrompt(prompt, style) {
  const clean = (prompt || '').toString().trim().slice(0, 600) || 'a silly party game moment';
  const art = (style || 'claymation diorama').toString().trim().slice(0, 80);
  return (
    `Cute ${art}, stop-motion style, soft studio lighting, colorful and goofy, of: ` +
    clean +
    '. No text, no words, no letters.'
  );
}

/**
 * Generate an image for a prompt.
 * @param {string} prompt - raw description (e.g. the winning quip)
 * @param {{ timeoutMs?: number }} [opts]
 * @returns {Promise<{ imageUrl: string, skipped: boolean }>} always resolves
 */
async function generateImage(prompt, opts = {}) {
  const timeoutMs = opts.timeoutMs || 8000;
  const key = process.env.OPENAI_API_KEY;

  // No key configured -> immediate fallback, no network attempt.
  if (!key) {
    return { imageUrl: picsumFallback(), skipped: true };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(OPENAI_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'dall-e-3',
        prompt: styleImagePrompt(prompt, opts.style),
        n: 1,
        size: '1024x1024',
      }),
    });

    if (!res.ok) {
      return { imageUrl: picsumFallback(), skipped: true };
    }
    const data = await res.json();
    const url = data && data.data && data.data[0] && data.data[0].url;
    if (!url) {
      return { imageUrl: picsumFallback(), skipped: true };
    }
    return { imageUrl: url, skipped: false };
  } catch (err) {
    // Abort (timeout), network blocked, JSON error — all degrade gracefully.
    return { imageUrl: picsumFallback(), skipped: true };
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { generateImage, styleImagePrompt };
