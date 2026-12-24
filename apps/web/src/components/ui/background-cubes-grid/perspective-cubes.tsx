import type { CSSProperties, FC } from "react";

import { useResolvedColors } from "@hooks/use-resolved-colors";
import { cn } from "cn";
import { useAnimationFrame, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef } from "react";

import { createPerspectiveScene } from "./create-perspective-scene";

type PerspectiveCubesProps = {
  /** Wave height. */
  amplitude?: number;
  /** Scene background and fog color. */
  backgroundColor?: string;
  /** Cube color at rest. */
  baseColor?: string;
  className?: string;
  /** Space between cubes, in world units. */
  gap?: number;
  /** Amount of light the crests emit. */
  glow?: number;
  /** Number of cubes per side. */
  gridSize?: number;
  /** Start random waves when the pointer stops. */
  idleRipples?: boolean;
  /** Camera tilt from top-down, in radians. */
  tilt?: number;
  variant: "perspective";
  /** Color of the wave crests. */
  waveColor?: string;
};

// Perspective variant: a tilted 3D grid with glowing wave crests.
const PerspectiveCubes: FC<PerspectiveCubesProps> = ({
  className,
  gridSize = 44,
  gap = 0.08,
  baseColor = "var(--muted)",
  waveColor = "var(--primary)",
  backgroundColor = "var(--background)",
  glow = 0.9,
  amplitude = 0.5,
  tilt = 0.7,
  idleRipples = true,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const updateRef = useRef<((delta: number) => void) | null>(null);
  const reduceMotion = useReducedMotion();
  const containerStyles: CSSProperties = useMemo(() => ({ backgroundColor }), [backgroundColor]);
  const idle = idleRipples && !reduceMotion;
  const colors = useResolvedColors({ backgroundColor, baseColor, waveColor });

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current || !colors) return;
    const { update, dispose } = createPerspectiveScene(canvasRef.current, containerRef.current, {
      amplitude,
      ...colors,
      gap,
      glow,
      gridSize,
      idleRipples: idle,
      tilt,
    });
    updateRef.current = update;
    return () => {
      updateRef.current = null;
      dispose();
    };
  }, [gridSize, colors, gap, glow, amplitude, tilt, idle]);

  useAnimationFrame((_, delta) => {
    updateRef.current?.(Math.min(delta / 1000, 0.1));
  });

  return (
    <div
      ref={containerRef}
      aria-hidden
      className={cn("absolute inset-0 overflow-hidden", className)}
      style={containerStyles}
    >
      <canvas ref={canvasRef} className="block h-full w-full outline-none" />
    </div>
  );
};

export type { PerspectiveCubesProps };
export { PerspectiveCubes };
