import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';

function AIOrb() {
  const outerRef = useRef();
  const innerRef = useRef();

  useFrame((_, delta) => {
    if (outerRef.current) {
      outerRef.current.rotation.y += delta * 1.1;
      outerRef.current.rotation.x += delta * 0.4;
    }
    if (innerRef.current) {
      innerRef.current.rotation.y -= delta * 1.6;
    }
  });

  return (
    <Float speed={2.5} rotationIntensity={0.4} floatIntensity={0.5}>
      <group>
        <mesh ref={innerRef}>
          <icosahedronGeometry args={[0.72, 1]} />
          <meshStandardMaterial color="#d4af37" emissive="#f59e0b" emissiveIntensity={0.9} wireframe />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.45, 24, 24]} />
          <meshStandardMaterial color="#18181b" emissive="#d4af37" emissiveIntensity={1.1} roughness={0.2} metalness={0.9} />
        </mesh>
        <mesh ref={outerRef}>
          <torusGeometry args={[1.05, 0.045, 16, 48]} />
          <meshStandardMaterial color="#fde68a" emissive="#f59e0b" emissiveIntensity={2} />
        </mesh>
      </group>
    </Float>
  );
}

export default function ChatbotAvatar3D({ size = 56 }) {
  return (
    <div style={{ width: size, height: size }} className="pointer-events-none">
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 3.2], fov: 42 }}>
        <ambientLight intensity={0.7} />
        <pointLight position={[3, 3, 3]} intensity={2} color="#fde68a" />
        <AIOrb />
      </Canvas>
    </div>
  );
}
