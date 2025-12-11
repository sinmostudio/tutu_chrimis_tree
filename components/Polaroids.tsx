import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../store';

const COUNT = 20;

export const Polaroids: React.FC = () => {
    // Similar setup to Ornaments but planes
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const materialRef = useRef<THREE.MeshBasicMaterial>(null);
  const progress = useStore((state) => state.progress);

  const { targetPositions, chaosPositions, randoms } = useMemo(() => {
    const tPos = new Float32Array(COUNT * 3);
    const cPos = new Float32Array(COUNT * 3);
    const rnd = new Float32Array(COUNT);

    for (let i = 0; i < COUNT; i++) {
      // Spiral placement
      const angle = (i / COUNT) * Math.PI * 10;
      const y = (i / COUNT) * 15 - 7;
      const r = 9 - (i/COUNT)*4;

      tPos[i*3] = Math.cos(angle) * r;
      tPos[i*3+1] = y;
      tPos[i*3+2] = Math.sin(angle) * r;

      // Chaos
      cPos[i*3] = (Math.random() - 0.5) * 40;
      cPos[i*3+1] = (Math.random() - 0.5) * 40;
      cPos[i*3+2] = (Math.random() - 0.5) * 40;

      rnd[i] = Math.random();
    }
    return { targetPositions: tPos, chaosPositions: cPos, randoms: rnd };
  }, []);

  useEffect(() => {
    if (meshRef.current) {
        const dummy = new THREE.Object3D();
        for(let i=0; i<COUNT; i++) {
            dummy.scale.set(1.5, 1.8, 1);
            dummy.updateMatrix();
            meshRef.current.setMatrixAt(i, dummy.matrix);
        }
        meshRef.current.instanceMatrix.needsUpdate = true;
    }
  }, []);

  useFrame(({ clock }) => {
     // Animate positions manually for fewer items is sometimes easier, 
     // but sticking to shader approach for consistency if we wanted.
     // However, for Polaroids, let's do a manual Lerp in JS to show we can mix techniques
     // and because we might want them to face camera.
     
     if(meshRef.current) {
         const dummy = new THREE.Object3D();
         const time = clock.getElapsedTime();
         
         for(let i=0; i<COUNT; i++) {
             const tPos = new THREE.Vector3(targetPositions[i*3], targetPositions[i*3+1], targetPositions[i*3+2]);
             const cPos = new THREE.Vector3(chaosPositions[i*3], chaosPositions[i*3+1], chaosPositions[i*3+2]);
             
             // Custom interpolation
             const finalPos = new THREE.Vector3().lerpVectors(cPos, tPos, progress);
             
             // Float
             finalPos.y += Math.sin(time + randoms[i] * 10) * 0.2;

             dummy.position.copy(finalPos);
             dummy.scale.set(1.5, 1.8, 1);
             dummy.lookAt(0,0,25); // Look at camera
             dummy.updateMatrix();
             meshRef.current.setMatrixAt(i, dummy.matrix);
         }
         meshRef.current.instanceMatrix.needsUpdate = true;
     }
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, COUNT]}>
        <planeGeometry />
        <meshBasicMaterial side={THREE.DoubleSide} color="white">
             {/* Placeholder for actual photo textures logic */}
        </meshBasicMaterial>
    </instancedMesh>
  );
};