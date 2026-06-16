import { useEffect, useRef } from "react";
import * as THREE from "three";
import { motion, useScroll, useTransform, useSpring } from "framer-motion";

/**
 * WebGL Aurora Background - Animated nebula-like effect
 */
export function AuroraBackground() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 50, damping: 20 });
  const opacity = useTransform(smoothProgress, [0, 0.3], [1, 0.3]);
  const scale = useTransform(smoothProgress, [0, 0.5], [1, 1.1]);
  const y = useTransform(smoothProgress, [0, 1], [0, -100]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Full-screen quad with aurora shader
    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uScroll: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec2 uResolution;
        uniform vec2 uMouse;
        uniform float uScroll;
        varying vec2 vUv;

        // Noise functions
        vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }

        float snoise(vec2 v) {
          const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
          vec2 i = floor(v + dot(v, C.yy));
          vec2 x0 = v - i + dot(i, C.xx);
          vec2 i1;
          i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
          vec4 x12 = x0.xyxy + C.xxzz;
          x12.xy -= i1;
          i = mod289(i);
          vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
          vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
          m = m*m; m = m*m;
          vec3 x = 2.0 * fract(p * C.www) - 1.0;
          vec3 h = abs(x) - 0.5;
          vec3 ox = floor(x + 0.5);
          vec3 a0 = x - ox;
          m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);
          vec3 g;
          g.x = a0.x * x0.x + h.x * x0.y;
          g.yz = a0.yz * x12.xz + h.yz * x12.yw;
          return 130.0 * dot(m, g);
        }

        float fbm(vec2 p) {
          float f = 0.0;
          float w = 0.5;
          for (int i = 0; i < 5; i++) {
            f += w * snoise(p);
            p *= 2.0;
            w *= 0.5;
          }
          return f;
        }

        void main() {
          vec2 uv = vUv;
          vec2 aspect = vec2(uResolution.x / uResolution.y, 1.0);
          vec2 p = uv * aspect;
          
          float t = uTime * 0.15;
          
          // Aurora layers
          float aurora1 = fbm(p * 2.0 + vec2(t * 0.5, t * 0.2));
          float aurora2 = fbm(p * 3.0 + vec2(-t * 0.3, t * 0.15));
          float aurora3 = fbm(p * 1.5 + vec2(t * 0.2, -t * 0.1));
          
          // Mouse influence
          vec2 mouseOffset = (uMouse - 0.5) * 0.3;
          aurora1 += fbm(p * 2.0 + mouseOffset + vec2(t * 0.5)) * 0.3;
          
          // Vertical gradient (aurora appears in upper half)
          float verticalMask = smoothstep(0.2, 0.8, 1.0 - uv.y);
          verticalMask *= smoothstep(1.0, 0.7, 1.0 - uv.y);
          
          // Colors
          vec3 color1 = vec3(0.18, 0.06, 0.35); // Deep violet
          vec3 color2 = vec3(0.3, 0.1, 0.5);    // Purple
          vec3 color3 = vec3(0.13, 0.5, 0.55);  // Cyan
          vec3 color4 = vec3(0.4, 0.15, 0.6);   // Magenta
          
          // Mix colors based on noise
          vec3 aurora = mix(color1, color2, aurora1 * 0.5 + 0.5);
          aurora = mix(aurora, color3, aurora2 * 0.4);
          aurora = mix(aurora, color4, aurora3 * 0.3);
          
          // Intensity
          float intensity = (aurora1 + aurora2 * 0.5 + aurora3 * 0.3) * 0.5 + 0.5;
          intensity *= verticalMask;
          
          // Scroll effect
          intensity *= 1.0 - uScroll * 0.5;
          
          // Add glow spots
          float glow1 = smoothstep(0.4, 0.0, length(p - vec2(0.3 + sin(t) * 0.1, 0.5 + cos(t * 0.7) * 0.1)));
          float glow2 = smoothstep(0.35, 0.0, length(p - vec2(0.7 + cos(t * 0.8) * 0.1, 0.4 + sin(t * 0.5) * 0.1)));
          aurora += vec3(0.2, 0.1, 0.3) * glow1 * 0.5;
          aurora += vec3(0.1, 0.3, 0.35) * glow2 * 0.5;
          
          // Final color
          vec3 finalColor = aurora * intensity;
          
          // Add subtle grain
          float grain = (fract(sin(dot(uv, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.03;
          finalColor += grain;
          
          gl_FragColor = vec4(finalColor, intensity * 0.6);
        }
      `,
      transparent: true,
    });

    const quad = new THREE.Mesh(geometry, material);
    scene.add(quad);

    // Mouse tracking
    let mouseX = 0.5,
      mouseY = 0.5;
    const onMove = (e: MouseEvent) => {
      mouseX = e.clientX / window.innerWidth;
      mouseY = 1 - e.clientY / window.innerHeight;
    };
    window.addEventListener("mousemove", onMove);

    // Scroll tracking
    let scrollVal = 0;
    scrollYProgress.on("change", (v) => {
      scrollVal = v;
    });

    // Animation loop
    let frameId: number;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      material.uniforms.uTime.value = performance.now() * 0.001;
      material.uniforms.uMouse.value.set(mouseX, mouseY);
      material.uniforms.uScroll.value = scrollVal;
      renderer.render(scene, camera);
    };
    animate();

    // Resize handler
    const onResize = () => {
      renderer.setSize(window.innerWidth, window.innerHeight);
      material.uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      geometry.dispose();
      material.dispose();
    };
  }, [scrollYProgress]);

  return (
    <motion.div
      ref={containerRef}
      className="pointer-events-none fixed inset-0 -z-20"
      style={{ opacity, scale, y }}
    >
      <canvas ref={canvasRef} className="h-full w-full" />
    </motion.div>
  );
}
