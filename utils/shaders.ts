export const morphVertexUniforms = {
  uTime: { value: 0 },
  uProgress: { value: 1 }, // 0 = Chaos, 1 = Formed
};

// Common vertex logic to mix between aChaosPosition and aTargetPosition
// aChaosPosition: vec3
// aTargetPosition: vec3
export const morphVertexChunk = `
  uniform float uTime;
  uniform float uProgress;
  
  attribute vec3 aChaosPosition;
  attribute vec3 aTargetPosition;
  attribute float aRandom;
  attribute float aScale;
  
  varying vec2 vUv;
  varying float vProgress;
  varying vec3 vColor;
  
  // Cubic ease out for smoother transition
  float easeOutCubic(float x) {
    return 1.0 - pow(1.0 - x, 3.0);
  }

  void main() {
    vUv = uv;
    vProgress = uProgress;

    // Add some noise/delay based on randomness so not everything moves at once
    float localProgress = clamp((uProgress - aRandom * 0.2) / 0.8, 0.0, 1.0);
    localProgress = easeOutCubic(localProgress);

    vec3 pos = mix(aChaosPosition, aTargetPosition, localProgress);
    
    // add a slight hover breath effect
    pos.y += sin(uTime * 2.0 + aRandom * 10.0) * 0.1;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    
    // Scale particles based on distance and random factor
    gl_PointSize = (10.0 * aScale + 20.0) * (1.0 / -mvPosition.z);
    
    // Scale instance meshes
    #ifdef USE_INSTANCING
      mat4 instanceMatrixScale = instanceMatrix;
      // If we were scaling instances, we'd do it here, but usually we handle position in shader
      // For InstancedMesh, we need to override the position manually
      mvPosition = viewMatrix * modelMatrix * instanceMatrix * vec4(pos, 1.0);
      gl_Position = projectionMatrix * mvPosition;
    #else
      gl_Position = projectionMatrix * mvPosition;
    #endif
  }
`;

export const particleFragmentShader = `
  uniform float uTime;
  varying float vProgress;
  varying vec2 vUv;
  
  void main() {
    // Circular particle
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;
    
    // Gold and Emerald Green
    vec3 emerald = vec3(0.0, 0.4, 0.15);
    vec3 gold = vec3(1.0, 0.84, 0.0);
    
    // Sparkle effect
    float sparkle = abs(sin(uTime * 5.0 + gl_FragCoord.x));
    
    vec3 finalColor = mix(emerald, gold, vProgress * 0.5 + sparkle * 0.2);
    
    // Make center brighter
    float strength = 1.0 - (dist * 2.0);
    strength = pow(strength, 3.0);
    
    gl_FragColor = vec4(finalColor * strength * 2.0, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
