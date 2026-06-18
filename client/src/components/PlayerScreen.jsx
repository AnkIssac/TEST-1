import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useGame } from '../context/GameContext.jsx';
import { themeFor, fonts } from '../gameTheme.js';
import SwirlyBackground from './ui/SwirlyBackground.jsx';
import BlobCharacter from './characters/BlobCharacter.jsx';
import ClayButton from './ui/ClayButton.jsx';

import WaitingRoom from './player/WaitingRoom.jsx';
import AnswerInput from './player/AnswerInput.jsx';
import VotingPanel from './player/VotingPanel.jsx';
import ResultsReaction from './player/ResultsReaction.jsx';
import PlayerScoreboard from './player/PlayerScoreboard.jsx';
import EmojiBar from './player/EmojiBar.jsx';
import WinnerScreen from './WinnerScreen.jsx'; // player winner view (confetti / rank)
import { getSoundEnabled, setSoundEnabled } from '../utils/sound.js';

function PlayerBody({ gameState, payload, me }) {
  switch (gameState) {
    case 'LOBBY':
      return <WaitingRoom />;
    case 'ROUND_START':
      return (
        <div className="flex flex-col items-center justify-center text-center px-6 py-16">
          <h2 className="text-quipgold animate-float" style={{ fontFamily: fonts.heading, fontSize: '2.5rem' }}>
            {payload.round === 3 ? 'THRIPLASH!' : `Round ${payload.round}`}
          </h2>
          <p className="text-white/70 mt-2" style={{ fontFamily: fonts.body }}>Get ready…</p>
        </div>
      );
    case 'ANSWERING':
      return <AnswerInput />;
    case 'COLLECTING':
      return (
        <div className="flex flex-col items-center justify-center text-center px-6 py-16">
          <div className="animate-spin360 h-10 w-10 rounded-full border-4 border-white/20 border-t-quipgold" />
          <p className="mt-4 text-white/80" style={{ fontFamily: fonts.display }}>Collecting answers…</p>
        </div>
      );
    case 'REVEAL_PROMPT':
      return (
        <div className="flex flex-col items-center justify-center text-center px-6 py-16">
          <div className="text-5xl mb-3">📺</div>
          <p className="text-white/80 text-lg" style={{ fontFamily: fonts.display }}>Look at the main screen!</p>
          <p className="text-white/50 mt-1" style={{ fontFamily: fonts.body }}>Voting starts in a moment…</p>
        </div>
      );
    case 'VOTING':
      return <VotingPanel />;
    case 'REVEAL_VOTES':
      return <ResultsReaction />;
    case 'SCOREBOARD':
      return <PlayerScoreboard />;
    case 'WINNER_SCREEN':
      return <WinnerScreen />;
    default:
      return null;
  }
}

export default function PlayerScreen() {
  const { me, gameState, payload, ended, kicked, hostConnected, actions } = useGame();
  const navigate = useNavigate();
  const lastRoundSeen = useRef(0);

  // Cleanly leave: reset all player state, then go to the join screen. Without
  // the reset, the join screen would see stale `me` and bounce straight back.
  const backToJoin = () => {
    actions.leaveGame();
    navigate('/');
  };

  // If we have no identity (opened /play directly), go back to join.
  useEffect(() => {
    if (!me) navigate('/');
  }, [me, navigate]);

  const theme = themeFor(gameState, payload.round);

  if (kicked) {
    return (
      <SwirlyBackground variant={theme}>
        <Centered>
          <div className="text-6xl mb-4">👋</div>
          <h2 className="text-white" style={{ fontFamily: fonts.heading, fontSize: '2rem' }}>You were removed</h2>
          <p className="text-white/60 mt-2" style={{ fontFamily: fonts.body }}>{kicked.reason}</p>
          <div className="mt-6"><ClayButton autoFocus onClick={backToJoin}>Back to Join</ClayButton></div>
        </Centered>
      </SwirlyBackground>
    );
  }

  if (ended) {
    return (
      <SwirlyBackground variant={theme}>
        <Centered>
          <div className="text-6xl mb-4">🏁</div>
          <h2 className="text-white" style={{ fontFamily: fonts.heading, fontSize: '2rem' }}>Game Over</h2>
          <p className="text-white/60 mt-2" style={{ fontFamily: fonts.body }}>{ended.reason}</p>
          <div className="mt-6"><ClayButton autoFocus onClick={backToJoin}>Back to Join</ClayButton></div>
        </Centered>
      </SwirlyBackground>
    );
  }

  if (!me) return null;

  return (
    <SwirlyBackground variant={theme}>
      <div className="mx-auto max-w-[480px] min-h-screen flex flex-col">
        <TopBar me={me} onLeave={backToJoin} />
        {!hostConnected && (
          <div className="text-center text-amber-200 text-sm py-1.5 px-3" style={{ background: 'rgba(120,80,0,0.4)', fontFamily: fonts.body }}>
            📺 Host reconnecting… hang tight, the game is paused.
          </div>
        )}
        <div className="flex-1">
          <AnimatePresence mode="wait">
            <motion.div key={gameState} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
              <PlayerBody gameState={gameState} payload={payload} me={me} />
            </motion.div>
          </AnimatePresence>
        </div>
        {['REVEAL_PROMPT', 'VOTING', 'REVEAL_VOTES', 'SCOREBOARD', 'WINNER_SCREEN'].includes(gameState) && (
          <div className="sticky bottom-0" style={{ background: 'linear-gradient(0deg, rgba(0,0,0,0.45), transparent)' }}>
            <EmojiBar />
          </div>
        )}
      </div>
    </SwirlyBackground>
  );
}

function TopBar({ me, onLeave }) {
  const [soundOn, setSoundOn] = useState(getSoundEnabled());
  const toggleSound = () => {
    const next = !soundOn;
    setSoundEnabled(next);
    setSoundOn(next);
  };
  return (
    <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
      <div className="flex items-center gap-2">
        <BlobCharacter type={me.avatar} size={28} animate={false} />
        <span className="text-white" style={{ fontFamily: fonts.display }}>{me.isAudience ? 'Audience' : 'You'}</span>
      </div>
      <div className="flex items-center gap-3">
        <div className="text-white/50 text-sm" style={{ fontFamily: fonts.body }}>
          Room <span className="text-white tracking-widest" style={{ fontFamily: fonts.display }}>{me.roomCode}</span>
        </div>
        <button
          onClick={toggleSound}
          aria-label={soundOn ? 'Mute sound' : 'Unmute sound'}
          className="text-lg leading-none px-2 py-1 rounded-md"
          style={{ background: 'rgba(255,255,255,0.06)' }}
        >
          {soundOn ? '🔊' : '🔇'}
        </button>
        <button
          onClick={onLeave}
          aria-label="Leave game"
          className="text-white/50 hover:text-white text-lg leading-none px-2 py-1 rounded-md"
          style={{ background: 'rgba(255,255,255,0.06)' }}
        >
          ✕
        </button>
      </div>
    </div>
  );
}

function Centered({ children }) {
  return <div className="flex flex-col items-center justify-center text-center px-6 py-16 min-h-[70vh]">{children}</div>;
}
