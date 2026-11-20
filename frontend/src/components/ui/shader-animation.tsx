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

  // RoadDefect OS Signature Palette
  // Deep Navy: #081522, Teal: #0F9D8A, Bright Cyan: #22D3EE, Teal Glow: #5EEAD4
  const vec3 c_navy = vec3(0.031, 0.082, 0.133);
  const vec3 c_dark_surf = vec3(0.059, 0.114, 0.176);
  const vec3 c_primary_teal = vec3(0.059, 0.616, 0.541);
  const vec3 c_cyan = vec3(0.133, 0.827, 0.933);
  const vec3 c_bright_teal = vec3(0.369, 0.918, 0.831);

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
    float scanline = sin(st.y * 180.0 + u_time * 2.0) * 0.02;

    // Road corridor perspective depth glow
    float depthGlow = smoothstep(1.2, 0.0, length(p * vec2(1.2, 0.8)));

    // Composite contour lines
    float contour = abs(sin(w2 * 4.5 + w3 * 3.0));
    contour = smoothstep(0.85, 0.98, contour);

    // Color gradient mixing
    vec3 baseColor = mix(c_navy, c_dark_surf, st.y * 0.8 + 0.2);
    vec3 waveColor = mix(c_primary_teal, c_cyan, w1 * 0.5 + 0.5);
    vec3 glowColor = mix(c_cyan, c_bright_teal, w2 * 0.5 + 0.5);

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
  opacity = 0.85,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hasWebGL, setHasWebGL] = useState<boolean>(true);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Check prefers-reduced-motion
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // WebGL capability check
    let renderer: THREE.WebGLRenderer | null = null;
    let scene: THREE.Scene | null = null;
    let camera: THREE.OrthographicCamera | null = null;
    let material: THREE.ShaderMaterial | null = null;
    let geometry: THREE.PlaneGeometry | null = null;
    let animationFrameId: number | null = null;
    let isVisible = true;

    try {
      scene = new THREE.Scene();
      camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;

      renderer = new THREE.WebGLRenderer({
        antialias: false,
        powerPreference: 'high-performance',
        alpha: true,
      });

      // Clamp pixel ratio to prevent GPU overload on 4K / retina screens
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      renderer.setSize(width, height);
      renderer.setClearColor(0x081522, 1);

      container.appendChild(renderer.domElement);

      material = new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          u_time: { value: 0.0 },
          u_resolution: { value: new THREE.Vector2(width, height) },
        },
        depthWrite: false,
        depthTest: false,
      });

      geometry = new THREE.PlaneGeometry(2, 2);
      const mesh = new THREE.Mesh(geometry, material);
      scene.add(mesh);

      // Render loop
      let lastTime = performance.now();
      let elapsedTime = 0;

      const render = (now: number) => {
        if (!isVisible || !renderer || !material) return;

        const delta = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;

        if (!prefersReducedMotion) {
          elapsedTime += delta;
          material.uniforms.u_time.value = elapsedTime;
        }

        renderer.render(scene!, camera!);

        if (!prefersReducedMotion) {
          animationFrameId = requestAnimationFrame(render);
        }
      };

      // Initial render
      renderer.render(scene, camera);
      if (!prefersReducedMotion) {
        animationFrameId = requestAnimationFrame(render);
      }

      // Handle Resize
      const handleResize = () => {
        if (!container || !renderer || !material) return;
        const newWidth = container.clientWidth;
        const newHeight = container.clientHeight;
        renderer.setSize(newWidth, newHeight);
        material.uniforms.u_resolution.value.set(newWidth, newHeight);
        renderer.render(scene!, camera!);
      };

      window.addEventListener('resize', handleResize);

      // Visibility optimization using IntersectionObserver
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            isVisible = entry.isIntersecting;
            if (isVisible && !prefersReducedMotion && !animationFrameId) {
              lastTime = performance.now();
              animationFrameId = requestAnimationFrame(render);
            } else if (!isVisible && animationFrameId) {
              cancelAnimationFrame(animationFrameId);
              animationFrameId = null;
            }
          });
        },
        { threshold: 0.05 }
      );

      observer.observe(container);

      // Cleanup function
      return () => {
        observer.disconnect();
        window.removeEventListener('resize', handleResize);

        if (animationFrameId !== null) {
          cancelAnimationFrame(animationFrameId);
        }

        if (renderer) {
          renderer.dispose();
          renderer.forceContextLoss();
          if (renderer.domElement && renderer.domElement.parentNode) {
            renderer.domElement.parentNode.removeChild(renderer.domElement);
          }
        }

        if (geometry) geometry.dispose();
        if (material) material.dispose();
        if (scene) scene.clear();
      };
    } catch (err) {
      console.warn('WebGL initialization failed, falling back to CSS gradient:', err);
      setHasWebGL(false);
      return;
    }
  }, []);

  return (
    <div
      ref={containerRef}
      className={`absolute inset-0 overflow-hidden pointer-events-none ${className}`}
      style={{ opacity }}
      aria-hidden="true"
    >
      {!hasWebGL && (
        <div className="absolute inset-0 bg-radial-[at_50%_40%] from-teal-900/30 via-[#081522] to-[#040B11]" />
      )}
    </div>
  );
};

export default ShaderAnimation;
