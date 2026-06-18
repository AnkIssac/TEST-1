import React, { Suspense, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, ContactShadows, RoundedBox, MeshDistortMaterial, Html } from '@react-three/drei';
import BlobCharacter from './BlobCharacter.jsx';
import { characterColors } from '../../gameTheme.js';

// ---------------------------------------------------------------------------
// Real 3D clay characters (Three.js / R3F). Each of the 8 types has a distinct
// silhouette, a living-clay distort material, popping 3D googly eyes that
// blink, a mood-driven mouth and optional crown. Soft studio lighting + contact
// shadow. Single-character <Character3D> and a shared-canvas <Character3DScene>
// (for the host lobby) both fall back to the SVG art if WebGL is unavailable.
// ---------------------------------------------------------------------------

// face = eye/mouth anchor overrides per type.
const SHAPE = {
  blob: { geo: 'sphere', scale: [1.05, 1.0, 1.0], distort: 0.18, face: {} },
  nugget: { geo: 'sphere', scale: [1.22, 0.8, 1.0], distort: 0.2, face: { ey: 0.1 } },
  pebble: { geo: 'sphere', scale: [1.12, 0.92, 0.98], distort: 0.42, face: {} },
  splat: { geo: 'sphere', scale: [1.32, 0.72, 1.0], distort: 0.5, face: { ey: 0.05 } },
  crescent: { geo: 'crescent', scale: [1, 1, 1], distort: 0.12, face: { ex: 0.27, ey: 0.32, ez: 0.5, er: 0.26, mz: 0.5, my: 0.02 } },
  wedge: { geo: 'wedge', scale: [1, 1, 1], distort: 0.12, face: { ez: 0.62, ey: 0.14 } },
  brick: { geo: 'box', scale: [1, 1, 0.92], distort: 0.1, face: { ez: 0.82 } },
  droplet: { geo: 'droplet', scale: [0.98, 1.1, 0.98], distort: 0.16, face: { ey: 0.22 } },
  ghost: { geo: 'ghost', scale: [1, 1.12, 1], distort: 0.2, face: {} },
};

function ClayMat({ color, distort = 0.16, opacity = 1 }) {
  return (
    <MeshDistortMaterial color={color} roughness={0.85} metalness={0.05} distort={distort} speed={1.3} transparent={opacity < 1} opacity={opacity} />
  );
}

function Body({ type, color }) {
  const cfg = SHAPE[type] || SHAPE.blob;
  const d = cfg.distort;
  switch (cfg.geo) {
    case 'box':
      return (
        <RoundedBox args={[1.55, 1.55, 1.55]} radius={0.42} smoothness={6} castShadow receiveShadow>
          <ClayMat color={color} distort={d} />
        </RoundedBox>
      );
    case 'wedge':
      return (
        <mesh castShadow receiveShadow rotation={[0, Math.PI / 4, 0]}>
          <cylinderGeometry args={[0.55, 1.2, 1.85, 4]} />
          <ClayMat color={color} distort={d} />
        </mesh>
      );
    case 'crescent':
      return (
        <mesh castShadow receiveShadow rotation={[0, 0, Math.PI * 0.18]}>
          <torusGeometry args={[0.82, 0.42, 24, 48, Math.PI * 1.35]} />
          <ClayMat color={color} distort={d} />
        </mesh>
      );
    case 'droplet':
      return (
        <group>
          <mesh castShadow receiveShadow position={[0, -0.15, 0]}>
            <sphereGeometry args={[1, 64, 64]} />
            <ClayMat color={color} distort={d} />
          </mesh>
          <mesh castShadow position={[0, 0.95, 0]}>
            <coneGeometry args={[0.55, 1.1, 32]} />
            <ClayMat color={color} distort={d} />
          </mesh>
        </group>
      );
    case 'ghost':
      return (
        <mesh castShadow receiveShadow>
          <sphereGeometry args={[1, 64, 64]} />
          <ClayMat color={color} distort={d} opacity={0.9} />
        </mesh>
      );
    default:
      return (
        <mesh castShadow receiveShadow>
          <sphereGeometry args={[1, 64, 64]} />
          <ClayMat color={color} distort={d} />
        </mesh>
      );
  }
}

function Eye({ x, z, r, look }) {
  return (
    <group position={[x, 0, z]}>
      <mesh>
        <sphereGeometry args={[r, 32, 32]} />
        <meshStandardMaterial color="#ffffff" roughness={0.25} />
      </mesh>
      <mesh position={[0, look, r * 0.7]}>
        <sphereGeometry args={[r * 0.5, 24, 24]} />
        <meshStandardMaterial color="#15151c" />
      </mesh>
      <mesh position={[-r * 0.2, look + r * 0.2, r * 1.15]}>
        <sphereGeometry args={[r * 0.14, 12, 12]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.4} />
      </mesh>
    </group>
  );
}

function Eyes({ face, mood }) {
  const ref = useRef();
  const phase = useMemo(() => Math.random() * 3.4, []);
  const look = mood === 'sad' ? -0.08 : mood === 'excited' ? 0.06 : 0;
  useFrame((s) => {
    if (!ref.current) return;
    const t = (s.clock.elapsedTime + phase) % 3.6;
    let sy = 1;
    if (t < 0.13) {
      const k = t / 0.13;
      sy = 0.12 + 0.88 * Math.abs(2 * k - 1); // quick close-and-open
    }
    ref.current.scale.y = sy;
  });
  return (
    <group ref={ref} position={[0, face.ey, 0]}>
      <Eye x={-face.ex} z={face.ez} r={face.er} look={look} />
      <Eye x={face.ex} z={face.ez} r={face.er} look={look} />
    </group>
  );
}

function Mouth({ mood, face }) {
  const my = face.my;
  const mz = face.mz;
  if (mood === 'excited') {
    return (
      <group position={[0, my, mz]}>
        <mesh scale={[0.55, 0.42, 0.3]}>
          <sphereGeometry args={[0.6, 24, 24]} />
          <meshStandardMaterial color="#6e1326" roughness={0.6} />
        </mesh>
        <mesh position={[0, -0.12, 0.12]} scale={[0.32, 0.2, 0.2]}>
          <sphereGeometry args={[0.6, 16, 16]} />
          <meshStandardMaterial color="#e8627a" roughness={0.5} />
        </mesh>
      </group>
    );
  }
  return (
    <mesh position={[0, my + (mood === 'sad' ? 0.16 : 0), mz]} rotation={[0, 0, mood === 'sad' ? 0 : Math.PI]}>
      <torusGeometry args={[0.3, 0.055, 12, 28, Math.PI]} />
      <meshStandardMaterial color="#15151c" roughness={0.4} />
    </mesh>
  );
}

function Crown() {
  return (
    <group position={[0, 1.5, 0.1]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.5, 0.12, 16, 32]} />
        <meshStandardMaterial color="#ffd23f" roughness={0.4} metalness={0.4} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (Math.PI * 2 * i) / 5;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.5, 0.25, Math.sin(a) * 0.5]}>
            <coneGeometry args={[0.12, 0.35, 12]} />
            <meshStandardMaterial color="#ffd23f" roughness={0.4} metalness={0.4} />
          </mesh>
        );
      })}
    </group>
  );
}

// One clay character (no canvas/lights) — reusable in single + multi scenes.
export function ClayMesh({ type = 'blob', mood = 'idle', crown = false }) {
  const cfg = SHAPE[type] || SHAPE.blob;
  const face = { ex: 0.36, ey: 0.18, ez: 0.8, er: 0.34, mz: 0.85, my: -0.3, ...(cfg.face || {}) };
  const color = characterColors[type] || characterColors.blob;
  const f =
    mood === 'excited'
      ? { speed: 4, rotationIntensity: 0.6, floatIntensity: 1.4 }
      : mood === 'sad'
      ? { speed: 1, rotationIntensity: 0.05, floatIntensity: 0.2 }
      : { speed: 2, rotationIntensity: 0.25, floatIntensity: 0.7 };
  return (
    <Float speed={f.speed} rotationIntensity={f.rotationIntensity} floatIntensity={f.floatIntensity}>
      <group scale={cfg.scale}>
        <Body type={type} color={color} />
      </group>
      <Eyes face={face} mood={mood} />
      <Mouth mood={mood} face={face} />
      {crown && <Crown />}
    </Float>
  );
}

function Lights() {
  return (
    <>
      <ambientLight intensity={0.75} />
      <directionalLight position={[3, 5, 4]} intensity={1.3} castShadow shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[-4, 1, 2]} intensity={0.5} color="#cfe8ff" />
    </>
  );
}

// Class error boundary so a WebGL failure cleanly falls back to SVG art.
class WebGLBoundary extends React.Component {
  constructor(p) {
    super(p);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}

export default function Character3D({ type = 'blob', mood = 'idle', size = 200, crown = false }) {
  const fallback = <BlobCharacter type={type} mood={mood} size={size} />;
  return (
    <WebGLBoundary fallback={fallback}>
      <div style={{ width: size, height: size }}>
        <Canvas camera={{ position: [0, 0.2, 4.3], fov: 35 }} dpr={[1, 2]} gl={{ antialias: true, alpha: true }} shadows>
          <Suspense fallback={null}>
            <Lights />
            <ClayMesh type={type} mood={mood} crown={crown} />
            <ContactShadows position={[0, -1.45, 0]} opacity={0.45} blur={2.6} scale={6} far={3} />
          </Suspense>
        </Canvas>
      </div>
    </WebGLBoundary>
  );
}

// Many characters in ONE canvas (host lobby). HTML name plates float beneath.
export function Character3DScene({ characters = [], height = 320 }) {
  const list = characters.length ? characters : [{ id: 'x', type: 'blob' }];
  const n = list.length;
  const spacing = 2.6;
  const camZ = 6 + Math.max(0, n - 3) * 0.9;
  const fallback = (
    <div className="flex flex-wrap justify-center items-end gap-6">
      {list.map((c) => (
        <div key={c.id} className="flex flex-col items-center">
          <BlobCharacter type={c.type} mood={c.mood || 'idle'} size={96} />
          {c.name && <div className="mt-1 px-3 py-1 rounded-full text-white text-sm" style={{ background: '#16235e' }}>{c.name}</div>}
        </div>
      ))}
    </div>
  );
  return (
    <WebGLBoundary fallback={fallback}>
      <div style={{ width: '100%', height }}>
        <Canvas camera={{ position: [0, 0.3, camZ], fov: 38 }} dpr={[1, 2]} gl={{ antialias: true, alpha: true }} shadows>
          <Suspense fallback={null}>
            <Lights />
            {list.map((ch, i) => {
              const x = (i - (n - 1) / 2) * spacing;
              return (
                <group key={ch.id || i} position={[x, 0, 0]}>
                  <ClayMesh type={ch.type} mood={ch.mood || 'idle'} crown={ch.crown} />
                  {ch.name && (
                    <Html position={[0, -1.8, 0]} center distanceFactor={9}>
                      <div
                        style={{
                          background: 'linear-gradient(180deg,#2a3d8f,#16235e)',
                          color: '#fff',
                          padding: '4px 14px',
                          borderRadius: 999,
                          fontFamily: "'Chewy', system-ui, sans-serif",
                          fontSize: 22,
                          whiteSpace: 'nowrap',
                          boxShadow: '0 4px 0 rgba(0,0,0,0.3)',
                        }}
                      >
                        {ch.name}
                      </div>
                    </Html>
                  )}
                </group>
              );
            })}
            <ContactShadows position={[0, -1.55, 0]} opacity={0.4} blur={2.6} scale={6 + n * 2} far={4} />
          </Suspense>
        </Canvas>
      </div>
    </WebGLBoundary>
  );
}
