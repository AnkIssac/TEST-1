import React, { useEffect, useRef, useState } from 'react';
import { useGame } from '../context/GameContext.jsx';
import { CircularTimer } from './Timer.jsx';
import Avatar from './Avatar.jsx';
import Scoreboard from './Scoreboard.jsx';
import QuiplashAnimation from './QuiplashAnimation.jsx';
import { Confetti } from './WinnerScreen.jsx';

const RAINBOW = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#14b8a6', '#3b82f6', '#a855f7', '#ec4899'];

function answerColor(index, isThriplash) {
  if (isThriplash) return RAINBOW[index % RAINBOW.length];
  return index === 0 ? '#f97316' : '#a855f7'; // orange / purple
}

// Small number-counting-up animation for vote percentages.
function CountUp({ value, className }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf;
    const start = performance.now();
    const dur = 900;
    const from = 0;
    const tick = (t) => {
      const p = Math.min(1, (t - start) / dur);
      setN(Math.round(from + (value - from) * p));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <span className={className}>{n}</span>;
}

function roundLabel(round) {
  if (round === 3) return 'ROUND 3 — THRIPLASH!';
  if (round >= 1) return `ROUND ${round} OF 3`;
  return '';
}

export default function HostScreen() {
  const { gameState, payload, players, timer, voteCounts, hostRoomCode, actions, ended } = useGame();
  const createdRef = useRef(false);
  const [showKick, setShowKick] = useState(false);

  // Create the room exactly once when the host screen mounts.
  useEffect(() => {
    if (!createdRef.current) {
      createdRef.current = true;
      actions.createRoom();
    }
  }, [actions]);

  const roomCode = hostRoomCode || payload.roomCode || '----';
  const activeCount = players.filter((p) => !p.isAudience).length;
  const canStart = activeCount >= (payload.minPlayers || 3);

  if (ended) {
    return (
      <Shell roomCode={roomCode} round={payload.round}>
        <div className="flex-1 flex flex-col items-center justify-center text-center">
          <h2 className="font-display text-5xl text-white mb-4">Game Over</h2>
          <p className="text-white/70 text-xl">{ended.reason}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-8 rounded-xl bg-quipgold text-quipbg1 font-display text-2xl px-8 py-3"
          >
            New Game
          </button>
        </div>
      </Shell>
    );
  }

  return (
    <Shell roomCode={roomCode} round={payload.round} showCode={gameState === 'LOBBY'}>
      {/* Round indicator */}
      {gameState !== 'LOBBY' && gameState !== 'WINNER_SCREEN' && (
        <div className="text-center font-display text-2xl md:text-3xl text-quipgold tracking-wide mb-2">
          {roundLabel(payload.round)}
        </div>
      )}

      <div className="flex-1 flex flex-col items-center justify-center w-full">
        {gameState === 'LOBBY' && (
          <Lobby roomCode={roomCode} players={players} canStart={canStart} onStart={() => actions.startGame(roomCode)} />
        )}

        {gameState === 'ROUND_START' && (
          <div className="text-center animate-float">
            <h1 className="font-display text-7xl md:text-8xl text-white drop-shadow-lg">
              {roundLabel(payload.round)}
            </h1>
            <p className="text-white/60 text-2xl mt-4">Get ready…</p>
          </div>
        )}

        {gameState === 'ANSWERING' && <Answering payload={payload} timer={timer} players={players} />}

        {gameState === 'COLLECTING' && (
          <div className="text-center">
            <div className="animate-spin360 mx-auto h-16 w-16 rounded-full border-4 border-white/20 border-t-quipgold" />
            <p className="text-white text-2xl mt-6">Collecting answers…</p>
          </div>
        )}

        {(gameState === 'REVEAL_PROMPT' || gameState === 'VOTING') && (
          <Voting gameState={gameState} payload={payload} timer={timer} voteCounts={voteCounts} />
        )}

        {gameState === 'REVEAL_VOTES' && <RevealVotes payload={payload} />}

        {gameState === 'SCOREBOARD' && (
          <Scoreboard entries={payload.scoreboard || []} title={`AFTER ROUND ${payload.round}`} />
        )}

        {gameState === 'WINNER_SCREEN' && <HostWinner payload={payload} />}
      </div>

      {/* Host controls (discreet, bottom-right) */}
      <HostControls
        gameState={gameState}
        roomCode={roomCode}
        actions={actions}
        players={players}
        showKick={showKick}
        setShowKick={setShowKick}
      />
    </Shell>
  );
}

// ---------------------------------------------------------------------------
// Shell — background, title, room code box
// ---------------------------------------------------------------------------
function Shell({ children, roomCode, showCode = true }) {
  return (
    <div className="relative min-h-screen quip-gradient flex flex-col p-6 md:p-10 overflow-hidden">
      <header className="flex items-start justify-between">
        <h1
          className="font-display text-4xl md:text-6xl text-quipgold"
          style={{ textShadow: '0 3px 0 rgba(0,0,0,0.3)' }}
        >
          QUIPLASH
        </h1>
        {showCode && (
          <div className="rounded-2xl bg-black/40 border-2 border-quipgold px-5 py-2 text-right shadow-[0_0_25px_rgba(255,210,63,0.5)]">
            <div className="text-white/60 text-xs uppercase tracking-widest">Room Code</div>
            <div className="font-display text-4xl md:text-5xl text-white tracking-[0.3em]">{roomCode}</div>
          </div>
        )}
      </header>
      {children}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Lobby
// ---------------------------------------------------------------------------
function Lobby({ roomCode, players, canStart, onStart }) {
  const active = players.filter((p) => !p.isAudience);
  const audience = players.filter((p) => p.isAudience);
  return (
    <div className="w-full max-w-4xl text-center">
      <p className="text-white/80 text-2xl mb-2">
        Join at this device's address on your phone, then enter code
      </p>
      <div className="font-display text-6xl text-quipgold mb-8 tracking-[0.3em]">{roomCode}</div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        {active.map((p) => (
          <div key={p.id} className="flex flex-col items-center gap-2 bg-white/5 rounded-2xl p-4 animate-float">
            <Avatar shape={p.avatar} color={p.color} size={56} />
            <span className="text-white font-bold truncate max-w-full">{p.username}</span>
          </div>
        ))}
        {active.length === 0 && <p className="col-span-full text-white/50 text-xl">Waiting for players…</p>}
      </div>

      {audience.length > 0 && (
        <p className="text-white/50 mb-6">
          👥 {audience.length} in the audience: {audience.map((a) => a.username).join(', ')}
        </p>
      )}

      <p className="text-white/60 mb-4">
        {active.length} player{active.length === 1 ? '' : 's'} joined (need at least 3, up to 8)
      </p>
      <button
        onClick={onStart}
        disabled={!canStart}
        className="rounded-2xl bg-quipgold text-quipbg1 font-display text-4xl px-12 py-4 disabled:opacity-30 active:scale-95 transition shadow-lg"
      >
        START GAME
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Answering
// ---------------------------------------------------------------------------
function Answering({ payload, timer, players }) {
  const a = payload.answering || {};
  return (
    <div className="text-center w-full max-w-3xl">
      <CircularTimer secondsRemaining={timer.secondsRemaining} total={timer.total} size={150} />
      <h2 className="font-display text-4xl text-white mt-6 mb-2">
        {a.isThriplash ? 'Everyone, answer the prompt!' : 'Answer your prompts!'}
      </h2>
      {a.isThriplash && a.thriPrompt && (
        <div className="rounded-2xl bg-white/5 border border-white/10 px-6 py-5 my-4">
          <div className="text-quipgold font-display text-xl mb-2">
            Prompt {(a.thriIndex ?? 0) + 1} of {a.thriTotal}
          </div>
          <p className="text-white text-3xl leading-snug">{a.thriPrompt}</p>
        </div>
      )}
      <p className="text-white/70 text-2xl mt-4">
        ✍️ {a.submittedCount} / {a.expectedCount} submitted
      </p>
      <p className="text-white/50 mt-2">Check your phone to type your answers.</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Voting (REVEAL_PROMPT + VOTING)
// ---------------------------------------------------------------------------
function Voting({ gameState, payload, timer, voteCounts }) {
  const prompt = payload.prompt;
  if (!prompt) return null;
  const isThriplash = payload.isThriplash;
  const counts = voteCounts && voteCounts.promptId === prompt.id ? voteCounts.counts : {};

  return (
    <div className="w-full max-w-5xl text-center">
      <div className="text-white/60 mb-2">
        Prompt {payload.promptNumber} of {payload.promptTotal}
      </div>
      <div className="rounded-3xl bg-white/5 border border-white/10 px-8 py-6 mb-6">
        <p className="text-white font-display text-4xl md:text-5xl leading-tight">{prompt.text}</p>
      </div>

      {gameState === 'VOTING' && (
        <div className="flex justify-center mb-6">
          <CircularTimer secondsRemaining={timer.secondsRemaining} total={timer.total} size={110} />
        </div>
      )}

      <div className={`grid gap-4 ${isThriplash ? 'sm:grid-cols-2' : 'sm:grid-cols-2'}`}>
        {prompt.answers.map((ans, idx) => (
          <div
            key={ans.optionId}
            className="rounded-2xl border-2 px-6 py-6 text-left"
            style={{ borderColor: answerColor(idx, isThriplash), background: 'rgba(255,255,255,0.04)' }}
          >
            <div className="flex items-center justify-between">
              <span className={`text-white text-2xl ${ans.isSafety ? 'italic text-white/60' : ''}`}>
                {ans.text}
                {ans.isSafety && <span className="text-sm ml-2 text-white/40">(Safety Quip)</span>}
              </span>
              {gameState === 'VOTING' && (
                <span className="font-display text-2xl text-quipgold ml-3 tabular-nums">
                  {counts[ans.optionId] || 0}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      <p className="text-white/60 text-xl mt-6">
        {gameState === 'REVEAL_PROMPT' ? 'Get ready to vote…' : '📱 Vote on your device!'}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Reveal votes
// ---------------------------------------------------------------------------
function RevealVotes({ payload }) {
  const r = payload.results;
  if (!r) return null;
  return (
    <div className="w-full max-w-4xl text-center relative">
      {r.anyQuiplash && <QuiplashAnimation text={r.isItAQuiplash ? "IT'S A QUIPLASH!" : 'QUIPLASH!'} />}
      <div className="rounded-2xl bg-white/5 border border-white/10 px-6 py-4 mb-6">
        <p className="text-white font-display text-3xl">{r.promptText}</p>
      </div>

      <div className="space-y-4">
        {r.breakdown.map((b, idx) => (
          <div key={b.optionId} className="rounded-2xl bg-white/5 border border-white/10 p-4 text-left">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3 min-w-0">
                <Avatar shape={b.authorAvatar} color={b.authorColor} size={36} />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-white font-bold text-xl truncate">{b.authorName}</span>
                    {b.isAudience && <span className="text-xs bg-gray-600 px-2 py-0.5 rounded-full text-gray-200">👥</span>}
                    {b.quiplash && <span className="text-quipgold font-display">QUIPLASH! +500</span>}
                  </div>
                  <div className={`text-white/80 ${b.isSafety ? 'italic text-white/50' : ''}`}>
                    {b.text}
                    {b.isSafety && <span className="text-xs ml-2 text-white/40">(auto)</span>}
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0 ml-3">
                <CountUp value={b.percent} className="font-display text-3xl text-white" />
                <span className="font-display text-3xl text-white">%</span>
                <div className="text-quipgold font-bold">+{b.points}</div>
              </div>
            </div>
            <div className="h-4 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className="animate-bar h-full rounded-full"
                style={{ width: `${b.percent}%`, backgroundColor: answerColor(idx, r.isThriplash) }}
              />
            </div>
            <div className="text-white/50 text-sm mt-1">
              {b.votes} vote{b.votes === 1 ? '' : 's'}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Host winner screen = final scoreboard + winner banner + confetti
// ---------------------------------------------------------------------------
function HostWinner({ payload }) {
  const winners = payload.winners || [];
  return (
    <div className="w-full relative">
      <Confetti count={120} />
      <div className="text-center mb-8">
        <div className="text-6xl mb-2">👑</div>
        <h1 className="font-display text-6xl text-quipgold" style={{ textShadow: '0 4px 0 rgba(0,0,0,0.3)' }}>
          {winners.length > 1 ? "IT'S A TIE!" : 'WINNER!'}
        </h1>
        <div className="flex items-center justify-center gap-6 mt-4 flex-wrap">
          {winners.map((w) => (
            <div key={w.id} className="flex items-center gap-3 bg-white/10 rounded-2xl px-5 py-3 animate-float">
              <Avatar shape={w.avatar} color={w.color} size={48} />
              <div className="text-left">
                <div className="text-white font-display text-3xl">{w.username}</div>
                <div className="text-quipgold">{w.score} pts</div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <Scoreboard entries={payload.scoreboard || []} title="FINAL SCORES" />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Host controls (bottom-right)
// ---------------------------------------------------------------------------
function HostControls({ gameState, roomCode, actions, players, showKick, setShowKick }) {
  const canNext = ['ROUND_START', 'REVEAL_PROMPT', 'REVEAL_VOTES', 'SCOREBOARD', 'ANSWERING', 'VOTING'].includes(
    gameState
  );
  const canSkip = ['ANSWERING', 'VOTING', 'ROUND_START', 'REVEAL_PROMPT'].includes(gameState);
  const nextLabel =
    gameState === 'REVEAL_VOTES' ? 'Next ▶' : gameState === 'SCOREBOARD' ? 'Continue ▶' : 'Skip ▶';

  return (
    <div className="fixed bottom-4 right-4 flex flex-col items-end gap-2 z-30">
      {showKick && (
        <div className="rounded-xl bg-black/80 border border-white/10 p-3 mb-1 w-56 max-h-72 overflow-y-auto no-scrollbar">
          <div className="text-white/70 text-sm mb-2">Kick a player:</div>
          {players.length === 0 && <div className="text-white/40 text-sm">No players.</div>}
          {players.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                actions.hostKick(roomCode, p.id);
              }}
              className="w-full text-left text-white hover:bg-red-900/40 rounded px-2 py-1 flex items-center gap-2"
            >
              <Avatar shape={p.avatar} color={p.color} size={20} />
              <span className="truncate">{p.username}</span>
            </button>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        {canNext && (
          <button
            onClick={() => (gameState === 'REVEAL_VOTES' || gameState === 'SCOREBOARD' ? actions.hostNext(roomCode) : actions.hostSkip(roomCode))}
            className="rounded-lg bg-quipgold/90 text-quipbg1 font-bold px-4 py-2 text-sm shadow"
          >
            {nextLabel}
          </button>
        )}
        <button
          onClick={() => setShowKick((s) => !s)}
          className="rounded-lg bg-white/10 text-white/80 px-3 py-2 text-sm border border-white/10"
        >
          Kick
        </button>
        <button
          onClick={() => {
            if (window.confirm('End the game for everyone?')) actions.hostEnd(roomCode);
          }}
          className="rounded-lg bg-red-900/60 text-red-200 px-3 py-2 text-sm border border-red-500/30"
        >
          End
        </button>
      </div>
    </div>
  );
}
