import React from 'react';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { useGame } from '../../context/GameContext.jsx';
import { Character3DSceneLazy } from '../characters/Character3DLazy.jsx';
import ClayButton from '../ui/ClayButton.jsx';
import ClayTitle from '../ui/ClayTitle.jsx';
import { fonts } from '../../gameTheme.js';

export default function LobbyScreen() {
  const { players, hostRoomCode, payload, actions } = useGame();
  const roomCode = hostRoomCode || payload.roomCode || '----';
  const active = players.filter((p) => !p.isAudience);
  const audience = players.filter((p) => p.isAudience);
  const canStart = active.length >= (payload.minPlayers || 3);
  // Players can scan this to land on the join page with the code pre-filled.
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const joinUrl = `${origin}/?room=${roomCode}`;

  return (
    <div className="flex flex-col items-center text-center px-6 pt-4 pb-32">
      {/* Title: orange left, purple right, arched + extruded clay */}
      <ClayTitle text="QUIPLASH" />

      <p className="text-white text-2xl mt-4" style={{ fontFamily: fonts.body, fontWeight: 800 }}>
        Join at <span style={{ color: '#ffd23f' }}>ankgames.tv</span> with code:
      </p>
      <div className="mt-3 mb-8 flex items-center justify-center gap-6 flex-wrap">
        <div
          className="px-8 py-3 rounded-2xl text-white tracking-[0.35em]"
          style={{
            fontFamily: fonts.display,
            fontSize: 'clamp(2.5rem, 7vw, 5rem)',
            background: '#1a1a2e',
            border: '3px solid rgba(255,255,255,0.4)',
            boxShadow: '0 0 35px rgba(255,210,63,0.6)',
          }}
        >
          {roomCode}
        </div>
        {roomCode && roomCode !== '----' && (
          <div className="flex flex-col items-center">
            <div className="rounded-2xl bg-white p-2" style={{ boxShadow: '0 6px 0 rgba(0,0,0,0.3)' }}>
              <QRCodeSVG value={joinUrl} size={120} level="M" includeMargin={false} />
            </div>
            <span className="text-white/70 text-sm mt-1" style={{ fontFamily: fonts.display }}>
              Scan to join
            </span>
          </div>
        )}
      </div>

      {/* Joined players shown as real 3D clay characters in one shared canvas */}
      <div className="w-full max-w-5xl min-h-[200px] flex items-center justify-center">
        {active.length === 0 ? (
          <p className="text-white/70 text-2xl self-center" style={{ fontFamily: fonts.display }}>
            Waiting for players…
          </p>
        ) : (
          <Character3DSceneLazy
            height={260}
            characters={active.map((p) => ({ id: p.id, type: p.avatar, name: p.username, mood: 'idle' }))}
          />
        )}
      </div>

      {audience.length > 0 && (
        <div className="mt-4 flex items-center gap-3 text-white/70" style={{ fontFamily: fonts.body }}>
          <span>👥 Audience:</span>
          {audience.map((a) => (
            <span key={a.id} className="px-2 py-1 rounded-lg bg-black/30">
              {a.username}
            </span>
          ))}
        </div>
      )}

      <p className="text-white/80 text-xl mt-8 mb-4" style={{ fontFamily: fonts.display }}>
        {active.length} joined — need at least 3 (up to 8)
      </p>

      <Settings settings={payload.settings} roomCode={roomCode} onChange={actions.hostSettings} />

      {canStart && (
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }} className="mt-6">
          <ClayButton size="lg" variant="primary" onClick={() => actions.startGame(roomCode)}>
            START GAME
          </ClayButton>
        </motion.div>
      )}
    </div>
  );
}

const ART_STYLES = ['claymation diorama', 'watercolor painting', 'pixel art', '3D pixar render', 'comic book', 'crayon drawing', 'neon vaporwave'];

function Settings({ settings, roomCode, onChange }) {
  const s = settings || { totalRounds: 3, answerTime: 60, voteTime: 30, artStyle: 'claymation diorama' };
  const set = (patch) => onChange(roomCode, patch);
  const Stepper = ({ label, value, lo, hi, step, field, suffix }) => (
    <div className="flex items-center justify-between gap-3 py-1">
      <span className="text-white/80" style={{ fontFamily: fonts.body, fontWeight: 800 }}>{label}</span>
      <div className="flex items-center gap-2">
        <button onClick={() => set({ [field]: Math.max(lo, value - step) })} className="w-8 h-8 rounded-full bg-white/15 text-white text-xl leading-none">−</button>
        <span className="text-white w-16 text-center" style={{ fontFamily: fonts.display, fontSize: '1.2rem' }}>{value}{suffix}</span>
        <button onClick={() => set({ [field]: Math.min(hi, value + step) })} className="w-8 h-8 rounded-full bg-white/15 text-white text-xl leading-none">+</button>
      </div>
    </div>
  );
  return (
    <div className="w-full max-w-md mx-auto rounded-2xl px-5 py-4 text-left" style={{ background: 'rgba(0,0,0,0.3)', border: '2px solid rgba(255,255,255,0.12)' }}>
      <div className="text-center text-quipgold mb-2" style={{ fontFamily: fonts.heading, fontSize: '1.3rem' }}>GAME SETTINGS</div>
      <Stepper label="Rounds" value={s.totalRounds} lo={2} hi={5} step={1} field="totalRounds" suffix="" />
      <Stepper label="Answer time" value={s.answerTime} lo={20} hi={120} step={5} field="answerTime" suffix="s" />
      <Stepper label="Vote time" value={s.voteTime} lo={10} hi={60} step={5} field="voteTime" suffix="s" />
      <div className="flex items-center justify-between gap-3 py-1 mt-1">
        <span className="text-white/80" style={{ fontFamily: fonts.body, fontWeight: 800 }}>Image style</span>
        <select
          value={s.artStyle}
          onChange={(e) => set({ artStyle: e.target.value })}
          className="rounded-lg bg-white/15 text-white px-2 py-1 outline-none"
          style={{ fontFamily: fonts.body }}
        >
          {ART_STYLES.map((a) => (
            <option key={a} value={a} className="text-black">{a}</option>
          ))}
        </select>
      </div>
      <p className="text-white/40 text-xs mt-2" style={{ fontFamily: fonts.body }}>The last round is always Thriplash.</p>
    </div>
  );
}
