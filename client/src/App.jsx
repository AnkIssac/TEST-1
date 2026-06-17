import React from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import { useGame } from './context/GameContext.jsx';
import JoinScreen from './components/player/JoinScreen.jsx';
import PlayerScreen from './components/PlayerScreen.jsx';
import HostScreen from './components/HostScreen.jsx';
import SwirlyBackground from './components/ui/SwirlyBackground.jsx';
import { variants } from './gameTheme.js';

function JoinRoute() {
  const navigate = useNavigate();
  return (
    <SwirlyBackground variant={variants.green}>
      <JoinScreen onJoined={() => navigate('/play')} />
    </SwirlyBackground>
  );
}

// A tiny connection banner so users know if the socket dropped.
function ConnBanner() {
  const { connected } = useGame();
  if (connected) return null;
  return (
    <div className="fixed top-0 inset-x-0 z-50 bg-red-700 text-white text-center text-sm py-1">
      Reconnecting…
    </div>
  );
}

export default function App() {
  return (
    <div className="min-h-full">
      <ConnBanner />
      <Routes>
        <Route path="/" element={<JoinRoute />} />
        <Route path="/play" element={<PlayerScreen />} />
        <Route path="/host" element={<HostScreen />} />
        <Route path="*" element={<JoinRoute />} />
      </Routes>
    </div>
  );
}
