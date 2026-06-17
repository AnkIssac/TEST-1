// index.js — Express + Socket.IO server.
// Serves the built React client and runs all real-time game traffic.

const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const gm = require('./gameManager');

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

app.get('/api/health', (req, res) => {
  res.json({ ok: true, rooms: gm.rooms.size });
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
      payload: { roomCode: room.code, state: gm.STATES.LOBBY, players: [], round: 0, totalRounds: 3 },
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

  socket.on('disconnect', () => gm.handleDisconnect(socket));
});

server.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Quiplash server listening on http://localhost:${PORT}`);
});
