import React from 'react';
import BlobCharacter from './BlobCharacter.jsx';

// Audience members get a small translucent clay ghost.
export default function GhostCharacter({ size = 64, mood = 'idle', animate = true }) {
  return <BlobCharacter type="ghost" size={size} mood={mood} animate={animate} />;
}
