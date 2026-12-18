import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, OrbitControls, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';

function AlloyWheel({ position }) {
  const wheelRef = useRef();
  useFrame((_, delta) => {
    if (wheelRef.current) wheelRef.current.rotation.x += delta * 0.45;
  });

  const spokes = [0, 1, 2, 3, 4];

  return (
    <group position={position} ref={wheelRef}>
      {/* Tire */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.37, 0.37, 0.25, 36]} />
        <meshStandardMaterial color="#111827" roughness={0.68} metalness={0.2} />
      </mesh>
      {/* Inner dark barrel */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.27, 0.27, 0.255, 28]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.7} />
      </mesh>
      {/* Outer silver alloy rim ring */}
      <mesh rotation={[0, Math.PI / 2, 0]} position={[0.13, 0, 0]}>
        <torusGeometry args={[0.255, 0.022, 12, 32]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.18} metalness={0.95} />
      </mesh>
      <mesh rotation={[0, Math.PI / 2, 0]} position={[-0.13, 0, 0]}>
        <torusGeometry args={[0.255, 0.022, 12, 32]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.18} metalness={0.95} />
      </mesh>
      {/* 5-Spoke Alloy */}
      {spokes.map((i) => (
        <mesh key={i} rotation={[(i * Math.PI) / 2.5, 0, 0]}>
          <boxGeometry args={[0.27, 0.045, 0.48]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.2} metalness={0.92} />
        </mesh>
      ))}
      {/* Center blue hub */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.075, 0.075, 0.28, 16]} />
        <meshStandardMaterial color="#1d63ff" roughness={0.2} metalness={0.85} />
      </mesh>
    </group>
  );
}

function SleekBlueCoupe() {
  const carRef = useRef();

  useFrame((state) => {
    if (carRef.current) {
      carRef.current.position.y = Math.sin(state.clock.elapsedTime * 1.1) * 0.015;
    }
  });

  const { bodyGeometry, cabinGeometry } = useMemo(() => {
    // Sleek side-profile sports coupe curve (X = length front-to-back, Y = height)
    const bodyShape = new THREE.Shape();
    bodyShape.moveTo(-2.15, 0.12);
    bodyShape.lineTo(-2.18, 0.42);
    bodyShape.quadraticCurveTo(-2.05, 0.6, -1.65, 0.64);
    // Hood curve
    bodyShape.quadraticCurveTo(-1.15, 0.69, -0.72, 0.72);
    // Beltline to rear deck
    bodyShape.lineTo(1.25, 0.78);
    bodyShape.quadraticCurveTo(1.85, 0.76, 2.08, 0.64);
    bodyShape.lineTo(2.14, 0.32);
    bodyShape.quadraticCurveTo(2.1, 0.12, 1.9, 0.12);
    bodyShape.lineTo(-2.15, 0.12);

    const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
      depth: 1.66,
      bevelEnabled: true,
      bevelSegments: 5,
      steps: 2,
      bevelSize: 0.09,
      bevelThickness: 0.11,
    });
    bodyGeo.center();

    // Fastback glass cabin profile
    const cabinShape = new THREE.Shape();
    cabinShape.moveTo(-0.78, 0.0);
    cabinShape.quadraticCurveTo(-0.35, 0.38, 0.08, 0.44);
    cabinShape.quadraticCurveTo(0.65, 0.44, 1.32, 0.04);
    cabinShape.lineTo(-0.78, 0.0);

    const cabinGeo = new THREE.ExtrudeGeometry(cabinShape, {
      depth: 1.32,
      bevelEnabled: true,
      bevelSegments: 4,
      steps: 1,
      bevelSize: 0.06,
      bevelThickness: 0.08,
    });
    cabinGeo.center();

    return { bodyGeometry: bodyGeo, cabinGeometry: cabinGeo };
  }, []);

  const paintMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#0e4bd1',
        metalness: 0.78,
        roughness: 0.14,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
      }),
    []
  );

  const glassMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#071329',
        metalness: 0.2,
        roughness: 0.04,
        transmission: 0.4,
        transparent: true,
        opacity: 0.9,
      }),
    []
  );

  return (
    <group ref={carRef} position={[0, 0.38, 0]} rotation={[0, Math.PI / 2 + 0.52, 0]}>
      {/* Main curved extruded body */}
      <mesh geometry={bodyGeometry} material={paintMat} position={[0, 0.18, 0]} castShadow receiveShadow />

      {/* Curved fastback glass cabin */}
      <mesh geometry={cabinGeometry} material={glassMat} position={[0.15, 0.58, 0]} castShadow />

      {/* Painted roof cap */}
      <mesh material={paintMat} position={[0.18, 0.78, 0]}>
        <boxGeometry args={[1.05, 0.045, 1.24]} />
      </mesh>

      {/* Twin front sport grille */}
      <mesh position={[-2.23, 0.16, 0.22]}>
        <boxGeometry args={[0.05, 0.17, 0.36]} />
        <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.25} />
      </mesh>
      <mesh position={[-2.23, 0.16, -0.22]}>
        <boxGeometry args={[0.05, 0.17, 0.36]} />
        <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.25} />
      </mesh>
      {/* Grille chrome surround */}
      <mesh position={[-2.22, 0.16, 0]}>
        <boxGeometry args={[0.04, 0.21, 0.88]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
      </mesh>

      {/* Front LED Angel-Eye Headlights */}
      <mesh position={[-2.21, 0.2, 0.62]}>
        <boxGeometry args={[0.06, 0.08, 0.3]} />
        <meshStandardMaterial color="#ffffff" emissive="#e0f2fe" emissiveIntensity={4} />
      </mesh>
      <mesh position={[-2.21, 0.2, -0.62]}>
        <boxGeometry args={[0.06, 0.08, 0.3]} />
        <meshStandardMaterial color="#ffffff" emissive="#e0f2fe" emissiveIntensity={4} />
      </mesh>

      {/* Lower front aero splitter */}
      <mesh position={[-2.18, -0.05, 0]}>
        <boxGeometry args={[0.14, 0.05, 1.65]} />
        <meshStandardMaterial color="#090d16" roughness={0.4} metalness={0.4} />
      </mesh>

      {/* Rear LED Taillights */}
      <mesh position={[2.2, 0.28, 0.58]}>
        <boxGeometry args={[0.05, 0.07, 0.42]} />
        <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={2.8} />
      </mesh>
      <mesh position={[2.2, 0.28, -0.58]}>
        <boxGeometry args={[0.05, 0.07, 0.42]} />
        <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={2.8} />
      </mesh>

      {/* 4 Multi-spoke Alloy Wheels (note X is front-rear, Z is left-right) */}
      <group rotation={[0, Math.PI / 2, 0]}>
        <AlloyWheel position={[-0.88, -0.04, -1.36]} />
        <AlloyWheel position={[0.88, -0.04, -1.36]} />
        <AlloyWheel position={[-0.88, -0.04, 1.36]} />
        <AlloyWheel position={[0.88, -0.04, 1.36]} />
      </group>
    </group>
  );
}

class CanvasErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

export default function HeroCarCanvas({ className = 'h-[320px] sm:h-[360px] w-full' }) {
  return (
    <CanvasErrorBoundary>
      <div className={className}>
        <Canvas shadows dpr={[1, 2]} camera={{ position: [0.3, 1.1, 5.2], fov: 36 }} gl={{ alpha: true }}>
          <ambientLight intensity={0.75} />
          <spotLight position={[5, 8, 6]} angle={0.45} penumbra={0.6} intensity={3} color="#fff7ed" castShadow />
          <pointLight position={[-5, 3, 4]} intensity={2} color="#60a5fa" />
          <pointLight position={[2, 2, -4]} intensity={1.4} color="#fbbf24" />
          <Environment preset="sunset" />

          <SleekBlueCoupe />

          <ContactShadows position={[0, -0.04, 0]} opacity={0.72} scale={11} blur={2.4} far={4} />

          <OrbitControls
            enablePan={false}
            enableZoom={false}
            autoRotate
            autoRotateSpeed={0.45}
            minPolarAngle={Math.PI / 3}
            maxPolarAngle={Math.PI / 2.12}
          />
        </Canvas>
      </div>
    </CanvasErrorBoundary>
  );
}
