import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sphere, MeshDistortMaterial } from '@react-three/drei';

function AnimatedSphere({ theme }: { theme: 'light' | 'dark' }) {
  const meshRef = useRef<any>();
  
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = state.clock.getElapsedTime() * 0.1;
      meshRef.current.rotation.y = state.clock.getElapsedTime() * 0.15;
    }
  });

  const color = theme === 'light' ? '#EAEAEA' : '#444444';
  const distort = 0.4;
  const speed = 1.5;

  return (
    <Sphere ref={meshRef} args={[1, 64, 64]} scale={8}>
      <MeshDistortMaterial
        color={color}
        attach="material"
        distort={distort}
        speed={speed}
        roughness={0.2}
        metalness={0.8}
      />
    </Sphere>
  );
}

export default function WebGlBackground({ theme }: { theme: 'light' | 'dark' }) {
  return (
    <div className="fixed inset-0 z-[-1] pointer-events-none opacity-50">
      <Canvas camera={{ position: [0, 0, 5] }}>
        <ambientLight intensity={theme === 'light' ? 0.8 : 0.6} />
        <directionalLight position={[10, 10, 5]} intensity={theme === 'light' ? 1.5 : 1.2} />
        <directionalLight position={[-10, -10, -5]} intensity={theme === 'light' ? 0.5 : 0.5} />
        <AnimatedSphere theme={theme} />
      </Canvas>
    </div>
  );
}
