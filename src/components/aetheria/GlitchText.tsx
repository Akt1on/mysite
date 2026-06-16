import { motion, useMotionValue, useSpring, useTransform, type ReactNode } from "framer-motion";
import { useEffect } from "react";

interface GlitchTextProps {
  children: ReactNode;
  className?: string;
  enabled?: boolean;
}

/**
 * Glitch Text Effect - Cyberpunk-style text distortion
 */
export function GlitchText({ children, className = "", enabled = true }: GlitchTextProps) {
  const glitchX = useMotionValue(0);
  const glitchY = useMotionValue(0);
  const glitchSkew = useMotionValue(0);

  const smoothX = useSpring(glitchX, { stiffness: 300, damping: 20 });
  const smoothY = useSpring(glitchY, { stiffness: 300, damping: 20 });
  const smoothSkew = useSpring(glitchSkew, { stiffness: 400, damping: 25 });

  const cyanX = useTransform(smoothX, (v) => v * -3);
  const violetX = useTransform(smoothX, (v) => v * 3);
  const clipPath = useTransform([glitchY, glitchX], ([y, x]) => {
    if (!enabled) return "none";
    const offset = Math.abs(x) * 10 + Math.abs(y) * 5;
    return `inset(${offset}px 0 ${-offset}px 0)`;
  });

  useEffect(() => {
    if (!enabled) return;

    let timeout: ReturnType<typeof setTimeout>;
    let intervalId: ReturnType<typeof setInterval>;

    const triggerGlitch = () => {
      const intensity = Math.random();

      if (intensity > 0.7) {
        glitchX.set((Math.random() - 0.5) * 0.4);
        glitchY.set((Math.random() - 0.5) * 0.3);
        glitchSkew.set((Math.random() - 0.5) * 2);

        timeout = setTimeout(
          () => {
            glitchX.set((Math.random() - 0.5) * 0.2);
            glitchY.set(0);
            glitchSkew.set(0);
          },
          50 + Math.random() * 100,
        );
      } else {
        glitchX.set(0);
        glitchY.set(0);
        glitchSkew.set(0);
      }

      intervalId = setInterval(triggerGlitch, 2000 + Math.random() * 4000);
    };

    intervalId = setInterval(triggerGlitch, 3000 + Math.random() * 5000);

    return () => {
      clearTimeout(timeout);
      clearInterval(intervalId);
    };
  }, [enabled, glitchX, glitchY, glitchSkew]);

  return (
    <div className={`relative ${className}`}>
      <motion.div style={{ x: smoothX, y: smoothY, skewX: smoothSkew }}>{children}</motion.div>

      {enabled && (
        <>
          <motion.div
            className="absolute inset-0 text-cyan"
            style={{ x: cyanX, clipPath, opacity: 0.8 }}
            aria-hidden="true"
          >
            {children}
          </motion.div>
          <motion.div
            className="absolute inset-0 text-violet"
            style={{ x: violetX, clipPath, opacity: 0.8 }}
            aria-hidden="true"
          >
            {children}
          </motion.div>
        </>
      )}
    </div>
  );
}
