import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../context/GameContext.jsx';
import Avatar from './Avatar.jsx';
import AnswerInput from './AnswerInput.jsx';
import VotingPanel from './VotingPanel.jsx';
import WinnerScreen from './WinnerScreen.jsx';

export default function PlayerScreen() {
  const { me, gameState, payload, players, ended, kicked } = useGame();
  const navigate = useNavigate();

  // Track our score at the start of each round to show "points this round".
  const roundStartScore = useRef(0);
  const lastRoundSeen = useRef(0);

  useEffect(() => {
    if (gameState === 'ROUND_START' && payload.round !== lastRoundSeen.current) {
      lastRoundSeen.current = payload.round;
      const mine = (payload.players || players).find((p) => p.id === me?.playerId);
      roundStartScore.current = mine ? mine.score : 0;
    }
  }, [gameState, payload, players, me]);

  // If we have no identity (e.g. opened /play directly), send back to join.
  useEffect(() => {
    if (!me) navigate('/');
  }, [me, navigate]);

  if (kicked) {
    return (
      <Centered>
        <div className="text-6xl mb-4">👋</div>
        <h2 className="font-display text-3xl text-white">You were removed</h2>
        <p className="text-white/60 mt-2">{kicked.reason}</p>
        <button onClick={() => navigate('/')} className="mt-6 rounded-xl bg-quipgold text-quipbg1 font-bold px-6 py-3">
          Back to Join
        </button>
      </Centered>
    );
  }

  if (ended) {
    return (
      <Centered>
        <div className="text-6xl mb-4">🏁</div>
        <h2 className="font-display text-3xl text-white">Game Over</h2>
        <p className="text-white/60 mt-2">{ended.reason}</p>
        <button onClick={() => navigate('/')} className="mt-6 rounded-xl bg-quipgold text-quipbg1 font-bold px-6 py-3">
          Back to Join
        </button>
      </Centered>
    );
  }

  if (!me) return null;

  return (
    <div className="min-h-full quip-gradient text-white">
      <div className="mx-auto max-w-[480px] min-h-screen flex flex-col">
        <TopBar me={me} />
        <div className="flex-1">
          {gameState === 'LOBBY' && <WaitingRoom me={me} players={players} />}
          {gameState === 'ROUND_START' && (
            <Centered>
              <h2 className="font-display text-4xl text-quipgold animate-float">
                {payload.round === 3 ? 'THRIPLASH!' : `Round ${payload.round}`}
              </h2>
              <p className="text-white/70 mt-2">Get ready…</p>
            </Centered>
          )}
          {gameState === 'ANSWERING' && <AnswerInput />}
          {gameState === 'COLLECTING' && (
            <Centered>
              <Spinner />
              <p className="mt-4 text-white/80">Collecting answers…</p>
            </Centered>
          )}
          {gameState === 'REVEAL_PROMPT' && (
            <Centered>
              <div className="text-5xl mb-3">📺</div>
              <p className="text-white/80 text-lg">Look at the main screen!</p>
              <p className="text-white/50 mt-1">Voting starts in a moment…</p>
            </Centered>
          )}
          {gameState === 'VOTING' && <VotingPanel />}
          {gameState === 'REVEAL_VOTES' && <PlayerReveal me={me} payload={payload} />}
          {gameState === 'SCOREBOARD' && (
            <PlayerScoreboard me={me} payload={payload} roundStartScore={roundStartScore.current} />
          )}
          {gameState === 'WINNER_SCREEN' && <WinnerScreen />}
        </div>
      </div>
    </div>
  );
}

function TopBar({ me }) {
  return (
    <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
      <div className="flex items-center gap-2">
        <Avatar shape={me.avatar} color={me.color} size={28} />
        <span className="font-bold">{me.isAudience ? 'Audience' : 'You'}</span>
      </div>
      <div className="text-white/50 text-sm">
        Room <span className="font-display tracking-widest text-white">{me.roomCode}</span>
      </div>
    </div>
  );
}

function WaitingRoom({ me, players }) {
  const others = players.filter((p) => p.id !== me.playerId);
  return (
    <div className="px-6 py-8 text-center">
      <div className="flex flex-col items-center gap-3 mb-6">
        <div className="animate-float">
          <Avatar shape={me.avatar} color={me.color} size={80} />
        </div>
        <p className="text-white/70">
          You're in as <span className="font-bold text-white">{me.colorName}</span>
        </p>
        {me.isAudience && (
          <span className="text-xs bg-gray-600 px-3 py-1 rounded-full">👥 Audience — you can vote</span>
        )}
      </div>

      <div className="rounded-2xl bg-white/5 border border-white/10 px-4 py-3 mb-6">
        <div className="text-white/50 text-sm">Room Code</div>
        <div className="font-display text-3xl tracking-[0.3em]">{me.roomCode}</div>
      </div>

      <p className="text-lg mb-3">Players in the room:</p>
      <div className="flex flex-wrap justify-center gap-3 mb-8">
        {players.map((p) => (
          <div key={p.id} className="flex items-center gap-2 bg-white/5 rounded-full pl-1 pr-3 py-1">
            <Avatar shape={p.avatar} color={p.color} size={24} />
            <span className="text-sm">{p.username}</span>
          </div>
        ))}
      </div>

      <div className="text-white/60 animate-float">⏳ Waiting for host to start…</div>
    </div>
  );
}

function PlayerReveal({ me, payload }) {
  const r = payload.results;
  if (!r) return null;
  const mine = r.breakdown.find((b) => b.optionId === me.playerId);
  const maxVotes = Math.max(0, ...r.breakdown.map((b) => b.votes));

  if (!mine) {
    // Wasn't an author of this prompt (or audience): spectator view.
    const top = r.breakdown[0];
    return (
      <Centered>
        <div className="text-5xl mb-3">🗳️</div>
        <p className="text-white/80 text-lg mb-4">Votes are in!</p>
        {top && (
          <div className="rounded-2xl bg-white/5 border border-white/10 px-4 py-3">
            <div className="text-quipgold font-bold">{top.percent}% — {top.authorName}</div>
            <div className="text-white/80 italic mt-1">{top.text}</div>
          </div>
        )}
      </Centered>
    );
  }

  const emoji = mine.votes === maxVotes && mine.votes > 0 ? '👑' : mine.votes === 0 ? '😬' : '😊';
  const headline =
    mine.votes === maxVotes && mine.votes > 0
      ? 'You got the most votes!'
      : mine.votes === 0
      ? 'Ouch — no votes this time.'
      : 'Nice — you got some votes!';

  return (
    <Centered>
      <div className="text-7xl mb-3">{emoji}</div>
      <h2 className="font-display text-3xl text-quipgold">{headline}</h2>
      <p className="text-white/80 mt-2 italic">"{mine.text}"</p>
      <div className="mt-4 text-xl">
        {mine.votes} vote{mine.votes === 1 ? '' : 's'} • {mine.percent}%
      </div>
      <div className="mt-2 text-quipgold font-display text-2xl">+{mine.points} points</div>
      {mine.quiplash && <div className="mt-2 font-display text-quipgold text-2xl animate-float">QUIPLASH! 🎉</div>}
    </Centered>
  );
}

function PlayerScoreboard({ me, payload, roundStartScore }) {
  const board = payload.scoreboard || [];
  const mine = board.find((p) => p.id === me.playerId);
  if (!mine) {
    return (
      <Centered>
        <p className="text-white/70">Scores updating…</p>
      </Centered>
    );
  }
  const earned = Math.max(0, mine.score - roundStartScore);
  return (
    <Centered>
      <div className="text-white/60 mb-1">After Round {payload.round}</div>
      <div className="font-display text-6xl text-quipgold mb-2">#{mine.rank}</div>
      <div className="flex items-center gap-2 mb-4">
        <Avatar shape={mine.avatar} color={mine.color} size={32} />
        <span className="font-bold text-xl">{mine.username}</span>
      </div>
      <div className="text-3xl font-display">{mine.score} pts</div>
      <div className="text-green-300 mt-1">+{earned} this round</div>
      <p className="text-white/50 mt-6">Full standings on the big screen.</p>
    </Centered>
  );
}

function Centered({ children }) {
  return <div className="flex flex-col items-center justify-center text-center px-6 py-16 min-h-[60vh]">{children}</div>;
}

function Spinner() {
  return <div className="animate-spin360 h-10 w-10 rounded-full border-4 border-white/20 border-t-quipgold" />;
}
