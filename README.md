# QuipLash — Real-Time Multiplayer Party Game (clay edition)

A full-stack, real-time multiplayer party game in the style of the classic
"type a funny answer, then vote on the best one" format — with a hand-made
**clay / playdough / stop-motion** look, cartoon clay characters, and an
**AI-generated picture reveal** after every prompt. One big **Host Screen**
(your TV/monitor) runs the game; everyone else plays from their phones at
**ankgames.tv**.

- **Backend:** Node.js + Express + Socket.IO (WebSocket real-time, server-authoritative)
- **Frontend:** React (Vite) + Tailwind CSS + Framer Motion
- **AI images:** OpenAI DALL·E 3 via a server route, with a graceful picsum fallback
- **No database** — all game state lives in server memory
- **Two UIs:** Host screen at `/host`, player screen at `/` (join) and `/play` (gameplay)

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
   **room code** appears in the top-right `ankgames.tv` badge.
2. **Players join** from their phones at the site root (`/`), entering the room
   code and a username (max 16 chars). Each gets a unique **clay character**.
3. Need **3–8 players** to start. Anyone beyond 8 (or who joins after the game
   begins) becomes an **Audience** ghost — they can vote but can't win.
4. The host presses **START GAME**.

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
- **Fonts:** Lilita One (headings), Fredoka One (names/scores/UI), Nunito (body).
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

**Client → Server:** `create_room` (host), `join_game`, `start_game` (host),
`submit_answer`, `submit_vote`, `host_next` / `host_skip` / `host_kick` /
`host_end` (host).

**Server → Client:** `game_state_update { state, payload }`,
`player_joined { players[] }`, `timer_tick { secondsRemaining }`,
`vote_update { promptId, voteCounts }`, `image_ready { promptId, imageUrl, skipped }`,
plus `joined`, `your_prompts`, `room_created`, `kicked`, `game_ended`.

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

- **Skip / Next / Continue** — skip the current timer or advance to the next phase.
- **Kick** — remove a player from the room.
- **End** — end the game for everyone.

---

## Project Structure

```
quiplash-clone/
├── server/
│   ├── index.js            # Express + Socket.IO + /api/generate-image
│   ├── gameManager.js      # All game state, rounds, scoring, timers, image wiring
│   ├── prompts.js          # 75+ prompts (standard + Thriplash)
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
│           ├── HostScreen.jsx             # host dispatcher
│           ├── PlayerScreen.jsx           # player dispatcher
│           ├── WinnerScreen.jsx, QuiplashAnimation.jsx
│           ├── characters/  BlobCharacter, CharacterAvatar, GhostCharacter
│           ├── ui/          SpeechBubble, ClayButton, RoomCodeBadge,
│           │                CountdownTimer, SwirlyBackground, ConfettiCanvas,
│           │                ImageRevealFrame
│           ├── screens/     Lobby, RoundAnnouncement, Thriplash, AnsweringPhase,
│           │                VotingPhase, RevealPhase, ScoreboardScreen, WinnerScreen
│           └── player/      JoinScreen, WaitingRoom, AnswerInput, VotingPanel,
│                            ResultsReaction, PlayerScoreboard
├── .env.example            # OPENAI_API_KEY=
├── package.json            # root scripts + workspaces
└── README.md
```

---

## Notes

- Mobile-first player UI (max-width 480px); built for iOS Safari and Android Chrome.
- All client state uses React hooks + Context; every component is functional.
- Disconnect handling: disconnected players are marked offline, their missing
  answers become Safety Quips, and they can **rejoin with the same name** to resume.
- Server-authoritative timers; the host shows a depleting SVG ring, players a top bar.
- Sound hooks fire at every key moment; the timer-warning beep (final seconds) is
  a real Web Audio API tone.
