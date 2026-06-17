import { io } from 'socket.io-client';

// In dev, Vite proxies /socket.io to the Express server (port 3001).
// In production, the same Express server serves the client, so a relative
// connection works in both environments.
const socket = io('/', {
  autoConnect: true,
  transports: ['websocket', 'polling'],
});

export default socket;
