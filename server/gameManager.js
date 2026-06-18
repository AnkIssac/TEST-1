// gameManager.js
// All game state lives here, in memory. The server is fully authoritative:
// clients are dumb renderers and never compute scores, timers, or transitions.

const { standardPrompts, thriplashPrompts } = require('./prompts');
const { filterProfanity } = require('./profanityFilter');
const imageGen = require('./imageGen');
const { pickQuip } = require('./narratorQuips');
const { generatePrompts } = require('./promptGen');

// Is the current round the final "Thriplash" round? (Thriplash is always last.)
function thriRound(room) {
  return room.round === room.settings.totalRounds;
}

function clampNum(v, lo, hi, dflt) {
  const n = Number(v);
  if (!Number.isFinite(n)) return dflt;
  return Math.max(lo, Math.min(hi, Math.round(n)));
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const STATES = {
  LOBBY: 'LOBBY',
  ROUND_START: 'ROUND_START',
  ANSWERING: 'ANSWERING',
  COLLECTING: 'COLLECTING',
  REVEAL_PROMPT: 'REVEAL_PROMPT',
  VOTING: 'VOTING',
  REVEAL_VOTES: 'REVEAL_VOTES',
  SCOREBOARD: 'SCOREBOARD',
  WINNER_SCREEN: 'WINNER_SCREEN',
};

const COLORS = [
  { name: 'Red', hex: '#ef4444' },
  { name: 'Orange', hex: '#f97316' },
  { name: 'Yellow', hex: '#eab308' },
  { name: 'Green', hex: '#22c55e' },
  { name: 'Teal', hex: '#14b8a6' },
  { name: 'Blue', hex: '#3b82f6' },
  { name: 'Purple', hex: '#a855f7' },
  { name: 'Pink', hex: '#ec4899' },
];

// Clay character names, assigned to players IN JOIN ORDER (not shuffled).
const AVATARS = ['droplet', 'brick', 'blob', 'crescent', 'pebble', 'wedge', 'nugget', 'splat'];

const SAFETY_QUIPS = ['I dunno', 'Nothing', 'Your mom', 'Ask again later', '¯\\_(ツ)_/¯'];

const MAX_PLAYERS = 8;
const MIN_PLAYERS = 3;
const MAX_USERNAME = 16;
const MAX_ANSWER = 45;

const ANSWER_TIME_STANDARD = 60;
const ANSWER_TIME_THRIPLASH = 90;
const VOTE_TIME = 30;
const POINTS_PER_VOTE_STANDARD = 100;
const POINTS_PER_VOTE_THRIPLASH = 200;
const QUIPLASH_BONUS = 500;

const ROUND_START_DELAY = 4000; // ms before answering begins (host can skip)
const REVEAL_PROMPT_DELAY = 4000; // ms a prompt is shown before voting opens
const REVEAL_VOTES_AUTO = 18000; // ms before auto-advancing past results (host can click sooner)
const SCOREBOARD_AUTO = 14000; // ms before auto-advancing past the scoreboard
const HOST_GRACE_MS = 45000; // ms the room survives a host disconnect, awaiting reattach

// ---------------------------------------------------------------------------
// Module state
// ---------------------------------------------------------------------------

let io = null;
const rooms = new Map(); // roomCode -> room
let idCounter = 0;

function init(socketServer) {
  io = socketServer;
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pickSafetyQuip() {
  return SAFETY_QUIPS[Math.floor(Math.random() * SAFETY_QUIPS.length)];
}

function generateRoomCode() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // no I/O to avoid confusion
  let code;
  do {
    code = '';
    for (let i = 0; i < 4; i++) {
      code += letters[Math.floor(Math.random() * letters.length)];
    }
  } while (rooms.has(code));
  return code;
}

function newId(prefix) {
  idCounter += 1;
  return `${prefix}_${idCounter}`;
}

function activePlayers(room) {
  // Non-audience players (regardless of connection — disconnected still "exist")
  return [...room.players.values()].filter((p) => !p.isAudience);
}

function connectedActivePlayers(room) {
  return activePlayers(room).filter((p) => p.connected);
}

function allPlayers(room) {
  return [...room.players.values()];
}

// ---------------------------------------------------------------------------
// Broadcast helpers
// ---------------------------------------------------------------------------

function emitPlayers(room) {
  io.to(room.code).emit('player_joined', { players: serializePlayers(room) });
}

function serializePlayers(room) {
  return allPlayers(room).map((p) => ({
    id: p.id,
    username: p.username,
    color: p.color,
    colorName: p.colorName,
    avatar: p.avatar,
    score: p.score,
    isAudience: p.isAudience,
    connected: p.connected,
  }));
}

/**
 * Broadcast the unified game_state_update event with all data the clients need
 * to render the current screen.
 */
function broadcastState(room, extra = {}) {
  const payload = buildPublicPayload(room, extra);
  io.to(room.code).emit('game_state_update', { state: room.state, payload });
}

function buildPublicPayload(room, extra = {}) {
  const base = {
    roomCode: room.code,
    state: room.state,
    round: room.round,
    totalRounds: room.settings.totalRounds,
    settings: room.settings,
    players: serializePlayers(room),
    minPlayers: MIN_PLAYERS,
    maxPlayers: MAX_PLAYERS,
    hostConnected: room.hostConnected,
  };

  // Per-state extras
  if (room.state === STATES.ANSWERING) {
    base.answering = {
      isThriplash: thriRound(room),
      timeLimit: thriRound(room) ? room.settings.thriAnswerTime : room.settings.answerTime,
      thriIndex: thriRound(room) ? room.thriAnswerIndex : null,
      thriTotal: thriRound(room) ? room.roundPrompts.length : null,
      thriPrompt:
        thriRound(room) && room.roundPrompts[room.thriAnswerIndex]
          ? room.roundPrompts[room.thriAnswerIndex].text
          : null,
      submittedCount: countSubmitted(room),
      expectedCount: connectedActivePlayers(room).length,
      submittedIds: getSubmittedIds(room),
    };
  }

  if (
    room.state === STATES.REVEAL_PROMPT ||
    room.state === STATES.VOTING ||
    room.state === STATES.REVEAL_VOTES
  ) {
    const prompt = room.roundPrompts[room.currentPromptIndex];
    base.prompt = serializePrompt(room, prompt, room.state === STATES.REVEAL_VOTES);
    base.promptNumber = room.currentPromptIndex + 1;
    base.promptTotal = room.roundPrompts.length;
    base.isThriplash = thriRound(room);
    base.voteTimeLimit = room.settings.voteTime;
  }

  if (room.state === STATES.REVEAL_VOTES) {
    base.results = room.lastResults;
    base.image = room.currentImage; // mirror for host-reattach / late join
  }

  if (room.state === STATES.SCOREBOARD || room.state === STATES.WINNER_SCREEN) {
    base.scoreboard = buildScoreboard(room);
  }

  if (room.state === STATES.WINNER_SCREEN) {
    base.winners = room.winners;
    base.awards = room.awards || [];
  }

  return Object.assign(base, extra);
}

function serializePrompt(room, prompt, reveal) {
  if (!prompt) return null;
  // Answers in a fixed (already-shuffled) display order.
  const answers = prompt.displayOrder.map((authorId) => {
    const ans = prompt.answers[authorId];
    const author = room.players.get(authorId);
    const out = {
      optionId: authorId,
      text: filterProfanity(ans.text),
      isSafety: ans.isSafety,
    };
    if (reveal) {
      out.authorName = author ? author.username : 'Unknown';
      out.authorColor = author ? author.color : '#888';
      out.authorAvatar = author ? author.avatar : 'blob';
      out.votes = prompt.votes ? Object.values(prompt.votes).filter((v) => v === authorId).length : 0;
    }
    return out;
  });
  return {
    id: prompt.id,
    text: prompt.text,
    answers,
  };
}

function countSubmitted(room) {
  if (thriRound(room)) {
    const prompt = room.roundPrompts[room.thriAnswerIndex];
    if (!prompt) return 0;
    return connectedActivePlayers(room).filter((p) => prompt.answers[p.id]).length;
  }
  // R1/R2: count players who answered BOTH of their prompts
  return connectedActivePlayers(room).filter((p) => {
    const mine = room.roundPrompts.filter((pr) => pr.answererIds.includes(p.id));
    return mine.every((pr) => pr.answers[p.id]);
  }).length;
}

// Ids of active players who have finished submitting for the current phase
// (used by the host screen to show per-character checkmarks).
function getSubmittedIds(room) {
  const players = activePlayers(room);
  if (thriRound(room)) {
    const prompt = room.roundPrompts[room.thriAnswerIndex];
    if (!prompt) return [];
    return players.filter((p) => prompt.answers[p.id]).map((p) => p.id);
  }
  return players
    .filter((p) => {
      const mine = room.roundPrompts.filter((pr) => pr.answererIds.includes(p.id));
      return mine.length > 0 && mine.every((pr) => pr.answers[p.id]);
    })
    .map((p) => p.id);
}

// ---------------------------------------------------------------------------
// Timer management (server-authoritative)
// ---------------------------------------------------------------------------

function clearTimer(room) {
  if (room.timerInterval) {
    clearInterval(room.timerInterval);
    room.timerInterval = null;
  }
}

function startTimer(room, seconds, onEnd) {
  clearTimer(room);
  room.timerRemaining = seconds;
  room.timerTotal = seconds;
  room.onTimerEnd = onEnd;
  io.to(room.code).emit('timer_tick', { secondsRemaining: seconds, total: seconds });
  room.timerInterval = setInterval(() => {
    room.timerRemaining -= 1;
    io.to(room.code).emit('timer_tick', {
      secondsRemaining: room.timerRemaining,
      total: room.timerTotal,
    });
    if (room.timerRemaining <= 0) {
      endTimerNow(room);
    }
  }, 1000);
}

// Fire the current timer's end callback immediately (used by natural expiry,
// host "skip timer", and early completion). Idempotent — runs the callback once.
function endTimerNow(room) {
  const cb = room.onTimerEnd;
  clearTimer(room);
  room.onTimerEnd = null;
  if (cb) cb();
}

// Skippable delayed transitions (ROUND_START, REVEAL_PROMPT).
function scheduleAdvance(room, ms, fn) {
  clearPending(room);
  room.pendingAdvance = fn;
  room.phaseTimeout = setTimeout(() => runPending(room), ms);
}

function clearPending(room) {
  if (room.phaseTimeout) {
    clearTimeout(room.phaseTimeout);
    room.phaseTimeout = null;
  }
}

function runPending(room) {
  const fn = room.pendingAdvance;
  room.pendingAdvance = null;
  clearPending(room);
  if (fn) fn();
}

// ---------------------------------------------------------------------------
// Room lifecycle
// ---------------------------------------------------------------------------

function createRoom(hostSocketId) {
  const code = generateRoomCode();
  const room = {
    code,
    token: newId('t'), // stable per-room id for async race guards
    hostSocketId,
    hostConnected: true,
    hostGraceTimeout: null, // survives a brief host disconnect
    players: new Map(), // playerId -> player
    state: STATES.LOBBY,
    round: 0,
    usedPrompts: new Set(),
    roundPrompts: [],
    currentPromptIndex: 0,
    thriAnswerIndex: 0,
    lastResults: null,
    currentImage: null, // { promptId, imageUrl, skipped } for the active reveal
    winners: [],
    // timers
    timerInterval: null,
    timerRemaining: 0,
    timerTotal: 0,
    onTimerEnd: null,
    phaseTimeout: null,
    pendingAdvance: null,
    colorPool: shuffle(COLORS.map((_, i) => i)), // indices, shuffled for variety
    // Host-configurable settings (changeable in the lobby).
    settings: {
      totalRounds: 3, // last round is always Thriplash
      answerTime: ANSWER_TIME_STANDARD,
      thriAnswerTime: ANSWER_TIME_THRIPLASH,
      voteTime: VOTE_TIME,
      artStyle: 'claymation diorama',
    },
    aiPrompts: null, // { standard:[], thriplash:[] } when AI generation succeeds
  };
  rooms.set(code, room);

  // Fire-and-forget AI prompt generation — fills room.aiPrompts during the
  // lobby wait. Falls back to the built-in bank if it fails / no API key.
  generatePrompts({ standardCount: 36, thriplashCount: 12 })
    .then((res) => {
      if (res && rooms.has(code)) room.aiPrompts = res;
    })
    .catch(() => {});

  return room;
}

function getRoom(code) {
  return rooms.get((code || '').toUpperCase());
}

function destroyRoom(room) {
  clearTimer(room);
  clearPending(room);
  if (room.hostGraceTimeout) {
    clearTimeout(room.hostGraceTimeout);
    room.hostGraceTimeout = null;
  }
  rooms.delete(room.code);
}

function assignColorAvatar(room, index) {
  // Clay characters are assigned deterministically in join order; the color is
  // a shuffled accent used on the player's name plate.
  const colorIdx = room.colorPool[index % room.colorPool.length];
  return {
    color: COLORS[colorIdx].hex,
    colorName: COLORS[colorIdx].name,
    avatar: AVATARS[index % AVATARS.length],
  };
}

// ---------------------------------------------------------------------------
// Joining
// ---------------------------------------------------------------------------

function joinGame(socket, { roomCode, username }) {
  const room = getRoom(roomCode);
  if (!room) {
    socket.emit('join_error', { message: 'Room not found. Check the code and try again.' });
    return;
  }
  const cleanName = (username || '').trim().slice(0, MAX_USERNAME);
  if (!cleanName) {
    socket.emit('join_error', { message: 'Please enter a username.' });
    return;
  }

  // Rejoin path: a disconnected player with the same (case-insensitive) name.
  const existing = [...room.players.values()].find(
    (p) => p.username.toLowerCase() === cleanName.toLowerCase()
  );
  if (existing) {
    if (existing.connected) {
      socket.emit('join_error', { message: 'That name is already taken in this room.' });
      return;
    }
    // Reattach
    existing.connected = true;
    existing.socketId = socket.id;
    socket.join(room.code);
    socket.data.roomCode = room.code;
    socket.data.playerId = existing.id;
    socket.emit('joined', {
      playerId: existing.id,
      roomCode: room.code,
      color: existing.color,
      colorName: existing.colorName,
      avatar: existing.avatar,
      isAudience: existing.isAudience,
      rejoined: true,
    });
    emitPlayers(room);
    broadcastState(room);
    // Re-send private prompts if we're mid-answering.
    if (room.state === STATES.ANSWERING) sendPromptsTo(room, existing);
    return;
  }

  // New player.
  const isAudience = room.state !== STATES.LOBBY || activePlayers(room).length >= MAX_PLAYERS;
  const index = room.players.size;
  const player = {
    id: newId('p'),
    username: cleanName,
    socketId: socket.id,
    score: 0,
    connected: true,
    isAudience,
    stats: { votes: 0, quiplashes: 0, wins: 0, zeros: 0, best: 0 }, // for end-game awards
    ...(isAudience
      ? { color: '#6b7280', colorName: 'Gray', avatar: 'ghost' }
      : assignColorAvatar(room, index)),
  };
  room.players.set(player.id, player);
  socket.join(room.code);
  socket.data.roomCode = room.code;
  socket.data.playerId = player.id;

  socket.emit('joined', {
    playerId: player.id,
    roomCode: room.code,
    color: player.color,
    colorName: player.colorName,
    avatar: player.avatar,
    isAudience: player.isAudience,
    rejoined: false,
  });
  emitPlayers(room);
  broadcastState(room);
}

// ---------------------------------------------------------------------------
// Starting the game / rounds
// ---------------------------------------------------------------------------

function startGame(socket, { roomCode }) {
  const room = getRoom(roomCode);
  if (!room) return;
  if (socket.id !== room.hostSocketId) return; // host only
  if (room.state !== STATES.LOBBY) return;
  if (activePlayers(room).length < MIN_PLAYERS) return;
  room.round = 0;
  // Fresh game: clear award stats for everyone.
  room.players.forEach((p) => {
    p.stats = { votes: 0, quiplashes: 0, wins: 0, zeros: 0, best: 0 };
  });
  beginRound(room);
}

function beginRound(room) {
  room.round += 1;
  room.state = STATES.ROUND_START;
  room.currentPromptIndex = 0;
  room.thriAnswerIndex = 0;
  room.lastResults = null;
  room.currentImage = null;
  // Snapshot scores so the scoreboard can show points gained this round.
  allPlayers(room).forEach((p) => {
    p.roundStartScore = p.score;
  });
  buildRoundPrompts(room);
  broadcastState(room);
  scheduleAdvance(room, ROUND_START_DELAY, () => beginAnswering(room));
}

// Draw `count` prompts that have not been used yet this game. room.usedPrompts
// persists across rounds, so a prompt never repeats within a game. The bank is
// large enough that this never recycles within the first several rounds (well
// beyond the 5-round no-repeat requirement); only if a pool is fully exhausted
// do we recycle — and only that pool's history, so the other pool's streak is
// preserved and a prompt still never repeats within a single round.
function drawPrompts(room, source, count) {
  let available = source.filter((p) => !room.usedPrompts.has(p));
  if (available.length < count) {
    source.forEach((p) => room.usedPrompts.delete(p));
    available = source.slice();
  }
  const chosen = shuffle(available).slice(0, count);
  chosen.forEach((p) => room.usedPrompts.add(p));
  return chosen;
}

// Prompt pools: AI-generated prompts (if available) first, with the built-in
// bank appended as overflow so there are always enough unique prompts.
function standardPool(room) {
  const ai = (room.aiPrompts && room.aiPrompts.standard) || [];
  return ai.length ? [...ai, ...standardPrompts] : standardPrompts;
}
function thriplashPool(room) {
  const ai = (room.aiPrompts && room.aiPrompts.thriplash) || [];
  return ai.length ? [...ai, ...thriplashPrompts] : thriplashPrompts;
}

function buildRoundPrompts(room) {
  room.roundPrompts = [];
  const players = shuffle(activePlayers(room)); // randomize pairing order

  if (thriRound(room)) {
    // Thriplash: 3 prompts, everyone answers all of them.
    const texts = drawPrompts(room, thriplashPool(room), 3);
    texts.forEach((text) => {
      room.roundPrompts.push({
        id: newId('q'),
        text,
        answererIds: activePlayers(room).map((p) => p.id),
        answers: {}, // authorId -> { text, isSafety }
        votes: {}, // voterId -> chosenAuthorId
        displayOrder: [],
      });
    });
    return;
  }

  // Standard rounds: arrange players in a circle. Prompt k is answered by
  // player k and player (k+1). Each player ends up with exactly 2 prompts and
  // each prompt is answered by exactly 2 players.
  const n = players.length;
  const texts = drawPrompts(room, standardPool(room), n);
  for (let k = 0; k < n; k++) {
    const a = players[k];
    const b = players[(k + 1) % n];
    room.roundPrompts.push({
      id: newId('q'),
      text: texts[k],
      answererIds: [a.id, b.id],
      answers: {},
      votes: {},
      displayOrder: [],
    });
  }
}

function beginAnswering(room) {
  room.state = STATES.ANSWERING;
  if (thriRound(room)) {
    room.thriAnswerIndex = 0;
    beginThriplashAnswer(room);
    return;
  }
  // R1/R2: send each player their two prompts; single 60s window.
  activePlayers(room).forEach((p) => sendPromptsTo(room, p));
  broadcastState(room);
  startTimer(room, room.settings.answerTime, () => collectAnswers(room));
}

function beginThriplashAnswer(room) {
  room.state = STATES.ANSWERING;
  activePlayers(room).forEach((p) => sendPromptsTo(room, p));
  broadcastState(room);
  startTimer(room, room.settings.thriAnswerTime, () => {
    fillSafetyForPrompt(room, room.roundPrompts[room.thriAnswerIndex]);
    if (room.thriAnswerIndex < room.roundPrompts.length - 1) {
      room.thriAnswerIndex += 1;
      beginThriplashAnswer(room);
    } else {
      beginVotingPhase(room);
    }
  });
}

function sendPromptsTo(room, player) {
  if (player.isAudience) return;
  let prompts;
  if (thriRound(room)) {
    const cur = room.roundPrompts[room.thriAnswerIndex];
    prompts = cur ? [{ id: cur.id, text: cur.text }] : [];
  } else {
    prompts = room.roundPrompts
      .filter((pr) => pr.answererIds.includes(player.id))
      .map((pr) => ({ id: pr.id, text: pr.text }));
  }
  if (player.connected) {
    io.to(player.socketId).emit('your_prompts', {
      prompts,
      timeLimit: thriRound(room) ? room.settings.thriAnswerTime : room.settings.answerTime,
      isThriplash: thriRound(room),
      thriIndex: thriRound(room) ? room.thriAnswerIndex : null,
      thriTotal: thriRound(room) ? room.roundPrompts.length : null,
    });
  }
}

// ---------------------------------------------------------------------------
// Answer submission
// ---------------------------------------------------------------------------

function submitAnswer(socket, { roomCode, promptId, answer }) {
  const room = getRoom(roomCode);
  if (!room || room.state !== STATES.ANSWERING) return;
  const playerId = socket.data.playerId;
  const player = room.players.get(playerId);
  if (!player || player.isAudience) return;

  const prompt = room.roundPrompts.find((p) => p.id === promptId);
  if (!prompt) return;
  if (!prompt.answererIds.includes(playerId)) return; // not your prompt
  if (thriRound(room) && room.roundPrompts[room.thriAnswerIndex].id !== promptId) return; // only current thri prompt

  const text = (answer || '').toString().trim().slice(0, MAX_ANSWER);
  if (!text) return;
  // Idempotent-ish: allow overwrite while still answering, but not after locked.
  prompt.answers[playerId] = { text, isSafety: false };

  broadcastState(room); // update submitted counts

  // Early completion check
  maybeFinishAnswering(room);
}

function maybeFinishAnswering(room) {
  if (thriRound(room)) {
    const prompt = room.roundPrompts[room.thriAnswerIndex];
    const everyone = connectedActivePlayers(room).every((p) => prompt.answers[p.id]);
    if (everyone) endTimerNow(room);
    return;
  }
  const done = connectedActivePlayers(room).every((p) => {
    const mine = room.roundPrompts.filter((pr) => pr.answererIds.includes(p.id));
    return mine.every((pr) => pr.answers[p.id]);
  });
  if (done) endTimerNow(room);
}

function fillSafetyForPrompt(room, prompt) {
  prompt.answererIds.forEach((id) => {
    if (!prompt.answers[id]) {
      prompt.answers[id] = { text: pickSafetyQuip(), isSafety: true };
    }
  });
}

function collectAnswers(room) {
  // Fill any missing answers (timeouts / disconnects) with Safety Quips.
  room.state = STATES.COLLECTING;
  room.roundPrompts.forEach((p) => fillSafetyForPrompt(room, p));
  broadcastState(room);
  beginVotingPhase(room);
}

// ---------------------------------------------------------------------------
// Voting
// ---------------------------------------------------------------------------

function beginVotingPhase(room) {
  // Ensure every prompt has its answers filled (safety) before voting.
  room.roundPrompts.forEach((p) => fillSafetyForPrompt(room, p));
  room.currentPromptIndex = 0;
  beginRevealPrompt(room);
}

function beginRevealPrompt(room) {
  const prompt = room.roundPrompts[room.currentPromptIndex];
  // Freeze a randomized display order for this prompt's answers.
  prompt.displayOrder = shuffle(Object.keys(prompt.answers));
  room.currentImage = null; // clear any image from the previous prompt
  room.state = STATES.REVEAL_PROMPT;
  broadcastState(room);
  scheduleAdvance(room, REVEAL_PROMPT_DELAY, () => beginVoting(room));
}

function beginVoting(room) {
  room.state = STATES.VOTING;
  broadcastState(room);
  startTimer(room, room.settings.voteTime, () => revealVotes(room));
}

function getEligibleVoterIds(room, prompt) {
  if (thriRound(room)) {
    // Everyone connected can vote (they just cannot pick their own answer).
    return allPlayers(room)
      .filter((p) => p.connected)
      .map((p) => p.id);
  }
  // R1/R2: everyone connected except the two authors.
  return allPlayers(room)
    .filter((p) => p.connected && !prompt.answererIds.includes(p.id))
    .map((p) => p.id);
}

function submitVote(socket, { roomCode, promptId, chosenPlayerId }) {
  const room = getRoom(roomCode);
  if (!room || room.state !== STATES.VOTING) return;
  const voterId = socket.data.playerId;
  const voter = room.players.get(voterId);
  if (!voter) return;

  const prompt = room.roundPrompts[room.currentPromptIndex];
  if (!prompt || prompt.id !== promptId) return;

  const eligible = getEligibleVoterIds(room, prompt);
  if (!eligible.includes(voterId)) return; // authors / ineligible can't vote
  if (chosenPlayerId === voterId) return; // can't vote for yourself (R3)
  if (!prompt.answers[chosenPlayerId]) return; // must vote for a real answer
  if (prompt.votes[voterId]) return; // one vote per prompt (idempotent: ignore re-votes)

  prompt.votes[voterId] = chosenPlayerId;

  // Live tally (anonymous — keyed by optionId, no names revealed).
  const voteCounts = {};
  Object.keys(prompt.answers).forEach((aid) => {
    voteCounts[aid] = Object.values(prompt.votes).filter((v) => v === aid).length;
  });
  io.to(room.code).emit('vote_update', { promptId: prompt.id, voteCounts });

  // Early completion: all eligible voters have voted.
  const allVoted = eligible.every((id) => prompt.votes[id]);
  if (allVoted) endTimerNow(room);
}

function revealVotes(room) {
  const prompt = room.roundPrompts[room.currentPromptIndex];
  const pointsPerVote = thriRound(room) ? POINTS_PER_VOTE_THRIPLASH : POINTS_PER_VOTE_STANDARD;

  const authorIds = Object.keys(prompt.answers);
  const counts = {};
  authorIds.forEach((aid) => {
    counts[aid] = Object.values(prompt.votes).filter((v) => v === aid).length;
  });
  const totalVotes = Object.values(counts).reduce((a, b) => a + b, 0);

  // Determine quiplash bonuses.
  const quiplashWinners = new Set();
  let isItAQuiplash = false; // exact 50/50 (standard rounds only, 2 answers)

  if (totalVotes > 0) {
    if (!thriRound(room) && authorIds.length === 2) {
      const [a, b] = authorIds;
      if (counts[a] === counts[b]) {
        // exact 50/50
        isItAQuiplash = true;
        if (!prompt.answers[a].isSafety) quiplashWinners.add(a);
        if (!prompt.answers[b].isSafety) quiplashWinners.add(b);
      } else {
        const top = counts[a] > counts[b] ? a : b;
        const other = top === a ? b : a;
        if (counts[other] === 0 && !prompt.answers[top].isSafety) quiplashWinners.add(top);
      }
    } else {
      // Thriplash (or generic): bonus only if a single answer took ALL votes.
      authorIds.forEach((aid) => {
        if (counts[aid] === totalVotes && !prompt.answers[aid].isSafety) quiplashWinners.add(aid);
      });
    }
  }

  // Award points.
  const breakdown = authorIds.map((aid) => {
    const author = room.players.get(aid);
    const votes = counts[aid];
    let points = votes * pointsPerVote;
    const gotQuiplash = quiplashWinners.has(aid);
    if (gotQuiplash) points += QUIPLASH_BONUS;
    if (author) author.score += points;
    // Voter clay avatars for this option (revealed only now, after voting).
    const voters = Object.keys(prompt.votes)
      .filter((vid) => prompt.votes[vid] === aid)
      .map((vid) => {
        const voter = room.players.get(vid);
        return { avatar: voter ? voter.avatar : 'blob', color: voter ? voter.color : '#888' };
      });
    return {
      optionId: aid,
      authorName: author ? author.username : 'Unknown',
      authorColor: author ? author.color : '#888',
      authorAvatar: author ? author.avatar : 'blob',
      isAudience: author ? author.isAudience : false,
      text: filterProfanity(prompt.answers[aid].text),
      isSafety: prompt.answers[aid].isSafety,
      votes,
      voters,
      percent: totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0,
      points,
      quiplash: gotQuiplash,
    };
  });

  // Sort breakdown by votes desc for display.
  breakdown.sort((x, y) => y.votes - x.votes);

  // Accumulate per-player award stats.
  const maxV = breakdown.length ? breakdown[0].votes : 0;
  breakdown.forEach((b) => {
    const pl = room.players.get(b.optionId);
    if (!pl) return;
    if (!pl.stats) pl.stats = { votes: 0, quiplashes: 0, wins: 0, zeros: 0, best: 0 };
    pl.stats.votes += b.votes;
    if (b.quiplash) pl.stats.quiplashes += 1;
    if (b.votes === maxV && b.votes > 0) pl.stats.wins += 1;
    if (b.votes === 0) pl.stats.zeros += 1;
    pl.stats.best = Math.max(pl.stats.best, b.votes);
  });

  room.lastResults = {
    promptId: prompt.id,
    promptText: prompt.text,
    totalVotes,
    breakdown,
    anyQuiplash: quiplashWinners.size > 0,
    isItAQuiplash,
    isThriplash: thriRound(room),
    narratorQuip: pickQuip(),
  };

  room.currentImage = null;
  room.state = STATES.REVEAL_VOTES;
  broadcastState(room);

  // Kick off AI image generation — fire-and-forget so it NEVER blocks the game.
  // The reveal renders immediately; the image pops in via image_ready when ready.
  const revealPromptId = prompt.id;
  const sessionToken = room.token;
  const imgPrompt = buildImagePrompt(room.lastResults);
  imageGen
    .generateImage(imgPrompt, { style: room.settings.artStyle })
    .then(({ imageUrl, skipped }) => {
      // Race guard: ignore if the room is gone/reused or the host already advanced.
      const cur = room.roundPrompts[room.currentPromptIndex];
      if (!rooms.has(room.code) || room.token !== sessionToken || !cur || cur.id !== revealPromptId) return;
      if (room.state !== STATES.REVEAL_VOTES) return;
      room.currentImage = { promptId: revealPromptId, imageUrl, skipped };
      io.to(room.code).emit('image_ready', room.currentImage);
    })
    .catch(() => {
      /* generateImage never rejects, but stay safe */
    });

  // Auto-advance fallback so the game never stalls if the host is idle/gone.
  // The host's Next button advances sooner via runPending().
  scheduleAdvance(room, REVEAL_VOTES_AUTO, () => advanceAfterReveal(room));
}

// Strip the "___" blank and trailing punctuation so the prompt reads as a scene.
function cleanQuestion(text) {
  return (text || '')
    .replace(/_+/g, '')
    .replace(/[\s:?.\-]+$/, '')
    .trim();
}

// Choose the description sent to the image generator for a reveal. We depict the
// WINNING answer in the context of the question, e.g. question "What's in a
// vampire's bag?" + winner "blood bags" -> "blood bags — what's in a vampire's
// bag", which DALL-E renders as a vampire's bag full of blood bags.
function buildImagePrompt(results) {
  if (!results || !results.breakdown || results.breakdown.length === 0) {
    return cleanQuestion(results && results.promptText) || 'a chaotic party game';
  }
  const q = cleanQuestion(results.promptText);
  if (results.totalVotes === 0) {
    return q || 'a chaotic party game';
  }
  if (results.isItAQuiplash && results.breakdown.length >= 2) {
    const a = filterProfanity(results.breakdown[0].text);
    const b = filterProfanity(results.breakdown[1].text);
    return q ? `${a} versus ${b} — ${q}` : `${a} versus ${b}`;
  }
  const winner = filterProfanity(results.breakdown[0].text);
  return q ? `${winner} — ${q}` : winner;
}

// ---------------------------------------------------------------------------
// Scoreboard / winner
// ---------------------------------------------------------------------------

function buildScoreboard(room) {
  const list = allPlayers(room)
    .slice()
    .sort((a, b) => b.score - a.score);
  const maxScore = Math.max(1, ...list.map((p) => p.score));
  let rank = 0;
  let lastScore = null;
  return list.map((p, i) => {
    if (p.score !== lastScore) {
      rank = i + 1;
      lastScore = p.score;
    }
    return {
      id: p.id,
      username: p.username,
      color: p.color,
      colorName: p.colorName,
      avatar: p.avatar,
      score: p.score,
      roundPoints: p.score - (p.roundStartScore || 0),
      isAudience: p.isAudience,
      connected: p.connected,
      rank,
      barPercent: Math.round((p.score / maxScore) * 100),
    };
  });
}

function showScoreboard(room) {
  room.state = STATES.SCOREBOARD;
  broadcastState(room);
  // Auto-advance fallback (host can continue sooner via runPending()).
  scheduleAdvance(room, SCOREBOARD_AUTO, () => advanceAfterScoreboard(room));
}

function showWinner(room) {
  room.state = STATES.WINNER_SCREEN;
  // Winners = highest-scoring non-audience players (co-winners on tie).
  const contenders = activePlayers(room);
  const top = Math.max(0, ...contenders.map((p) => p.score));
  room.winners = contenders
    .filter((p) => p.score === top && top > 0)
    .map((p) => ({
      id: p.id,
      username: p.username,
      color: p.color,
      colorName: p.colorName,
      avatar: p.avatar,
      score: p.score,
    }));
  room.awards = computeAwards(room);
  broadcastState(room);
}

// Fun end-game superlatives based on accumulated per-player stats.
function computeAwards(room) {
  const players = activePlayers(room);
  const out = [];
  const topBy = (metric) => {
    let best = null;
    players.forEach((p) => {
      const v = (p.stats && p.stats[metric]) || 0;
      if (v > 0 && (!best || v > ((best.stats && best.stats[metric]) || 0))) best = p;
    });
    return best;
  };
  const card = (p, emoji, title, detail) => ({
    emoji,
    title,
    detail,
    playerId: p.id,
    username: p.username,
    avatar: p.avatar,
    color: p.color,
  });
  const fav = topBy('votes');
  if (fav) out.push(card(fav, '🔥', 'Crowd Favorite', `${fav.stats.votes} total votes`));
  const ql = topBy('quiplashes');
  if (ql) out.push(card(ql, '⚡', 'Quiplash Machine', `${ql.stats.quiplashes} Quiplash${ql.stats.quiplashes > 1 ? 'es' : ''}`));
  const sharp = topBy('wins');
  if (sharp) out.push(card(sharp, '🎯', 'Sharpshooter', `${sharp.stats.wins} prompt${sharp.stats.wins > 1 ? 's' : ''} won`));
  const brave = topBy('zeros');
  if (brave) out.push(card(brave, '🙈', 'Swing & a Miss', `${brave.stats.zeros} shutout${brave.stats.zeros > 1 ? 's' : ''}`));
  return out;
}

// ---------------------------------------------------------------------------
// Host advancement controls
// ---------------------------------------------------------------------------

function hostNext(socket, { roomCode }) {
  const room = getRoom(roomCode);
  if (!room || socket.id !== room.hostSocketId) return;
  switch (room.state) {
    case STATES.ROUND_START:
      runPending(room); // -> beginAnswering
      break;
    case STATES.ANSWERING:
      endTimerNow(room); // skip remaining answer time
      break;
    case STATES.REVEAL_PROMPT:
      runPending(room); // -> beginVoting
      break;
    case STATES.VOTING:
      endTimerNow(room); // -> revealVotes
      break;
    case STATES.REVEAL_VOTES:
      runPending(room); // -> advanceAfterReveal (cancels the auto-advance timer)
      break;
    case STATES.SCOREBOARD:
      runPending(room); // -> advanceAfterScoreboard
      break;
    default:
      break;
  }
}

function advanceAfterReveal(room) {
  if (room.currentPromptIndex < room.roundPrompts.length - 1) {
    room.currentPromptIndex += 1;
    beginRevealPrompt(room);
  } else {
    showScoreboard(room);
  }
}

function advanceAfterScoreboard(room) {
  if (room.round < room.settings.totalRounds) {
    beginRound(room);
  } else {
    showWinner(room);
  }
}

// Host "skip current timer" button — behaves like advancing past timed phases.
function hostSkip(socket, { roomCode }) {
  const room = getRoom(roomCode);
  if (!room || socket.id !== room.hostSocketId) return;
  if (room.state === STATES.ANSWERING || room.state === STATES.VOTING) {
    endTimerNow(room);
  } else if (room.state === STATES.ROUND_START || room.state === STATES.REVEAL_PROMPT) {
    runPending(room);
  }
}

function hostKick(socket, { roomCode, playerId }) {
  const room = getRoom(roomCode);
  if (!room || socket.id !== room.hostSocketId) return;
  const player = room.players.get(playerId);
  if (!player) return;
  // Tell them, then actually remove their socket from the room channel + clear
  // its server-side session so they stop receiving broadcasts and won't be
  // treated as a rejoin.
  if (player.socketId) {
    io.to(player.socketId).emit('kicked', { reason: 'Removed by host.' });
    const sock = io.sockets.sockets.get(player.socketId);
    if (sock) {
      sock.leave(room.code);
      sock.data.roomCode = null;
      sock.data.playerId = null;
    }
  }
  room.players.delete(playerId);
  emitPlayers(room);
  broadcastState(room);
}

function hostEnd(socket, { roomCode }) {
  const room = getRoom(roomCode);
  if (!room || socket.id !== room.hostSocketId) return;
  io.to(room.code).emit('game_ended', { reason: 'The host ended the game.' });
  destroyRoom(room);
}

// Host updates lobby settings (rounds / timers / image art style).
function updateSettings(socket, { roomCode, settings }) {
  const room = getRoom(roomCode);
  if (!room || socket.id !== room.hostSocketId || room.state !== STATES.LOBBY) return;
  const s = settings || {};
  if (s.totalRounds != null) room.settings.totalRounds = clampNum(s.totalRounds, 2, 5, room.settings.totalRounds);
  if (s.answerTime != null) room.settings.answerTime = clampNum(s.answerTime, 20, 120, room.settings.answerTime);
  if (s.thriAnswerTime != null) room.settings.thriAnswerTime = clampNum(s.thriAnswerTime, 30, 150, room.settings.thriAnswerTime);
  if (s.voteTime != null) room.settings.voteTime = clampNum(s.voteTime, 10, 60, room.settings.voteTime);
  if (typeof s.artStyle === 'string' && s.artStyle.trim()) room.settings.artStyle = s.artStyle.trim().slice(0, 60);
  broadcastState(room);
}

// Play again: reset scores/round but KEEP players, settings, AI prompts, and the
// usedPrompts history so questions don't repeat across consecutive games.
function hostPlayAgain(socket, { roomCode }) {
  const room = getRoom(roomCode);
  if (!room || socket.id !== room.hostSocketId) return;
  clearTimer(room);
  clearPending(room);
  room.round = 0;
  room.state = STATES.LOBBY;
  room.roundPrompts = [];
  room.currentPromptIndex = 0;
  room.thriAnswerIndex = 0;
  room.lastResults = null;
  room.currentImage = null;
  room.winners = [];
  room.awards = [];
  room.players.forEach((p) => {
    p.score = 0;
    p.roundStartScore = 0;
    p.stats = { votes: 0, quiplashes: 0, wins: 0, zeros: 0, best: 0 };
  });
  emitPlayers(room);
  broadcastState(room);
}

// Broadcast a floating emoji reaction from a player/audience to the room.
const ALLOWED_EMOJI = ['😂', '😮', '🔥', '💀', '👏', '❤️', '🤡', '😬'];
function emojiReaction(socket, { roomCode, emoji }) {
  const room = getRoom(roomCode);
  if (!room || !ALLOWED_EMOJI.includes(emoji)) return;
  const player = room.players.get(socket.data.playerId);
  io.to(room.code).emit('emoji_burst', {
    emoji,
    avatar: player ? player.avatar : 'blob',
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
  });
}

// ---------------------------------------------------------------------------
// Disconnect handling
// ---------------------------------------------------------------------------

function handleDisconnect(socket) {
  const code = socket.data.roomCode;
  if (!code) return;
  const room = getRoom(code);
  if (!room) return;

  // Host disconnected -> DON'T destroy immediately. Keep the room alive for a
  // grace window so a refresh / network blip can reattach (attachHost). Players
  // keep playing; the client shows a "host reconnecting" banner.
  if (socket.id === room.hostSocketId) {
    if (room.hostGraceTimeout) return; // already counting down
    room.hostConnected = false;
    broadcastState(room);
    room.hostGraceTimeout = setTimeout(() => {
      room.hostGraceTimeout = null;
      io.to(room.code).emit('game_ended', { reason: 'The host left and did not return.' });
      destroyRoom(room);
    }, HOST_GRACE_MS);
    return;
  }

  const playerId = socket.data.playerId;
  const player = room.players.get(playerId);
  if (!player) return;

  if (room.state === STATES.LOBBY) {
    // In the lobby we can simply drop them.
    room.players.delete(playerId);
  } else {
    player.connected = false;
  }
  emitPlayers(room);
  broadcastState(room);

  // If we were waiting on this player's answer/vote, maybe we can advance now.
  if (room.state === STATES.ANSWERING) maybeFinishAnswering(room);
  if (room.state === STATES.VOTING) {
    const prompt = room.roundPrompts[room.currentPromptIndex];
    if (!prompt) return; // defensive: nothing to tally
    const eligible = getEligibleVoterIds(room, prompt);
    if (eligible.length > 0 && eligible.every((id) => prompt.votes[id])) endTimerNow(room);
  }
}

// ---------------------------------------------------------------------------
// Host (re)attach to an existing room (e.g. host screen reconnect)
// ---------------------------------------------------------------------------

function attachHost(socket, { roomCode }) {
  const room = getRoom(roomCode);
  if (!room) {
    socket.emit('host_error', { message: 'Room not found.' });
    return;
  }
  // The host reconnected (refresh / network blip): cancel the pending teardown.
  if (room.hostGraceTimeout) {
    clearTimeout(room.hostGraceTimeout);
    room.hostGraceTimeout = null;
  }
  room.hostSocketId = socket.id;
  room.hostConnected = true;
  socket.join(room.code);
  socket.data.roomCode = room.code;
  socket.data.isHost = true;
  socket.emit('host_attached', { roomCode: room.code });
  broadcastState(room);
}

module.exports = {
  init,
  STATES,
  createRoom,
  getRoom,
  joinGame,
  startGame,
  submitAnswer,
  submitVote,
  hostNext,
  hostSkip,
  hostKick,
  hostEnd,
  updateSettings,
  hostPlayAgain,
  emojiReaction,
  attachHost,
  handleDisconnect,
  // exported for testing/inspection
  rooms,
};
