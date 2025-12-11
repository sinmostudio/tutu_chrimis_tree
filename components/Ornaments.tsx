import React, { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../store';

const COUNT = 300;
const RADIUS = 8;
const HEIGHT = 16;

const OrnamentMaterial = class extends THREE.MeshStandardMaterial {
  constructor(parameters?: THREE.MeshStandardMaterialParameters) {
    super(parameters);
  }

  onBeforeCompile(shader: THREE.Shader) {
    shader.uniforms.uTime = { value: 0 };
    shader.uniforms.uProgress = { value: 1 };

    shader.vertexShader = `
      uniform float uTime;
      uniform float uProgress;
      attribute vec3 aChaosPosition;
      attribute vec3 aTargetPosition;
      attribute float aRandom;
      
      // Cubic ease
      float easeOutCubic(float x) { return 1.0 - pow(1.0 - x, 3.0); }
      
      ${shader.vertexShader}
    `;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
        vec3 transformed = vec3( position );
        
        float localProgress = clamp((uProgress - aRandom * 0.1) / 0.9, 0.0, 1.0);
        localProgress = easeOutCubic(localProgress);

        vec3 targetPos = aTargetPosition;
        vec3 chaosPos = aChaosPosition;

        vec3 pos = mix(chaosPos, targetPos, localProgress);
        
        // Gentle float
        pos.y += sin(uTime + aRandom * 10.0) * 0.2;

        // Apply instance Matrix rotation/scale but override position
        // We assume instanceMatrix handles rotation/scale, position column is ignored
        
        // Manual construction of world position for the instance
        // This is a simplification. For true instancing we transform 'transformed' by rotation/scale
        // then add our calculated position 'pos'.
        
        // Extract scale/rot from instanceMatrix? Too complex for shader.
        // Assuming identity rotation for simplicity in this demo, just translation.
        
        transformed += pos; 
      `
    );

    // Patch the update function to accessible property
    (this as any).userData.shader = shader;
  }
};

export const Ornaments: React.FC = () => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const materialRef = useRef<THREE.MeshStandardMaterial>(null);
  const progress = useStore((state) => state.progress);

  const { targetPositions, chaosPositions, randoms, colors } = useMemo(() => {
    const tPos = new Float32Array(COUNT * 3);
    const cPos = new Float32Array(COUNT * 3);
    const rnd = new Float32Array(COUNT);
    const col = new Float32Array(COUNT * 3);
    const colorObj = new THREE.Color();

    for (let i = 0; i < COUNT; i++) {
      // Target: Cone Surface
      const rRatio = Math.random();
      const y = (rRatio * HEIGHT) - (HEIGHT / 2);
      const r = (1 - rRatio) * RADIUS * 0.9; // Slightly inside
      const theta = Math.random() * Math.PI * 2;

      tPos[i * 3] = r * Math.cos(theta);
      tPos[i * 3 + 1] = y + 2;
      tPos[i * 3 + 2] = r * Math.sin(theta);

      // Chaos
      const u = Math.random();
      const v = Math.random();
      const thetaS = 2 * Math.PI * u;
      const phiS = Math.acos(2 * v - 1);
      const rS = 20 * Math.cbrt(Math.random()) + 5;

      cPos[i * 3] = rS * Math.sin(phiS) * Math.cos(thetaS);
      cPos[i * 3 + 1] = rS * Math.sin(phiS) * Math.sin(thetaS);
      cPos[i * 3 + 2] = rS * Math.cos(phiS);

      rnd[i] = Math.random();

      // Lux Colors: Gold, Red, Silver
      const palette = [0xFFD700, 0x880000, 0xC0C0C0];
      colorObj.setHex(palette[Math.floor(Math.random() * palette.length)]);
      col[i * 3] = colorObj.r;
      col[i * 3 + 1] = colorObj.g;
      col[i * 3 + 2] = colorObj.b;
    }

    return { targetPositions: tPos, chaosPositions: cPos, randoms: rnd, colors: col };
  }, []);

  useEffect(() => {
    if (meshRef.current) {
        // We need to set dummy matrices to ensure render happens, 
        // though shader overrides position.
        const dummy = new THREE.Object3D();
        for(let i=0; i<COUNT; i++) {
            dummy.scale.setScalar(Math.random() * 0.3 + 0.1);
            dummy.updateMatrix();
            meshRef.current.setMatrixAt(i, dummy.matrix);
        }
        meshRef.current.instanceMatrix.needsUpdate = true;
    }
  }, []);

  useFrame(({ clock }) => {
    if (materialRef.current && (materialRef.current as any).userData.shader) {
      const shader = (materialRef.current as any).userData.shader;
      shader.uniforms.uTime.value = clock.getElapsedTime();
      shader.uniforms.uProgress.value = progress;
    }
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, COUNT]}>
      <sphereGeometry args={[1, 16, 16]}>
         <instancedBufferAttribute attach="attributes-aTargetPosition" args={[targetPositions, 3]} />
         <instancedBufferAttribute attach="attributes-aChaosPosition" args={[chaosPositions, 3]} />
         <instancedBufferAttribute attach="attributes-aRandom" args={[randoms, 1]} />
         <instancedBufferAttribute attach="attributes-color" args={[colors, 3]} />
      </sphereGeometry>
      {/* @ts-ignore */}
      <ornamentMaterial 
        ref={materialRef} 
        attach="material" 
        roughness={0.1} 
        metalness={1.0} 
        vertexColors
      />
    </instancedMesh>
  );
};

// Register for R3F
import { extend } from '@react-three/fiber';
extend({ OrnamentMaterial });

declare global {
    namespace JSX {
        interface IntrinsicElements {
            ornamentMaterial: any;
        }
    }
}
