import { motion, useMotionValue, useSpring, useTransform, type ReactNode } from "framer-motion";
import { useRef, type CSSProperties } from "react";

interface MagneticButtonProps {
  children: ReactNode;
  className?: string;
  strength?: number;
  onClick?: () => void;
}

/**
 * Magnetic Button - Interactive element that follows cursor
 */
export function MagneticButton({
  children,
  className = "",
  strength = 0.4,
  onClick,
}: MagneticButtonProps) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const mouseX = useSpring(x, { stiffness: 150, damping: 15 });
  const mouseY = useSpring(y, { stiffness: 150, damping: 15 });

  const rotateX = useTransform(y, [-0.5, 0.5], ["4deg", "-4deg"]);
  const rotateY = useTransform(x, [-0.5, 0.5], ["-4deg", "4deg"]);
  const scale = useTransform([x, y], ([xVal, yVal]) => 1 + Math.abs(xVal + yVal) * 0.1);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    x.set(((e.clientX - centerX) / (rect.width / 2)) * strength);
    y.set(((e.clientY - centerY) / (rect.height / 2)) * strength);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  const style: CSSProperties = {
    transformStyle: "preserve-3d",
    willChange: "transform",
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      className={className}
      style={{ perspective: "1000px" }}
    >
      <motion.div
        style={{
          x: mouseX,
          y: mouseY,
          rotateX,
          rotateY,
          scale,
          ...style,
        }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
