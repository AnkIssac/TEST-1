# QuipLash — Real-Time Multiplayer Party Game (clay edition)

A full-stack, real-time multiplayer party game in the style of the classic
"type a funny answer, then vote on the best one" format — with a hand-made
**clay / playdough / stop-motion** look, cartoon clay characters, and an
**AI-generated picture reveal** after every prompt. One big **Host Screen**
(your TV/monitor) runs the game; everyone else plays from their phones at
**ankgames.tv**.

- **Backend:** Node.js + Express + Socket.IO (WebSocket real-time, server-authoritative)
- **Frontend:** React (Vite) + Tailwind CSS + Framer Motion, with **real 3D clay
  characters** (Three.js / React Three Fiber) at the hero moments
- **AI images:** OpenAI DALL·E 3 via a server route, with a graceful picsum fallback
- **AI prompts:** optional fresh prompt generation per game (gpt‑4o‑mini), with the
  built‑in 170+‑prompt bank as fallback
- **No database** — all game state lives in server memory
- **Two UIs:** Host screen at `/host`, player screen at `/` (join) and `/play` (gameplay)
- **Scan‑to‑join QR code**, host game settings, emoji reactions, end‑game awards,
  Play‑Again, background music, and resilient host/player reconnection

---

## Quick Start

### 1. Install (single command)

```bash
npm install
```

npm workspaces means this one install pulls in **both** the server and client
dependencies.

### 2. (Optional) Configure AI images

```bash
cp .env.example .env
# then edit .env and set your key:
# OPENAI_API_KEY=sk-...
```

If no key is set, the game still runs — image reveals use placeholder art from
`picsum.photos`, and if even that is unreachable a clay placeholder is shown.
Image generation is fully non-blocking: the game never waits on it.

### 3. Development (two live-reloading servers)

```bash
npm run dev
```

- Server (Express + Socket.IO) on **http://localhost:3001**
- Client (Vite dev server) on **http://localhost:5173** (proxies `/socket.io` and `/api`)

Open:

- **Host screen:** http://localhost:5173/host
- **Players:** http://localhost:5173/ on each phone

> On phones, replace `localhost` with your computer's LAN IP
> (e.g. `http://192.168.1.20:5173`) so devices on the same Wi-Fi can connect.

### 4. Production (single server)

```bash
npm run build   # builds the React client into client/dist
npm start       # serves everything from Express on port 3001
```

Then open **http://localhost:3001/host** and players join at **http://localhost:3001/**.

---

## How to Play

1. **Open the host screen** (`/host`) on a big shared display. A 4-letter
   **room code** appears in the top-right `ankgames.tv` badge, plus a **QR code**
   in the lobby.
2. **Players join** from their phones — either **scan the QR** (the code is
   pre-filled) or go to the site root (`/`) and type the room code + a username
   (max 16 chars). Each gets a unique **clay character**.
3. Need **3–8 players** to start. Anyone beyond 8 (or who joins after the game
   begins) becomes an **Audience** ghost — they can vote but can't win.
4. The host can tweak **Game Settings** (number of rounds 2–5, answer/vote timer
   lengths, and the AI image art style), then presses **START GAME**.

### Rounds 1 & 2 — Standard

- Each player gets **2 prompts** privately, each also answered by one other
  player. Type your funniest answer (a "Quip") in **60 seconds** (max 45 chars).
  No answer in time = a random **Safety Quip**.
- Answers appear on the host screen as **clay speech bubbles** (anonymously).
  Everyone **except the two authors** votes (Audience too), with a **30-second**
  timer. Voter blobs stack above each bubble as votes come in.
- Scoring: **100 points per vote**. Win **every** vote = the **QUIPLASH bonus**
  (+500). An exact **50/50** split is an **"IT'S A QUIPLASH!"** and both authors
  get the bonus. Safety Quips can't earn the bonus.
- After voting closes: author names + vote bars reveal, and an **AI image** of
  the winning answer pops into a clay picture frame with a snarky narrator quip.

### Round 3 — Thriplash

- **Everyone answers the same 3 prompts** (one at a time, **90 seconds** each).
- Vote among **all** answers (you can't vote for your own). **200 points per
  vote** (double stakes). A clean sweep still earns the Quiplash bonus.
- The scoreboard after Round 3 is the **Winner Screen** — the champion's clay
  character stands on a giant clay hand wearing a gold crown, with confetti.
  Ties = co-winners.

---

## Visual / Design System

- **Clay/playdough aesthetic** everywhere: animated swirling backgrounds (a
  different palette per screen — green lobby, maroon answering, blue voting,
  purple scoreboard, burgundy Thriplash, hot-pink winner), extruded clay
  headings, and chunky clay buttons.
- **8 SVG clay characters** (Droplet, Brick, Blob, Crescent, Pebble, Wedge,
  Nugget, Splat) — each with an `feTurbulence` clay texture, eyes/mouth with
  personality, and idle/excited/sad animations. Audience members are gray
  ghosts. Characters are assigned **in join order** and scale crisply at any size.
- **Real 3D clay characters** (Three.js / R3F) at the hero moments — the host
  lobby (shared canvas), the winner on a giant clay hand with a gold crown, and
  the player's own character — with an automatic SVG fallback if WebGL is
  unavailable. 3D code is lazy-loaded so the main bundle stays small.
- **Fonts:** Luckiest Guy (titles), Chewy (names/scores/UI), Nunito (body).
- **Animations** via Framer Motion + CSS keyframes: character walk-ins, speech
  bubble pop-ins, voter-avatar stacks, growing vote bars, "+N" point floats,
  staggered scoreboard slide-ins, the gold **QUIPLASH!** flash + star burst, the
  AI image whoosh-in, the winner crown drop, and a JS-canvas confetti system.

---

## Game Flow (server-authoritative state machine)

```
LOBBY → ROUND_START → ANSWERING → COLLECTING →
  REVEAL_PROMPT → VOTING → REVEAL_VOTES → [next prompt or]
SCOREBOARD → [next round or] WINNER_SCREEN
```

Every transition is broadcast via the unified `game_state_update` socket event
with all the data clients need to render. Clients are dumb renderers — they never
compute scores or run the clock.

### Socket events

**Client → Server:** `create_room` / `attach_host` (host), `join_game`,
`start_game` (host), `submit_answer`, `submit_vote`, `host_next` / `host_skip` /
`host_kick` / `host_end` / `host_settings` / `host_play_again` (host),
`emoji_reaction`.

**Server → Client:** `game_state_update { state, payload }` (payload includes
`hostConnected`, `settings`, and on the winner screen `winners` + `awards`),
`player_joined { players[] }`, `timer_tick { secondsRemaining }`,
`vote_update { promptId, voteCounts }`, `image_ready { promptId, imageUrl, skipped }`,
`emoji_burst { emoji, avatar }`, plus `joined`, `your_prompts`, `room_created`,
`host_attached`, `host_error`, `kicked`, `game_ended`.

### HTTP routes

- `GET /api/health` — `{ ok, rooms }`
- `POST /api/generate-image` `{ prompt }` → `{ imageUrl, skipped }` (DALL·E 3 or
  picsum fallback). The game also drives image generation internally during the
  reveal, so it stays fully server-authoritative.

---

## AI Image Generation

After voting closes on each prompt, the server picks the winning quip (or both
answers for a 50/50 Quiplash), wraps it in a clay art-direction prompt, and asks
DALL·E 3 for an image — **fire-and-forget with an 8-second timeout**. When it
returns, an `image_ready` event pops the picture into the clay frame. If the host
advances first, the stale image is dropped (race-guarded by prompt id). Missing
key, network errors, or timeouts all fall back to picsum, and a broken image URL
falls back to a clay placeholder. The game never blocks on any of this.

---

## Host Controls

Discreet clay buttons in the bottom-right of the host screen:

- **Skip / Next / Continue** — skip the current timer or advance to the next phase
  (host‑driven phases also auto‑advance after a fallback timeout, so the game
  never stalls if the host is idle).
- **Music** — toggle the synthesized background music loop.
- **Kick** — remove a player (their socket actually leaves the room channel).
- **End** — end the game for everyone.

---

## Project Structure

```
quiplash-clone/
├── server/
│   ├── index.js            # Express + Socket.IO + /api/generate-image
│   ├── gameManager.js      # All game state, rounds, scoring, timers, awards,
│   │                       #   host-grace/reconnect, image + AI-prompt wiring
│   ├── prompts.js          # 170+ prompts (standard + Thriplash)
│   ├── promptGen.js        # Optional AI prompt generation (gpt-4o-mini), safe fallback
│   ├── imageGen.js         # DALL·E 3 call + picsum/no-key fallback (never throws)
│   ├── narratorQuips.js    # 20 snarky reveal captions
│   └── profanityFilter.js  # Hardcoded profanity filter
├── client/
│   ├── index.html          # Google Fonts + keyframe animations
│   ├── vite.config.js      # Dev proxy for /socket.io and /api
│   └── src/
│       ├── main.jsx, App.jsx, socket.js, gameTheme.js
│       ├── context/GameContext.jsx        # hooks + Context state (no Redux)
│       ├── utils/sound.js                 # playSound + Web Audio beep
│       └── components/
│           ├── HostScreen.jsx             # host dispatcher (+ reconnect/attach)
│           ├── PlayerScreen.jsx           # player dispatcher (+ reconnect/leave)
│           ├── WinnerScreen.jsx, QuiplashAnimation.jsx
│           ├── characters/  BlobCharacter (SVG), Character3D + Character3DLazy
│           │                (Three.js), CharacterAvatar, GhostCharacter
│           ├── ui/          SpeechBubble, ClayButton, ClayTitle, RoomCodeBadge,
│           │                CountdownTimer, SwirlyBackground, ConfettiCanvas,
│           │                ImageRevealFrame, EmojiOverlay
│           ├── screens/     Lobby (QR), RoundAnnouncement, Thriplash, AnsweringPhase,
│           │                VotingPhase, RevealPhase, ScoreboardScreen, WinnerScreen (awards)
│           └── player/      JoinScreen, WaitingRoom, AnswerInput, VotingPanel,
│                            ResultsReaction, PlayerScoreboard, EmojiBar
├── .env.example            # OPENAI_API_KEY=
├── package.json            # root scripts + workspaces
└── README.md
```

---

## Party features

- **Scan-to-join QR** in the host lobby (encodes `/?room=CODE`, pre-fills the code).
- **Host game settings** (lobby): rounds 2–5 (the last is always Thriplash),
  answer/vote timer lengths, and the DALL·E art style.
- **Emoji reactions** — players/audience tap emojis that float up over the host screen.
- **End-game awards** — fun superlatives (Crowd Favorite 🔥, Quiplash Machine ⚡,
  Sharpshooter 🎯, Swing & a Miss 🙈) computed from per-player stats.
- **Play Again** keeps players and the no-repeat prompt history across games.
- **Background music** — a synthesized ambient loop the host can toggle; players
  have their own 🔊 mute (persisted).

## Resilience

- **Host disconnect grace** — a dropped/refreshed host does **not** end the game;
  the room survives ~45s and the host screen **reattaches** to it (room code in
  `localStorage`), so a refresh resumes mid-game. Players see a "host reconnecting"
  banner meanwhile.
- **Player reconnect** — auto-rejoin on a dropped socket, and a full page reload
  restores the session from `localStorage` (recent sessions auto-rejoin).
- **No stalls** — host-driven phases (results / scoreboard) auto-advance after a
  fallback timeout; the host can advance sooner.
- **Clean leave** — "Back to Join"/Leave fully resets client state (no bounce),
  and kicked players' sockets actually leave the room channel.

## Notes

- Mobile-first player UI (max-width 480px); built for iOS Safari and Android Chrome.
- All client state uses React hooks + Context; every component is functional.
- Disconnect handling: disconnected players are marked offline, their missing
  answers become Safety Quips, and they can **rejoin with the same name** to resume.
- Server-authoritative timers; the host shows a depleting SVG ring, players a top bar.
- Synthesized Web Audio SFX (whip-crack on QUIPLASH, pops, fanfares, whoosh on the
  image reveal) + an ambient music loop — no audio files shipped.
- Accessibility: labelled inputs, focus-visible rings, aria-labels, and
  `prefers-reduced-motion` handling on the animated backgrounds.
