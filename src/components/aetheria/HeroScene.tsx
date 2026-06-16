import { useEffect, useRef } from "react";
import * as THREE from "three";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

/**
 * Advanced 3D Hero Scene using Three.js WebGL
 * Features: Interactive 3D orb, particle system, aurora effects, mouse-reactive
 */
export function HeroScene() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);

  // Smooth spring animations for mouse tracking
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [15, -15]), { stiffness: 60, damping: 12 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-18, 18]), { stiffness: 60, damping: 12 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, el.clientWidth / el.clientHeight, 0.1, 1000);
    camera.position.z = 5;

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setSize(el.clientWidth, el.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // === 3D Orb with custom shader ===
    const orbGeometry = new THREE.IcosahedronGeometry(1.8, 64);
    const orbMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMouseX: { value: 0 },
        uMouseY: { value: 0 },
        uColor1: { value: new THREE.Color(0x4f46e5) },
        uColor2: { value: new THREE.Color(0xa855f7) },
        uColor3: { value: new THREE.Color(0x22d3ee) },
      },
      vertexShader: `
        uniform float uTime;
        uniform float uMouseX;
        uniform float uMouseY;
        varying vec3 vNormal;
        varying vec3 vPosition;
        varying float vDisplacement;

        vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
        vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
        
        float snoise(vec3 v) {
          const vec2 C = vec2(1.0/6.0, 1.0/3.0);
          const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
          vec3 i = floor(v + dot(v, C.yyy));
          vec3 x0 = v - i + dot(i, C.xxx);
          vec3 g = step(x0.yzx, x0.xyz);
          vec3 l = 1.0 - g;
          vec3 i1 = min(g.xyz, l.zxy);
          vec3 i2 = max(g.xyz, l.zxy);
          vec3 x1 = x0 - i1 + C.xxx;
          vec3 x2 = x0 - i2 + C.yyy;
          vec3 x3 = x0 - D.yyy;
          i = mod289(i);
          vec4 p = permute(permute(permute(
            i.z + vec4(0.0, i1.z, i2.z, 1.0))
            + i.y + vec4(0.0, i1.y, i2.y, 1.0))
            + i.x + vec4(0.0, i1.x, i2.x, 1.0));
          float n_ = 0.142857142857;
          vec3 ns = n_ * D.wyz - D.xzx;
          vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
          vec4 x_ = floor(j * ns.z);
          vec4 y_ = floor(j - 7.0 * x_);
          vec4 x = x_ * ns.x + ns.yyyy;
          vec4 y = y_ * ns.x + ns.yyyy;
          vec4 h = 1.0 - abs(x) - abs(y);
          vec4 b0 = vec4(x.xy, y.xy);
          vec4 b1 = vec4(x.zw, y.zw);
          vec4 s0 = floor(b0) * 2.0 + 1.0;
          vec4 s1 = floor(b1) * 2.0 + 1.0;
          vec4 sh = -step(h, vec4(0.0));
          vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
          vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
          vec3 p0 = vec3(a0.xy, h.x);
          vec3 p1 = vec3(a0.zw, h.y);
          vec3 p2 = vec3(a1.xy, h.z);
          vec3 p3 = vec3(a1.zw, h.w);
          vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
          p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
          vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
          m = m * m;
          return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
        }

        void main() {
          vNormal = normal;
          vPosition = position;
          float noise = snoise(position * 1.5 + uTime * 0.3);
          float displacement = noise * 0.15;
          float mouseInfluence = (uMouseX * position.y + uMouseY * position.x) * 0.1;
          displacement += mouseInfluence;
          vDisplacement = displacement;
          vec3 newPosition = position + normal * displacement;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(newPosition, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor1;
        uniform vec3 uColor2;
        uniform vec3 uColor3;
        varying vec3 vNormal;
        varying vec3 vPosition;
        varying float vDisplacement;

        void main() {
          vec3 viewDirection = normalize(cameraPosition - vPosition);
          float fresnel = pow(1.0 - dot(viewDirection, vNormal), 3.0);
          float mixFactor = sin(uTime * 0.5 + vPosition.y * 2.0) * 0.5 + 0.5;
          vec3 color = mix(uColor1, uColor2, mixFactor);
          color = mix(color, uColor3, fresnel * 0.6);
          float glow = fresnel * 0.8 + 0.2;
          color += vec3(0.1, 0.05, 0.15) * (vDisplacement + 0.5);
          gl_FragColor = vec4(color, glow * 0.9);
        }
      `,
      transparent: true,
      side: THREE.FrontSide,
    });
    const orb = new THREE.Mesh(orbGeometry, orbMaterial);
    scene.add(orb);

    // === Wireframe overlay ===
    const wireGeometry = new THREE.IcosahedronGeometry(2.0, 8);
    const wireMaterial = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      wireframe: true,
      transparent: true,
      opacity: 0.15,
    });
    const wireframe = new THREE.Mesh(wireGeometry, wireMaterial);
    scene.add(wireframe);

    // === Particle System ===
    const particleCount = 800;
    const particleGeometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const radius = 2.5 + Math.random() * 3;

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);

      const colorChoice = Math.random();
      if (colorChoice < 0.33) {
        colors[i * 3] = 0.31;
        colors[i * 3 + 1] = 0.27;
        colors[i * 3 + 2] = 0.96;
      } else if (colorChoice < 0.66) {
        colors[i * 3] = 0.66;
        colors[i * 3 + 1] = 0.83;
        colors[i * 3 + 2] = 0.93;
      } else {
        colors[i * 3] = 0.85;
        colors[i * 3 + 1] = 0.35;
        colors[i * 3 + 2] = 0.97;
      }

      sizes[i] = Math.random() * 3 + 1;
    }

    particleGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    particleGeometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    particleGeometry.setAttribute("size", new THREE.BufferAttribute(sizes, 1));

    const particleMaterial = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        attribute float size;
        attribute vec3 color;
        varying vec3 vColor;
        uniform float uTime;
        
        void main() {
          vColor = color;
          vec3 pos = position;
          float angle = uTime * 0.1 + length(position) * 0.5;
          pos.x += sin(angle) * 0.1;
          pos.y += cos(angle * 0.7) * 0.1;
          
          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_PointSize = size * (200.0 / -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        
        void main() {
          float dist = length(gl_PointCoord - vec2(0.5));
          if (dist > 0.5) discard;
          float alpha = 1.0 - smoothstep(0.2, 0.5, dist);
          gl_FragColor = vec4(vColor, alpha * 0.8);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const particles = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(particles);

    // === Floating rings ===
    const rings = [];
    for (let i = 0; i < 3; i++) {
      const ringGeometry = new THREE.TorusGeometry(2.8 + i * 0.5, 0.008, 16, 100);
      const ringMaterial = new THREE.MeshBasicMaterial({
        color: i === 0 ? 0x22d3ee : i === 1 ? 0xa855f7 : 0x4f46e5,
        transparent: true,
        opacity: 0.4 - i * 0.1,
      });
      const ring = new THREE.Mesh(ringGeometry, ringMaterial);
      ring.rotation.x = Math.PI / 2 + i * 0.3;
      ring.rotation.y = i * 0.5;
      rings.push(ring);
      scene.add(ring);
    }

    // === Energy beams ===
    const beamGeometry = new THREE.CylinderGeometry(0.02, 0.02, 6, 8);
    const beams = [];
    for (let i = 0; i < 6; i++) {
      const beam = new THREE.Mesh(
        beamGeometry,
        new THREE.MeshBasicMaterial({
          color: 0x22d3ee,
          transparent: true,
          opacity: 0.3,
        }),
      );
      beam.rotation.z = (i / 6) * Math.PI;
      beam.rotation.x = Math.PI / 4;
      beams.push(beam);
      scene.add(beam);
    }

    // Mouse tracking
    let targetX = 0,
      targetY = 0;
    const onMove = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      mx.set((e.clientX - r.left) / r.width - 0.5);
      my.set((e.clientY - r.top) / r.height - 0.5);
      targetX = (e.clientX - r.left) / r.width - 0.5;
      targetY = (e.clientY - r.top) / r.height - 0.5;
    };
    const onLeave = () => {
      mx.set(0);
      my.set(0);
      targetX = 0;
      targetY = 0;
    };
    el.addEventListener("mousemove", onMove);
    el.addEventListener("mouseleave", onLeave);

    // Animation loop
    let frameId: number;
    const clock = new THREE.Clock();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      orbMaterial.uniforms.uTime.value = elapsed;
      orbMaterial.uniforms.uMouseX.value = targetX;
      orbMaterial.uniforms.uMouseY.value = targetY;
      particleMaterial.uniforms.uTime.value = elapsed;

      orb.rotation.x = elapsed * 0.1 + targetY * 0.5;
      orb.rotation.y = elapsed * 0.15 + targetX * 0.5;
      wireframe.rotation.x = orb.rotation.x * 0.8;
      wireframe.rotation.y = orb.rotation.y * 0.8;

      particles.rotation.y = elapsed * 0.05;
      particles.rotation.x = Math.sin(elapsed * 0.1) * 0.1;

      rings.forEach((ring, i) => {
        ring.rotation.z = elapsed * (0.1 + i * 0.05) + (i * Math.PI) / 3;
        ring.rotation.x = Math.PI / 2 + Math.sin(elapsed * 0.3 + i) * 0.2;
      });

      beams.forEach((beam, i) => {
        beam.rotation.z = elapsed * 0.2 + (i / 6) * Math.PI;
        beam.material.opacity = 0.2 + Math.sin(elapsed * 2 + i) * 0.15;
      });

      renderer.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (!el) return;
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(frameId);
      el.removeEventListener("mousemove", onMove);
      el.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      orbGeometry.dispose();
      orbMaterial.dispose();
      wireGeometry.dispose();
      wireMaterial.dispose();
      particleGeometry.dispose();
      particleMaterial.dispose();
      rings.forEach((r) => {
        r.geometry.dispose();
        r.material.dispose();
      });
    };
  }, [mx, my]);

  return (
    <div ref={containerRef} className="relative h-[520px] w-full select-none lg:h-[640px]">
      <canvas ref={canvasRef} className="h-full w-full" />

      <motion.div
        className="glass-strong absolute left-[8%] top-[12%] hidden w-56 rounded-xl p-2 md:block"
        style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}
        animate={{ y: [0, -14, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      >
        <div className="flex items-center gap-1.5 px-2 pb-2">
          <span className="h-2 w-2 rounded-full bg-rose-400/80" />
          <span className="h-2 w-2 rounded-full bg-amber-400/80" />
          <span className="h-2 w-2 rounded-full bg-emerald-400/80" />
          <div className="ml-2 h-3 flex-1 rounded-sm bg-white/10" />
        </div>
        <div className="space-y-2 rounded-md bg-black/30 p-3">
          <div className="h-2 w-2/3 rounded bg-gradient-to-r from-violet to-cyan" />
          <div className="h-2 w-1/2 rounded bg-white/15" />
          <div className="mt-3 grid grid-cols-3 gap-1.5">
            <div className="aspect-square rounded bg-white/10" />
            <div className="aspect-square rounded bg-violet/40" />
            <div className="aspect-square rounded bg-cyan/30" />
          </div>
        </div>
      </motion.div>

      <motion.div
        className="glass-strong absolute bottom-[8%] right-[6%] hidden w-32 rounded-2xl p-1.5 md:block"
        style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}
        animate={{ y: [0, 10, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
      >
        <div className="space-y-1.5 rounded-xl bg-black/40 p-2.5">
          <div className="mx-auto mb-2 h-1.5 w-6 rounded-full bg-white/30" />
          <div className="h-16 rounded-md bg-gradient-to-br from-violet/60 via-indigo/50 to-cyan/40" />
          <div className="h-1.5 w-3/4 rounded bg-white/20" />
          <div className="h-1.5 w-1/2 rounded bg-white/10" />
        </div>
      </motion.div>

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-20 left-1/3 h-[300%] w-40 rotate-[18deg] bg-gradient-to-b from-violet/20 via-violet/5 to-transparent blur-3xl" />
        <div className="absolute -top-20 right-1/4 h-[300%] w-32 -rotate-[12deg] bg-gradient-to-b from-cyan/25 via-cyan/5 to-transparent blur-3xl" />
      </div>
    </div>
  );
}
