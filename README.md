# QUIPLASH — Real-Time Multiplayer Party Game

A full-stack, real-time multiplayer party game in the style of the classic
"type a funny answer, then vote on the best one" format. One big **Host Screen**
(your TV/monitor) runs the game; everyone else plays from their phones.

- **Backend:** Node.js + Express + Socket.IO (WebSocket real-time, server-authoritative)
- **Frontend:** React (Vite) + Tailwind CSS
- **No database** — all game state lives in server memory
- **Two UIs:** Host screen at `/host`, player screen at `/` (join) and `/play` (gameplay)

---

## Quick Start

### 1. Install (single command)

```bash
npm install
```

This uses npm workspaces, so the one install pulls in **both** the server and
client dependencies.

### 2. Development (two live-reloading servers)

```bash
npm run dev
```

- Server (Express + Socket.IO) on **http://localhost:3001**
- Client (Vite dev server) on **http://localhost:5173**

The Vite dev server proxies `/socket.io` and `/api` to the server, so just open
the client URL:

- **Host screen:** http://localhost:5173/host
- **Players:** http://localhost:5173/ on each phone

> On phones, replace `localhost` with your computer's LAN IP
> (e.g. `http://192.168.1.20:5173`) so devices on the same Wi-Fi can connect.

### 3. Production (single server)

```bash
npm run build   # builds the React client into client/dist
npm start       # serves everything from Express on port 3001
```

Then open:

- **Host:** http://localhost:3001/host
- **Players:** http://localhost:3001/

---

## How to Play

1. **Open the host screen** (`/host`) on a big shared display. A 4-letter
   **room code** appears top-right.
2. **Players join** from their phones at the site root (`/`), entering the room
   code and a username (max 16 chars).
3. Need **3–8 players** to start. Anyone beyond 8 (or who joins after the game
   begins) becomes an **Audience** member — they can vote but can't win.
4. The host presses **START GAME**.

### Rounds 1 & 2 — Standard

- Each player gets **2 prompts** privately on their phone, each also answered by
  one other player. Type your funniest answer (a "Quip") in **60 seconds**
  (max 45 characters). No answer in time = a random **Safety Quip**.
- Each prompt is shown on the host screen with both answers side-by-side
  (anonymously). Everyone **except the two authors** votes (Audience votes too),
  with a **30-second** timer.
- Scoring: **100 points per vote**. Win **every** vote and you get the
  **QUIPLASH bonus** (+500). An exact **50/50** split is an **"IT'S A QUIPLASH!"**
  and both authors get the bonus. Safety Quips can't earn the bonus.

### Round 3 — Thriplash

- **Everyone answers the same 3 prompts** (one at a time, **90 seconds** each).
- Vote among **all** answers (you can't vote for your own). **200 points per
  vote** (double stakes). A clean sweep still earns the Quiplash bonus.
- The scoreboard after Round 3 is the **Winner Screen**. Ties = co-winners.

---

## Game Flow (server-authoritative state machine)

```
LOBBY → ROUND_START → ANSWERING → COLLECTING →
  REVEAL_PROMPT → VOTING → REVEAL_VOTES → [next prompt or]
SCOREBOARD → [next round or] WINNER_SCREEN
```

Every transition is broadcast via the unified `game_state_update` socket event
with all the data clients need to render the current screen. Clients are dumb
renderers — they never compute scores or run the clock.

### Socket events

**Client → Server:** `create_room` (host), `join_game`, `start_game` (host),
`submit_answer`, `submit_vote`, `host_next` / `host_skip` / `host_kick` /
`host_end` (host).

**Server → Client:** `game_state_update { state, payload }`,
`player_joined { players[] }`, `timer_tick { secondsRemaining }`,
`vote_update { promptId, voteCounts }`, plus `joined`, `your_prompts`,
`room_created`, `kicked`, `game_ended`.

---

## Host Controls

Discreet buttons live in the bottom-right of the host screen:

- **Skip / Next** — skip the current timer or advance to the next prompt/phase.
- **Kick** — remove a player from the room.
- **End** — end the game for everyone.

---

## Features & Mechanics

- **8 player colors** (Red, Orange, Yellow, Green, Teal, Blue, Purple, Pink)
  and **8 CSS-only geometric avatars** (circle, triangle, square, star, diamond,
  hexagon, pentagon, heart). Audience members are gray with a 👥 icon.
- **Server-authoritative timers** — the server runs the countdown and broadcasts
  ticks; the host shows a circular depleting ring (green → yellow → red), players
  get a top bar.
- **Profanity filter** — a hardcoded word list replaces flagged words with
  `****` before answers are displayed.
- **Disconnection handling** — disconnected players are marked offline, their
  missing answers become Safety Quips, and they can **rejoin with the same name**
  to resume.
- **Safety Quips** shown in italics with an "(auto)" label.
- **Sound hooks** — `playSound(name)` is called at every key moment; the
  **timer-warning beep** (final 10 seconds) is a real Web Audio API tone.
- **CSS animations** — the QUIPLASH! flash + star burst, falling confetti, the
  circular timer ring, animated voting bars, and sliding scoreboard rows are all
  pure CSS (keyframes live in `client/index.html`).

---

## Project Structure

```
quiplash-clone/
├── server/
│   ├── index.js            # Express + Socket.IO server
│   ├── gameManager.js      # All game state logic (rooms, rounds, scoring, timers)
│   ├── prompts.js          # Prompt bank (75+ prompts)
│   └── profanityFilter.js  # Hardcoded profanity filter
├── client/
│   ├── index.html          # Google Fonts + keyframe animations
│   ├── vite.config.js      # Dev proxy for /socket.io and /api
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── socket.js               # Socket.IO client
│       ├── context/GameContext.jsx # React Context state management (hooks only)
│       ├── utils/sound.js          # playSound + Web Audio beep
│       └── components/
│           ├── HostScreen.jsx
│           ├── PlayerScreen.jsx
│           ├── JoinScreen.jsx
│           ├── Scoreboard.jsx
│           ├── VotingPanel.jsx
│           ├── AnswerInput.jsx
│           ├── Timer.jsx
│           ├── QuiplashAnimation.jsx
│           ├── WinnerScreen.jsx
│           └── Avatar.jsx
├── package.json            # Root scripts + workspaces
└── README.md
```

---

## Notes

- Built and tested for mobile Safari and Chrome (mobile-first player UI,
  max-width 480px).
- All client state management uses React hooks + Context (no Redux); every
  component is a functional component.
- Tailwind utility classes only; the only hand-written CSS is keyframe
  animations and a couple of helpers in `index.html` / `index.css`.
```
