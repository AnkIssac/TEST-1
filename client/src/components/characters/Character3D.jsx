import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Float, ContactShadows, RoundedBox, MeshDistortMaterial } from '@react-three/drei';
import BlobCharacter from './BlobCharacter.jsx';
import { characterColors } from '../../gameTheme.js';

// ---------------------------------------------------------------------------
// Real 3D clay character (Three.js / React Three Fiber). Procedurally built
// from primitives with a living-clay distort material, big popping googly eyes,
// soft studio lighting and a contact shadow. Self-contained: drops in like an
// <img>. Falls back to the SVG BlobCharacter if WebGL is unavailable.
// ---------------------------------------------------------------------------

const SHAPE = {
  blob: { geo: 'sphere', scale: [1.05, 1.0, 1.0] },
  nugget: { geo: 'sphere', scale: [1.18, 0.86, 1.0] },
  pebble: { geo: 'sphere', scale: [1.08, 0.95, 0.95] },
  splat: { geo: 'sphere', scale: [1.22, 0.82, 1.0] },
  crescent: { geo: 'sphere', scale: [0.95, 1.08, 0.95] },
  wedge: { geo: 'cone', scale: [1.0, 1.0, 1.0] },
  brick: { geo: 'box', scale: [1.0, 1.0, 0.92] },
  droplet: { geo: 'droplet', scale: [0.95, 1.12, 0.95] },
  ghost: { geo: 'sphere', scale: [1.0, 1.12, 1.0] },
};

function ClayMat({ color }) {
  return <MeshDistortMaterial color={color} roughness={0.85} metalness={0.04} distort={0.16} speed={1.3} />;
}

function Body({ geo, color }) {
  if (geo === 'box') {
    return (
      <RoundedBox args={[1.55, 1.55, 1.55]} radius={0.42} smoothness={6} castShadow receiveShadow>
        <ClayMat color={color} />
      </RoundedBox>
    );
  }
  if (geo === 'cone') {
    return (
      <mesh castShadow receiveShadow rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1.15, 1.9, 4]} />
        <ClayMat color={color} />
      </mesh>
    );
  }
  if (geo === 'droplet') {
    return (
      <group>
        <mesh castShadow receiveShadow position={[0, -0.15, 0]}>
          <sphereGeometry args={[1, 64, 64]} />
          <ClayMat color={color} />
        </mesh>
        <mesh castShadow position={[0, 0.95, 0]}>
          <coneGeometry args={[0.55, 1.1, 32]} />
          <ClayMat color={color} />
        </mesh>
      </group>
    );
  }
  return (
    <mesh castShadow receiveShadow>
      <sphereGeometry args={[1, 64, 64]} />
      <ClayMat color={color} />
    </mesh>
  );
}

function Eye({ x, y, look }) {
  return (
    <group position={[x, y, 0.78]}>
      <mesh>
        <sphereGeometry args={[0.34, 32, 32]} />
        <meshStandardMaterial color="#ffffff" roughness={0.25} metalness={0} />
      </mesh>
      <mesh position={[0, look, 0.27]}>
        <sphereGeometry args={[0.17, 24, 24]} />
        <meshStandardMaterial color="#15151c" roughness={0.3} />
      </mesh>
      <mesh position={[-0.07, look + 0.07, 0.42]}>
        <sphereGeometry args={[0.05, 16, 16]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.4} />
      </mesh>
    </group>
  );
}

function Mouth({ mood }) {
  if (mood === 'excited') {
    return (
      <group position={[0, -0.32, 0.86]}>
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
  // idle/sad: a curved bar; flip for a frown when sad
  return (
    <mesh position={[0, mood === 'sad' ? -0.1 : -0.28, 0.92]} rotation={[0, 0, mood === 'sad' ? 0 : Math.PI]}>
      <torusGeometry args={[0.3, 0.055, 12, 28, Math.PI]} />
      <meshStandardMaterial color="#15151c" roughness={0.4} />
    </mesh>
  );
}

function Crown() {
  return (
    <group position={[0, 1.45, 0.1]}>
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

function Scene({ type, color, mood, crown }) {
  const cfg = SHAPE[type] || SHAPE.blob;
  const look = mood === 'sad' ? -0.08 : mood === 'excited' ? 0.06 : 0;
  const floaty = mood === 'excited'
    ? { speed: 4, rotationIntensity: 0.6, floatIntensity: 1.4 }
    : mood === 'sad'
    ? { speed: 1, rotationIntensity: 0.05, floatIntensity: 0.2 }
    : { speed: 2, rotationIntensity: 0.25, floatIntensity: 0.7 };

  return (
    <>
      <ambientLight intensity={0.75} />
      <directionalLight position={[3, 5, 4]} intensity={1.3} castShadow shadow-mapSize={[1024, 1024]} />
      <directionalLight position={[-4, 1, 2]} intensity={0.5} color="#cfe8ff" />
      <Float speed={floaty.speed} rotationIntensity={floaty.rotationIntensity} floatIntensity={floaty.floatIntensity}>
        <group scale={cfg.scale}>
          <Body geo={cfg.geo} color={color} />
        </group>
        <Eye x={-0.36} y={0.18} look={look} />
        <Eye x={0.36} y={0.18} look={look} />
        <Mouth mood={mood} />
        {crown && <Crown />}
      </Float>
      <ContactShadows position={[0, -1.45, 0]} opacity={0.45} blur={2.6} scale={6} far={3} />
    </>
  );
}

// Class error boundary so a WebGL failure cleanly falls back to the SVG art.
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
  const color = characterColors[type] || characterColors.blob;
  const fallback = <BlobCharacter type={type} mood={mood} size={size} />;
  return (
    <WebGLBoundary fallback={fallback}>
      <div style={{ width: size, height: size }}>
        <Canvas camera={{ position: [0, 0.2, 4.3], fov: 35 }} dpr={[1, 2]} gl={{ antialias: true, alpha: true }} shadows>
          <Suspense fallback={null}>
            <Scene type={type} color={color} mood={mood} crown={crown} />
          </Suspense>
        </Canvas>
      </div>
    </WebGLBoundary>
  );
}
