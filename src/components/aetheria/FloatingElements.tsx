import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useScroll, useTransform, useMotionValue, useSpring } from "framer-motion";

interface FloatingShape {
  type: "torus" | "octahedron" | "icosahedron";
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number;
  color: number;
  speed: number;
  floatAmplitude: number;
}

/**
 * Floating 3D Shapes - Parallax decorative elements
 */
export function FloatingElements() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const { scrollYProgress } = useScroll();
  const scrollY = useSpring(scrollYProgress, { stiffness: 100, damping: 30 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, el.clientWidth / el.clientHeight, 0.1, 1000);
    camera.position.z = 15;

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setSize(el.clientWidth, el.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Create floating shapes
    const shapes: (THREE.Mesh & { originalY: number; speed: number; floatAmp: number })[] = [];
    const shapeConfigs: FloatingShape[] = [
      {
        type: "torus",
        position: [-8, 5, -5],
        rotation: [0.5, 0.3, 0],
        scale: 0.8,
        color: 0xa855f7,
        speed: 0.3,
        floatAmplitude: 0.5,
      },
      {
        type: "octahedron",
        position: [9, -3, -8],
        rotation: [0.2, 0.8, 0.4],
        scale: 0.6,
        color: 0x22d3ee,
        speed: 0.4,
        floatAmplitude: 0.7,
      },
      {
        type: "icosahedron",
        position: [-6, -8, -6],
        rotation: [0.7, 0.1, 0.5],
        scale: 0.5,
        color: 0x4f46e5,
        speed: 0.35,
        floatAmplitude: 0.6,
      },
      {
        type: "torus",
        position: [7, 8, -4],
        rotation: [0.3, 0.6, 0.2],
        scale: 0.7,
        color: 0xec4899,
        speed: 0.25,
        floatAmplitude: 0.4,
      },
      {
        type: "octahedron",
        position: [-10, 0, -10],
        rotation: [0.4, 0.2, 0.6],
        scale: 0.4,
        color: 0x10b981,
        speed: 0.45,
        floatAmplitude: 0.8,
      },
    ];

    shapeConfigs.forEach((config) => {
      let geometry: THREE.BufferGeometry;
      switch (config.type) {
        case "torus":
          geometry = new THREE.TorusGeometry(config.scale, config.scale * 0.3, 16, 50);
          break;
        case "octahedron":
          geometry = new THREE.OctahedronGeometry(config.scale);
          break;
        case "icosahedron":
          geometry = new THREE.IcosahedronGeometry(config.scale, 0);
          break;
        default:
          geometry = new THREE.SphereGeometry(config.scale);
      }

      const material = new THREE.MeshBasicMaterial({
        color: config.color,
        wireframe: true,
        transparent: true,
        opacity: 0.15,
      });

      const mesh = new THREE.Mesh(geometry, material) as THREE.Mesh & {
        originalY: number;
        speed: number;
        floatAmp: number;
      };
      mesh.position.set(...config.position);
      mesh.rotation.set(...config.rotation);
      mesh.originalY = config.position[1];
      mesh.speed = config.speed;
      mesh.floatAmp = config.floatAmplitude;

      shapes.push(mesh);
      scene.add(mesh);
    });

    // Add floating particles around shapes
    const particleCount = 200;
    const particleGeometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 30;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 30;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 20 - 5;
    }

    particleGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    const particleMaterial = new THREE.PointsMaterial({
      color: 0xa855f7,
      size: 0.05,
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
    });

    const particles = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(particles);

    // Scroll tracking
    let scrollProgress = 0;
    scrollY.on("change", (v) => {
      scrollProgress = v;
    });

    // Animation loop
    let frameId: number;
    const clock = new THREE.Clock();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      // Animate shapes
      shapes.forEach((shape, i) => {
        shape.rotation.x += 0.002 * shape.speed;
        shape.rotation.y += 0.003 * shape.speed;
        shape.position.y = shape.originalY + Math.sin(elapsed * shape.speed + i) * shape.floatAmp;
        shape.position.x += Math.sin(elapsed * 0.1 + i * 0.5) * 0.002;

        // Scroll-based parallax
        shape.position.z = -5 + scrollProgress * 10;
      });

      // Animate particles
      particles.rotation.y = elapsed * 0.02;
      particles.rotation.x = Math.sin(elapsed * 0.05) * 0.1;
      particles.position.y = -scrollProgress * 5;

      renderer.render(scene, camera);
    };
    animate();

    // Resize handler
    const onResize = () => {
      if (!el) return;
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(el.clientWidth, el.clientHeight);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      shapes.forEach((s) => {
        s.geometry.dispose();
        s.material.dispose();
      });
      particleGeometry.dispose();
      particleMaterial.dispose();
    };
  }, [scrollY]);

  return (
    <div ref={containerRef} className="pointer-events-none fixed inset-0 -z-10" aria-hidden="true">
      <canvas ref={canvasRef} className="h-full w-full" />
    </div>
  );
}
