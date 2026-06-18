import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGame } from '../context/GameContext.jsx';
import socket from '../socket.js';
import { themeFor, fonts } from '../gameTheme.js';
import SwirlyBackground from './ui/SwirlyBackground.jsx';
import RoomCodeBadge from './ui/RoomCodeBadge.jsx';
import ClayButton from './ui/ClayButton.jsx';
import EmojiOverlay from './ui/EmojiOverlay.jsx';
import BlobCharacter from './characters/BlobCharacter.jsx';
import { startMusic, stopMusic } from '../utils/sound.js';

import LobbyScreen from './screens/LobbyScreen.jsx';
import RoundAnnouncement from './screens/RoundAnnouncement.jsx';
import ThriplashScreen from './screens/ThriplashScreen.jsx';
import AnsweringPhase from './screens/AnsweringPhase.jsx';
import VotingPhase from './screens/VotingPhase.jsx';
import RevealPhase from './screens/RevealPhase.jsx';
import ScoreboardScreen from './screens/ScoreboardScreen.jsx';
import WinnerScreen from './screens/WinnerScreen.jsx';

function roundLabel(round) {
  if (round === 3) return 'ROUND 3 — THRIPLASH!';
  if (round >= 1) return `ROUND ${round} OF 3`;
  return '';
}

// Map a game state to its host screen.
function ScreenFor({ gameState, round }) {
  switch (gameState) {
    case 'LOBBY':
      return <LobbyScreen />;
    case 'ROUND_START':
      return round === 3 ? <ThriplashScreen /> : <RoundAnnouncement />;
    case 'ANSWERING':
      return <AnsweringPhase />;
    case 'COLLECTING':
      return (
        <div className="flex flex-col items-center justify-center text-center" style={{ minHeight: '60vh' }}>
          <div className="animate-spin360 h-16 w-16 rounded-full border-4 border-white/20 border-t-quipgold" />
          <p className="text-white text-2xl mt-6" style={{ fontFamily: fonts.display }}>Collecting answers…</p>
        </div>
      );
    case 'REVEAL_PROMPT':
    case 'VOTING':
      return <VotingPhase />;
    case 'REVEAL_VOTES':
      return <RevealPhase />;
    case 'SCOREBOARD':
      return <ScoreboardScreen />;
    case 'WINNER_SCREEN':
      return <WinnerScreen />;
    default:
      return null;
  }
}

export default function HostScreen() {
  const { gameState, payload, hostRoomCode, actions, ended } = useGame();
  const bootRef = useRef(false);

  // Host session resilience: remember the room code so a refresh or a dropped
  // socket REATTACHES to the existing room (attach_host) instead of spawning a
  // brand-new one — and the server keeps the room alive during the gap.
  useEffect(() => {
    const ensureHost = () => {
      const code = localStorage.getItem('ql_host');
      if (code) socket.emit('attach_host', { roomCode: code });
      else socket.emit('create_room');
    };
    const onConnect = () => ensureHost(); // fires on reconnect (and first connect if not yet connected)
    const onCreated = ({ roomCode }) => roomCode && localStorage.setItem('ql_host', roomCode);
    const onAttached = ({ roomCode }) => roomCode && localStorage.setItem('ql_host', roomCode);
    const onHostError = () => {
      localStorage.removeItem('ql_host');
      socket.emit('create_room');
    };
    const onEnded = () => localStorage.removeItem('ql_host');

    socket.on('connect', onConnect);
    socket.on('room_created', onCreated);
    socket.on('host_attached', onAttached);
    socket.on('host_error', onHostError);
    socket.on('game_ended', onEnded);

    // Bootstrap once (ref survives StrictMode's double-invoke). If the socket
    // isn't connected yet, onConnect will bootstrap when it connects.
    if (!bootRef.current) {
      bootRef.current = true;
      if (socket.connected) ensureHost();
    }
    return () => {
      socket.off('connect', onConnect);
      socket.off('room_created', onCreated);
      socket.off('host_attached', onAttached);
      socket.off('host_error', onHostError);
      socket.off('game_ended', onEnded);
    };
  }, []);

  const roomCode = hostRoomCode || payload.roomCode || '----';
  const theme = themeFor(gameState, payload.round);
  const showRoundLabel = !['LOBBY', 'ROUND_START', 'WINNER_SCREEN'].includes(gameState);

  return (
    <SwirlyBackground variant={theme}>
      {/* Header */}
      <header className="flex items-start justify-between p-5 md:p-7">
        {gameState !== 'LOBBY' ? (
          <div className="leading-none" style={{ fontFamily: fonts.heading, fontSize: 'clamp(1.5rem,3vw,2.5rem)', textShadow: '2px 2px 0 #000' }}>
            <span style={{ color: '#f97316' }}>QUIP</span>
            <span style={{ color: '#a855f7' }}>LASH</span>
          </div>
        ) : (
          <div />
        )}
        <RoomCodeBadge roomCode={roomCode} />
      </header>

      {showRoundLabel && (
        <div className="text-center -mt-2 mb-2" style={{ fontFamily: fonts.heading, color: theme.title, fontSize: 'clamp(1.2rem,2.5vw,2rem)', textShadow: '2px 2px 0 #000' }}>
          {roundLabel(payload.round)}
        </div>
      )}

      {ended ? (
        <div className="flex flex-col items-center justify-center text-center" style={{ minHeight: '60vh' }}>
          <h2 className="text-white mb-4" style={{ fontFamily: fonts.heading, fontSize: '3rem', textShadow: '2px 2px 0 #000' }}>Game Over</h2>
          <p className="text-white/70 text-xl mb-8" style={{ fontFamily: fonts.body }}>{ended.reason}</p>
          <ClayButton variant="primary" onClick={() => window.location.reload()}>New Game</ClayButton>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={gameState}
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.02 }}
            transition={{ duration: 0.3 }}
          >
            <ScreenFor gameState={gameState} round={payload.round} />
          </motion.div>
        </AnimatePresence>
      )}

      {!ended && <HostControls gameState={gameState} roomCode={roomCode} actions={actions} />}
      <EmojiOverlay />
    </SwirlyBackground>
  );
}

function HostControls({ gameState, roomCode, actions }) {
  const { players } = useGame();
  const [showKick, setShowKick] = useState(false);
  const [music, setMusic] = useState(false);

  const canAdvance = ['ROUND_START', 'REVEAL_PROMPT', 'REVEAL_VOTES', 'SCOREBOARD', 'ANSWERING', 'VOTING'].includes(gameState);
  const isManual = gameState === 'REVEAL_VOTES' || gameState === 'SCOREBOARD';
  const label = gameState === 'REVEAL_VOTES' ? 'Next ▶' : gameState === 'SCOREBOARD' ? 'Continue ▶' : 'Skip ▶';

  return (
    <div className="fixed bottom-4 right-4 flex flex-col items-end gap-2 z-30">
      {showKick && (
        <div className="rounded-xl p-3 mb-1 w-56 max-h-72 overflow-y-auto no-scrollbar" style={{ background: 'rgba(0,0,0,0.85)', border: '1px solid rgba(255,255,255,0.1)' }}>
          <div className="text-white/70 text-sm mb-2" style={{ fontFamily: fonts.display }}>Kick a player:</div>
          {players.length === 0 && <div className="text-white/40 text-sm">No players.</div>}
          {players.map((p) => (
            <button key={p.id} onClick={() => actions.hostKick(roomCode, p.id)} className="w-full text-left text-white hover:bg-red-900/40 rounded px-2 py-1 flex items-center gap-2">
              <BlobCharacter type={p.avatar} size={22} animate={false} />
              <span className="truncate" style={{ fontFamily: fonts.body }}>{p.username}</span>
            </button>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        {canAdvance && (
          <ClayButton size="sm" variant="primary" onClick={() => (isManual ? actions.hostNext(roomCode) : actions.hostSkip(roomCode))}>
            {label}
          </ClayButton>
        )}
        <ClayButton size="sm" variant="neutral" onClick={() => { if (music) { stopMusic(); setMusic(false); } else { startMusic(); setMusic(true); } }}>
          {music ? '🔊 Music' : '🔇 Music'}
        </ClayButton>
        <ClayButton size="sm" variant="neutral" onClick={() => setShowKick((s) => !s)}>Kick</ClayButton>
        <ClayButton size="sm" variant="danger" onClick={() => { if (window.confirm('End the game for everyone?')) actions.hostEnd(roomCode); }}>End</ClayButton>
      </div>
    </div>
  );
}
