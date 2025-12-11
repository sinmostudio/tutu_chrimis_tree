import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../store';
import { morphVertexUniforms, morphVertexChunk, particleFragmentShader } from '../utils/shaders';

const COUNT = 15000;
const RADIUS = 8;
const HEIGHT = 18;

export const Foliage: React.FC = () => {
  const pointsRef = useRef<THREE.Points>(null);
  const shaderRef = useRef<THREE.ShaderMaterial>(null);
  const progress = useStore((state) => state.progress);

  const { positions, chaosPositions, randoms, scales } = useMemo(() => {
    const pos = new Float32Array(COUNT * 3);
    const chaos = new Float32Array(COUNT * 3);
    const rnd = new Float32Array(COUNT);
    const scl = new Float32Array(COUNT);

    for (let i = 0; i < COUNT; i++) {
      // Target: Cone
      const rRatio = Math.random();
      const y = (rRatio * HEIGHT) - (HEIGHT / 2); // Bottom to top
      const r = (1 - rRatio) * RADIUS * Math.sqrt(Math.random()); // Tapered radius
      const theta = Math.random() * Math.PI * 2;

      pos[i * 3] = r * Math.cos(theta);
      pos[i * 3 + 1] = y + 2; // Lift up slightly
      pos[i * 3 + 2] = r * Math.sin(theta);

      // Chaos: Sphere
      const u = Math.random();
      const v = Math.random();
      const thetaS = 2 * Math.PI * u;
      const phiS = Math.acos(2 * v - 1);
      const rS = 25 * Math.cbrt(Math.random()); // Large sphere radius

      chaos[i * 3] = rS * Math.sin(phiS) * Math.cos(thetaS);
      chaos[i * 3 + 1] = rS * Math.sin(phiS) * Math.sin(thetaS);
      chaos[i * 3 + 2] = rS * Math.cos(phiS);

      rnd[i] = Math.random();
      scl[i] = Math.random();
    }
    return { positions: pos, chaosPositions: chaos, randoms: rnd, scales: scl };
  }, []);

  useFrame(({ clock }) => {
    if (shaderRef.current) {
      shaderRef.current.uniforms.uTime.value = clock.getElapsedTime();
      shaderRef.current.uniforms.uProgress.value = progress;
    }
  });

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uProgress: { value: 0 }
  }), []);

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position" // Should be aTargetPosition really, but standard pos is fine for fallback
          count={COUNT}
          array={positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aTargetPosition"
          count={COUNT}
          array={positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aChaosPosition"
          count={COUNT}
          array={chaosPositions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aRandom"
          count={COUNT}
          array={randoms}
          itemSize={1}
        />
        <bufferAttribute
          attach="attributes-aScale"
          count={COUNT}
          array={scales}
          itemSize={1}
        />
      </bufferGeometry>
      <shaderMaterial
        ref={shaderRef}
        vertexShader={morphVertexChunk}
        fragmentShader={particleFragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};
