import React, { Suspense, lazy } from 'react';
import BlobCharacter from './BlobCharacter.jsx';

// Lazy wrapper so Three.js / R3F / drei are code-split into a separate chunk and
// only downloaded when a 3D character is actually shown. Until it loads (or if
// WebGL is unavailable), the SVG clay character stands in.
const Character3D = lazy(() => import('./Character3D.jsx'));

export default function Character3DLazy({ type = 'blob', mood = 'idle', size = 200, crown = false }) {
  return (
    <Suspense fallback={<BlobCharacter type={type} mood={mood} size={size} />}>
      <Character3D type={type} mood={mood} size={size} crown={crown} />
    </Suspense>
  );
}
