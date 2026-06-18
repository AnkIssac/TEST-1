import React, { Suspense, lazy } from 'react';
import BlobCharacter from './BlobCharacter.jsx';

// Lazy wrappers so Three.js / R3F / drei are code-split into a separate chunk
// and only downloaded when a 3D character is actually shown. Until it loads (or
// if WebGL is unavailable), the SVG clay character stands in.
const Character3D = lazy(() => import('./Character3D.jsx'));
const Scene = lazy(() => import('./Character3D.jsx').then((m) => ({ default: m.Character3DScene })));

export default function Character3DLazy({ type = 'blob', mood = 'idle', size = 200, crown = false }) {
  return (
    <Suspense fallback={<BlobCharacter type={type} mood={mood} size={size} />}>
      <Character3D type={type} mood={mood} size={size} crown={crown} />
    </Suspense>
  );
}

export function Character3DSceneLazy({ characters = [], height = 320 }) {
  const fallback = (
    <div className="flex flex-wrap justify-center items-end gap-6">
      {characters.map((c) => (
        <div key={c.id} className="flex flex-col items-center">
          <BlobCharacter type={c.type} mood={c.mood || 'idle'} size={96} />
          {c.name && (
            <div className="mt-1 px-3 py-1 rounded-full text-white text-sm" style={{ background: '#16235e' }}>
              {c.name}
            </div>
          )}
        </div>
      ))}
    </div>
  );
  return (
    <Suspense fallback={fallback}>
      <Scene characters={characters} height={height} />
    </Suspense>
  );
}
