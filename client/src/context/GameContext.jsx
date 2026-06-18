import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import socket from '../socket.js';
import { playSound, primeAudio } from '../utils/sound.js';

const GameContext = createContext(null);

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used within GameProvider');
  return ctx;
}

export function GameProvider({ children }) {
  // Unified server state — the single source of truth for what to render.
  const [gameState, setGameState] = useState('LOBBY');
  const [payload, setPayload] = useState({});
  const [players, setPlayers] = useState([]);
  const [timer, setTimer] = useState({ secondsRemaining: 0, total: 0 });
  const [voteCounts, setVoteCounts] = useState({}); // { promptId, counts }
  const [revealImage, setRevealImage] = useState(null); // { promptId, imageUrl, skipped }

  // Player-only identity (the minimal client-side state we must keep).
  const [me, setMe] = useState(null); // { playerId, color, avatar, isAudience, roomCode }
  const [myPrompts, setMyPrompts] = useState(null); // { prompts, isThriplash, ... }
  const [joinError, setJoinError] = useState('');
  const [connected, setConnected] = useState(socket.connected);

  // Host-only identity.
  const [hostRoomCode, setHostRoomCode] = useState(null);
  const [ended, setEnded] = useState(null); // { reason }
  const [kicked, setKicked] = useState(null);

  const warnedRef = useRef(false); // ensures one timer-warning beep per phase
  const sessionRef = useRef(null); // { roomCode, username } for player auto-rejoin
  const leftRef = useRef(false); // true once the player intentionally leaves

  useEffect(() => {
    function onConnect() {
      setConnected(true);
      // Auto-rejoin after a dropped socket so a network blip / phone backgrounding
      // doesn't end the player's game. Skipped if they intentionally left.
      const s = sessionRef.current;
      if (s && !leftRef.current) {
        socket.emit('join_game', { roomCode: s.roomCode, username: s.username });
      }
    }
    function onDisconnect() {
      setConnected(false);
    }

    function onGameState({ state, payload: p }) {
      setGameState(state);
      setPayload(p || {});
      if (p && p.players) setPlayers(p.players);
      // Reset the per-phase warning beep latch when phase changes.
      warnedRef.current = false;
      // Clear stale vote counts when leaving voting.
      if (state !== 'VOTING' && state !== 'REVEAL_VOTES') setVoteCounts({});
      // Back in the lobby (e.g. Play Again) — clear any terminal screens.
      if (state === 'LOBBY') {
        setEnded(null);
        setKicked(null);
      }
      // Prompts only matter while answering.
      if (state !== 'ANSWERING') setMyPrompts(null);
      // Reveal image: seed from the payload mirror on entry, clear on exit.
      if (state === 'REVEAL_VOTES') setRevealImage((p && p.image) || null);
      else setRevealImage(null);
      // Sound hooks at key moments.
      if (state === 'REVEAL_VOTES' && p && p.results && p.results.anyQuiplash) {
        playSound('quiplash');
      }
      if (state === 'SCOREBOARD') playSound('round_end');
      if (state === 'WINNER_SCREEN') playSound('winner');
    }

    function onPlayerJoined({ players: pl }) {
      if (pl) setPlayers(pl);
    }

    function onTimerTick({ secondsRemaining, total }) {
      setTimer({ secondsRemaining, total: total ?? 0 });
      if (secondsRemaining <= 10 && secondsRemaining > 0 && !warnedRef.current) {
        warnedRef.current = true;
        playSound('timer_warning');
      }
      // Beep each of the final few seconds for tension.
      if (secondsRemaining <= 5 && secondsRemaining > 0) {
        playSound('timer_warning');
      }
    }

    function onVoteUpdate({ promptId, voteCounts: vc }) {
      setVoteCounts({ promptId, counts: vc });
    }

    function onJoined(data) {
      setMe(data);
      setJoinError('');
    }
    function onJoinError({ message }) {
      setJoinError(message || 'Could not join.');
    }
    function onYourPrompts(data) {
      setMyPrompts(data);
    }
    function onRoomCreated({ roomCode }) {
      setHostRoomCode(roomCode);
    }
    function onGameEnded({ reason }) {
      setEnded({ reason });
      sessionRef.current = null;
      try { localStorage.removeItem('ql_player'); } catch (e) {}
    }
    function onKicked({ reason }) {
      setKicked({ reason });
      sessionRef.current = null;
      try { localStorage.removeItem('ql_player'); } catch (e) {}
    }
    function onImageReady(img) {
      setRevealImage(img || null);
      if (img && img.imageUrl) playSound('whoosh');
    }

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('game_state_update', onGameState);
    socket.on('player_joined', onPlayerJoined);
    socket.on('timer_tick', onTimerTick);
    socket.on('vote_update', onVoteUpdate);
    socket.on('joined', onJoined);
    socket.on('join_error', onJoinError);
    socket.on('your_prompts', onYourPrompts);
    socket.on('room_created', onRoomCreated);
    socket.on('host_attached', onRoomCreated);
    socket.on('game_ended', onGameEnded);
    socket.on('kicked', onKicked);
    socket.on('image_ready', onImageReady);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('game_state_update', onGameState);
      socket.off('player_joined', onPlayerJoined);
      socket.off('timer_tick', onTimerTick);
      socket.off('vote_update', onVoteUpdate);
      socket.off('joined', onJoined);
      socket.off('join_error', onJoinError);
      socket.off('your_prompts', onYourPrompts);
      socket.off('room_created', onRoomCreated);
      socket.off('host_attached', onRoomCreated);
      socket.off('game_ended', onGameEnded);
      socket.off('kicked', onKicked);
      socket.off('image_ready', onImageReady);
    };
  }, []);

  // ---- Emitters (client -> server) ----
  const actions = {
    createRoom: () => {
      primeAudio();
      socket.emit('create_room');
    },
    joinGame: (roomCode, username) => {
      primeAudio();
      setJoinError('');
      const code = (roomCode || '').toUpperCase();
      leftRef.current = false;
      sessionRef.current = { roomCode: code, username }; // enable auto-rejoin on reconnect
      // Persist so a full page reload (mobile refresh / accidental close) can rejoin.
      try { localStorage.setItem('ql_player', JSON.stringify({ roomCode: code, username, ts: Date.now() })); } catch (e) {}
      socket.emit('join_game', { roomCode: code, username });
    },
    // Cleanly leave: stop auto-rejoin and reset all player-side state so the
    // join screen doesn't bounce us back into a dead game.
    leaveGame: () => {
      leftRef.current = true;
      sessionRef.current = null;
      try { localStorage.removeItem('ql_player'); } catch (e) {}
      setMe(null);
      setEnded(null);
      setKicked(null);
      setMyPrompts(null);
      setJoinError('');
      setGameState('LOBBY');
      setPayload({});
      setVoteCounts({});
      setRevealImage(null);
    },
    startGame: (roomCode) => socket.emit('start_game', { roomCode }),
    submitAnswer: (roomCode, promptId, answer) =>
      socket.emit('submit_answer', { roomCode, promptId, answer }),
    submitVote: (roomCode, promptId, chosenPlayerId) => {
      playSound('vote_cast');
      socket.emit('submit_vote', { roomCode, promptId, chosenPlayerId });
    },
    hostNext: (roomCode) => socket.emit('host_next', { roomCode }),
    hostSkip: (roomCode) => socket.emit('host_skip', { roomCode }),
    hostKick: (roomCode, playerId) => socket.emit('host_kick', { roomCode, playerId }),
    hostEnd: (roomCode) => socket.emit('host_end', { roomCode }),
    hostSettings: (roomCode, settings) => socket.emit('host_settings', { roomCode, settings }),
    hostPlayAgain: (roomCode) => socket.emit('host_play_again', { roomCode }),
    emojiReaction: (roomCode, emoji) => socket.emit('emoji_reaction', { roomCode, emoji }),
  };

  const value = {
    socket,
    connected,
    gameState,
    payload,
    players,
    timer,
    voteCounts,
    revealImage,
    narratorQuip: (payload && payload.results && payload.results.narratorQuip) || null,
    me,
    myPrompts,
    joinError,
    hostRoomCode,
    ended,
    kicked,
    hostConnected: payload && payload.hostConnected !== false,
    setMyPrompts,
    actions,
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}
