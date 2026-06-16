import { useEffect, useRef, useCallback } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hue: number;
  a: number;
  speed: number;
  pulsePhase: number;
  connections: number;
}

export function ParticleField({
  density = 120,
  className = "",
}: {
  density?: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  const initParticles = useCallback(
    (w: number, h: number, dpr: number): Particle[] => {
      return Array.from({ length: density }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.2,
        vy: (Math.random() - 0.5) * 0.2,
        r: Math.random() * 2.2 + 0.4,
        hue: 240 + Math.random() * 100,
        a: Math.random() * 0.5 + 0.3,
        speed: Math.random() * 0.5 + 0.5,
        pulsePhase: Math.random() * Math.PI * 2,
        connections: 0,
      }));
    },
    [density],
  );

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let w = (canvas.width = canvas.offsetWidth * devicePixelRatio);
    let h = (canvas.height = canvas.offsetHeight * devicePixelRatio);
    const dpr = devicePixelRatio;

    const onResize = () => {
      w = canvas.width = canvas.offsetWidth * dpr;
      h = canvas.height = canvas.offsetHeight * dpr;
      particles = initParticles(w, h, dpr);
    };
    window.addEventListener("resize", onResize);

    let particles = initParticles(w, h, dpr);

    const mouse = { x: w / 2, y: h / 2, radius: 250 * dpr };
    const onMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - rect.left) * dpr;
      mouse.y = (e.clientY - rect.top) * dpr;
    };
    canvas.addEventListener("mousemove", onMove);

    // Neural network-like connections
    const drawConnections = () => {
      const maxDist = 180 * dpr;
      const maxConnections = 4;

      for (let i = 0; i < particles.length; i++) {
        particles[i].connections = 0;
      }

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          if (
            particles[i].connections >= maxConnections ||
            particles[j].connections >= maxConnections
          )
            continue;

          const a = particles[i];
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;

          if (d2 < maxDist * maxDist) {
            const dist = Math.sqrt(d2);
            const alpha = (1 - dist / maxDist) * 0.25;

            const gradient = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
            gradient.addColorStop(0, `hsla(${a.hue}, 90%, 70%, ${alpha})`);
            gradient.addColorStop(0.5, `hsla(270, 80%, 70%, ${alpha * 0.6})`);
            gradient.addColorStop(1, `hsla(${b.hue}, 90%, 70%, ${alpha})`);

            ctx.strokeStyle = gradient;
            ctx.lineWidth = 0.5 * dpr;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();

            a.connections++;
            b.connections++;
          }
        }
      }
    };

    // Draw particle with glow effect
    const drawParticle = (p: Particle, time: number) => {
      const pulse = Math.sin(time * 0.003 * p.speed + p.pulsePhase) * 0.3 + 0.7;
      const r = p.r * dpr * pulse;

      // Outer glow
      const outerGlow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 8);
      outerGlow.addColorStop(0, `hsla(${p.hue}, 90%, 75%, ${p.a * 0.15})`);
      outerGlow.addColorStop(0.4, `hsla(${p.hue}, 90%, 70%, ${p.a * 0.05})`);
      outerGlow.addColorStop(1, `hsla(${p.hue}, 90%, 60%, 0)`);
      ctx.fillStyle = outerGlow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 8, 0, Math.PI * 2);
      ctx.fill();

      // Core
      const coreGradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3);
      coreGradient.addColorStop(0, `hsla(${p.hue}, 90%, 85%, ${p.a})`);
      coreGradient.addColorStop(0.3, `hsla(${p.hue}, 90%, 70%, ${p.a * 0.8})`);
      coreGradient.addColorStop(1, `hsla(${p.hue}, 90%, 60%, 0)`);
      ctx.fillStyle = coreGradient;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 3, 0, Math.PI * 2);
      ctx.fill();

      // Bright center
      ctx.fillStyle = `hsla(${p.hue}, 80%, 95%, ${p.a * pulse})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 0.5, 0, Math.PI * 2);
      ctx.fill();
    };

    // Draw mouse influence indicator
    const drawMouseIndicator = (time: number) => {
      const pulse = Math.sin(time * 0.002) * 0.2 + 0.8;
      const gradient = ctx.createRadialGradient(
        mouse.x,
        mouse.y,
        0,
        mouse.x,
        mouse.y,
        mouse.radius,
      );
      gradient.addColorStop(0, `hsla(270, 90%, 70%, ${0.03 * pulse})`);
      gradient.addColorStop(0.5, `hsla(270, 90%, 60%, ${0.01 * pulse})`);
      gradient.addColorStop(1, `hsla(270, 90%, 50%, 0)`);
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(mouse.x, mouse.y, mouse.radius, 0, Math.PI * 2);
      ctx.fill();

      // Grid lines emanating from mouse
      ctx.strokeStyle = `hsla(270, 80%, 60%, ${0.03 * pulse})`;
      ctx.lineWidth = 0.5;
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2 + time * 0.0005;
        ctx.beginPath();
        ctx.moveTo(mouse.x, mouse.y);
        ctx.lineTo(
          mouse.x + Math.cos(angle) * mouse.radius * 1.5,
          mouse.y + Math.sin(angle) * mouse.radius * 1.5,
        );
        ctx.stroke();
      }
    };

    const loop = (time: number) => {
      ctx.clearRect(0, 0, w, h);

      // Subtle background gradient
      const bgGradient = ctx.createRadialGradient(
        w / 2,
        h / 2,
        0,
        w / 2,
        h / 2,
        Math.max(w, h) * 0.7,
      );
      bgGradient.addColorStop(0, "hsla(268, 30%, 8%, 1)");
      bgGradient.addColorStop(1, "hsla(265, 20%, 5%, 1)");
      ctx.fillStyle = bgGradient;
      ctx.fillRect(0, 0, w, h);

      // Draw mouse influence
      drawMouseIndicator(time);

      // Update and draw particles
      for (const p of particles) {
        p.x += p.vx * p.speed;
        p.y += p.vy * p.speed;

        // Wrap around edges
        if (p.x < 0) p.x = w;
        if (p.x > w) p.x = 0;
        if (p.y < 0) p.y = h;
        if (p.y > h) p.y = 0;

        // Mouse repulsion
        const dx = p.x - mouse.x;
        const dy = p.y - mouse.y;
        const d2 = dx * dx + dy * dy;
        const mouseRadiusSq = mouse.radius * mouse.radius;

        if (d2 < mouseRadiusSq) {
          const dist = Math.sqrt(d2) || 1;
          const force = (1 - dist / mouse.radius) * 0.8;
          p.x += (dx / dist) * force;
          p.y += (dy / dist) * force;
        }

        drawParticle(p, time);
      }

      // Draw neural connections
      drawConnections();

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      canvas.removeEventListener("mousemove", onMove);
    };
  }, [density, initParticles]);

  return <canvas ref={ref} className={`h-full w-full ${className}`} />;
}
