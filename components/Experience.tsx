import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, OrbitControls, ContactShadows } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { Foliage } from './Foliage';
import { Ornaments } from './Ornaments';
import { Polaroids } from './Polaroids';
import { useStore } from '../store';

export const Experience: React.FC = () => {
  const { camera } = useThree();
  const hand = useStore(state => state.hand);
  
  const camRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    // Parallax based on hand position
    if (camRef.current) {
        const targetX = hand.position.x * 5; // Swing range
        const targetY = hand.position.y * 2;
        
        camRef.current.position.x = THREE.MathUtils.lerp(camRef.current.position.x, targetX, delta * 2);
        camRef.current.position.y = THREE.MathUtils.lerp(camRef.current.position.y, targetY, delta * 2);
    }
  });

  return (
    <>
      <color attach="background" args={['#010502']} />
      
      <group ref={camRef}>
         <primitive object={camera} />
      </group>
      
      {/* Lighting */}
      <Environment preset="lobby" />
      <ambientLight intensity={0.2} />
      <pointLight position={[10, 10, 10]} intensity={1} color="#ffaa00" />
      <pointLight position={[-10, 5, 10]} intensity={0.5} color="#00ffaa" />
      
      {/* Centerpiece */}
      <group position={[0, -5, 0]}>
        <Foliage />
        <Ornaments />
        <Polaroids />
        <ContactShadows opacity={0.5} scale={30} blur={2} far={10} resolution={256} color="#000000" />
      </group>

      {/* VFX */}
      <EffectComposer disableNormalPass>
        <Bloom 
            luminanceThreshold={0.8} 
            mipmapBlur 
            intensity={1.5} 
            radius={0.4}
        />
        <Vignette eskil={false} offset={0.1} darkness={0.6} />
      </EffectComposer>
    </>
  );
};
