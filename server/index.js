// index.js — Express + Socket.IO server.
// Serves the built React client and runs all real-time game traffic.

require('dotenv').config();

const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const gm = require('./gameManager');
const imageGen = require('./imageGen');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
});

gm.init(io);

const PORT = process.env.PORT || 3001;

// ---------------------------------------------------------------------------
// HTTP routes
// ---------------------------------------------------------------------------

app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ ok: true, rooms: gm.rooms.size });
});

// AI image generation. Reuses the same module the game uses internally, so the
// route exists per spec while the game itself drives generation server-side.
app.post('/api/generate-image', async (req, res) => {
  const prompt = (req.body && req.body.prompt) || '';
  const { imageUrl, skipped } = await imageGen.generateImage(prompt);
  res.json({ imageUrl, skipped });
});

// Serve the built client (production). In dev, Vite serves the client itself.
const clientDist = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(clientDist));

// SPA fallback — let React Router handle /host, /play, etc.
app.get('*', (req, res) => {
  res.sendFile(path.join(clientDist, 'index.html'), (err) => {
    if (err) {
      res
        .status(200)
        .send('Quiplash server is running. Build the client with `npm run build`.');
    }
  });
});

// ---------------------------------------------------------------------------
// Socket.IO wiring — clients are dumb; all logic lives in gameManager.
// ---------------------------------------------------------------------------

io.on('connection', (socket) => {
  // Host creates a room (host screen on load).
  socket.on('create_room', () => {
    const room = gm.createRoom(socket.id);
    socket.join(room.code);
    socket.data.roomCode = room.code;
    socket.data.isHost = true;
    socket.emit('room_created', { roomCode: room.code });
    socket.emit('game_state_update', {
      state: gm.STATES.LOBBY,
      payload: {
        roomCode: room.code,
        state: gm.STATES.LOBBY,
        players: [],
        round: 0,
        totalRounds: room.settings.totalRounds,
        settings: room.settings,
        hostConnected: true,
        minPlayers: 3,
        maxPlayers: 8,
      },
    });
  });

  // Host reconnect/attach to an existing room.
  socket.on('attach_host', (data) => gm.attachHost(socket, data || {}));

  // Player joins.
  socket.on('join_game', (data) => gm.joinGame(socket, data || {}));

  // Host starts the game.
  socket.on('start_game', (data) => gm.startGame(socket, data || {}));

  // Player submits an answer.
  socket.on('submit_answer', (data) => gm.submitAnswer(socket, data || {}));

  // Player submits a vote.
  socket.on('submit_vote', (data) => gm.submitVote(socket, data || {}));

  // Host advances the game.
  socket.on('host_next', (data) => gm.hostNext(socket, data || {}));

  // Host controls.
  socket.on('host_skip', (data) => gm.hostSkip(socket, data || {}));
  socket.on('host_kick', (data) => gm.hostKick(socket, data || {}));
  socket.on('host_end', (data) => gm.hostEnd(socket, data || {}));
  socket.on('host_settings', (data) => gm.updateSettings(socket, data || {}));
  socket.on('host_play_again', (data) => gm.hostPlayAgain(socket, data || {}));

  // Player/audience emoji reactions (float on the host screen).
  socket.on('emoji_reaction', (data) => gm.emojiReaction(socket, data || {}));

  socket.on('disconnect', () => gm.handleDisconnect(socket));
});

server.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Quiplash server listening on http://localhost:${PORT}`);
});
