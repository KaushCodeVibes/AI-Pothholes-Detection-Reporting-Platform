import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface ShaderAnimationProps {
  className?: string;
  opacity?: number;
}

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const fragmentShader = `
  uniform float u_time;
  uniform vec2 u_resolution;
  varying vec2 vUv;

  // RoadDefect OS Signature Black & Purple Neon Palette
  const vec3 c_base = vec3(0.027, 0.027, 0.043);       // #07070b
  const vec3 c_dark_surf = vec3(0.051, 0.047, 0.086);   // #0d0c16
  const vec3 c_primary_purple = vec3(0.576, 0.2, 0.918); // #9333ea
  const vec3 c_neon_purple = vec3(0.658, 0.333, 0.968); // #a855f7
  const vec3 c_bright_violet = vec3(0.753, 0.518, 0.988); // #c084fc

  // Smooth pseudo-noise wave function
  float wave(vec2 p, float speed, float freq) {
    return sin(p.x * freq + u_time * speed) * cos(p.y * freq * 0.8 + u_time * speed * 0.7);
  }

  void main() {
    vec2 st = gl_FragCoord.xy / u_resolution.xy;
    vec2 p = (gl_FragCoord.xy - 0.5 * u_resolution.xy) / min(u_resolution.x, u_resolution.y);

    // Dynamic wave elevation simulation (AI scanning terrain / road surface contours)
    float w1 = wave(p * 2.5, 0.35, 3.2);
    float w2 = wave(p * 4.0 + vec2(w1 * 0.4, w1 * 0.2), 0.55, 4.8);
    float w3 = sin(p.y * 6.0 + p.x * 2.0 + u_time * 0.4 + w2 * 0.5);

    // Highway perspective scan line effect
    float scanline = sin(st.y * 180.0 + u_time * 2.0) * 0.015;

    // Road corridor perspective depth glow
    float depthGlow = smoothstep(1.2, 0.0, length(p * vec2(1.2, 0.8)));

    // Composite contour lines
    float contour = abs(sin(w2 * 4.5 + w3 * 3.0));
    contour = smoothstep(0.85, 0.98, contour);

    // Color gradient mixing
    vec3 baseColor = mix(c_base, c_dark_surf, st.y * 0.8 + 0.2);
    vec3 waveColor = mix(c_primary_purple, c_neon_purple, w1 * 0.5 + 0.5);
    vec3 glowColor = mix(c_neon_purple, c_bright_violet, w2 * 0.5 + 0.5);

    vec3 finalColor = baseColor;
    finalColor += waveColor * (w2 * 0.28 + 0.15) * depthGlow;
    finalColor += glowColor * contour * 0.65;
    finalColor += vec3(scanline);

    // Subtle edge vignette
    float vignette = smoothstep(1.4, 0.4, length(st - 0.5) * 1.5);
    finalColor *= vignette;

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

export const ShaderAnimation: React.FC<ShaderAnimationProps> = ({
  className = '',
  opacity = 0.5,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hasWebGL, setHasWebGL] = useState<boolean>(true);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    let geometry: THREE.PlaneGeometry;
    let material: THREE.ShaderMaterial;
    let animationFrameId: number;
    let handleResize: () => void;

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;

      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      container.appendChild(renderer.domElement);

      const uniforms = {
        u_time: { value: 0.0 },
        u_resolution: { value: new THREE.Vector2(width, height) },
      };

      geometry = new THREE.PlaneGeometry(2, 2);
      material = new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms,
        depthWrite: false,
        depthTest: false,
      });

      const mesh = new THREE.Mesh(geometry, material);
      scene.add(mesh);

      const clock = new THREE.Clock();

      const animate = () => {
        animationFrameId = requestAnimationFrame(animate);
        uniforms.u_time.value = clock.getElapsedTime() * 0.7;
        renderer.render(scene, camera);
      };

      animate();

      handleResize = () => {
        if (!container) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        renderer.setSize(w, h);
        uniforms.u_resolution.value.set(w, h);
      };

      window.addEventListener('resize', handleResize);
    } catch (err) {
      console.warn('[RoadDefect OS] WebGL shader unavailable, using CSS fallback:', err);
      setHasWebGL(false);
      return;
    }

    return () => {
      if (handleResize) window.removeEventListener('resize', handleResize);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      if (renderer) {
        if (renderer.domElement && container.contains(renderer.domElement)) {
          container.removeChild(renderer.domElement);
        }
        renderer.dispose();
      }
      if (geometry) geometry.dispose();
      if (material) material.dispose();
    };
  }, []);

  if (!hasWebGL) {
    return (
      <div 
        className={`absolute inset-0 bg-gradient-to-b from-[#0e0d1d] to-[#07070b] pointer-events-none ${className}`}
        style={{ opacity }}
      />
    );
  }

  return (
    <div
      ref={containerRef}
      className={`absolute inset-0 pointer-events-none overflow-hidden ${className}`}
      style={{ opacity }}
    />
  );
};
