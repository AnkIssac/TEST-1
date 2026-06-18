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

  useEffect(() => {
    function onConnect() {
      setConnected(true);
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
    }
    function onKicked({ reason }) {
      setKicked({ reason });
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
      socket.emit('join_game', { roomCode: (roomCode || '').toUpperCase(), username });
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
    setMyPrompts,
    actions,
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}
