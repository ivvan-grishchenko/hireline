import type { CSSProperties } from "react";

import { useResolvedColors } from "@hooks/use-resolved-colors";
import { cn } from "cn";
import { useAnimationFrame, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef } from "react";

import { createIsometricScene } from "./create-isometric-scene";

type IsometricCubesProps = {
  variant?: "isometric";
  className?: string;
  /** On-screen width of one tile, in CSS pixels. */
  cellSize?: number;
  /** Seam between cubes, as a fraction of a tile. */
  gap?: number;
  /** Top face color. */
  topColor?: string;
  /** Left side face color. */
  leftColor?: string;
  /** Right side face color. */
  rightColor?: string;
  /** Wave height, in tiles. */
  amplitude?: number;
  /** Wave speed, in tiles per second. */
  speed?: number;
  /** Fraction of wave energy kept per second, from 0 to 1. Lower values settle faster. */
  damping?: number;
  /** Drop random ripples when the pointer stops. */
  idleRipples?: boolean;
  /** Seconds the grid stays flat and still before random ripples start. */
  idleDelay?: number;
  /** Color of the light that follows the ripple. */
  glowColor?: string;
  /** Glow strength. Use 0 to turn it off. */
  glow?: number;
};

// Isometric variant: a flat field of cubes that ripples under the pointer.
const IsometricCubes = ({
  className,
  cellSize = 150,
  gap = 0.025,
  topColor = "var(--background)",
  leftColor = "var(--muted)",
  rightColor = "var(--border)",
  amplitude = 0.7,
  speed = 7,
  damping = 0.08,
  idleRipples = true,
  idleDelay = 1.5,
  glowColor = "var(--ring)",
  glow = 0.5,
}: IsometricCubesProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const updateRef = useRef<((delta: number) => void) | null>(null);
  const containerStyles: CSSProperties = useMemo(() => ({ backgroundColor: topColor }), [topColor]);
  const reduceMotion = useReducedMotion();
  const idle = idleRipples && !reduceMotion;
  const colors = useResolvedColors({ glowColor, leftColor, rightColor, topColor });

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current || !colors) return;
    const { update, dispose } = createIsometricScene(canvasRef.current, containerRef.current, {
      amplitude,
      ...colors, // topColor, leftColor, rightColor, glowColor as hex
      cellSize,
      damping,
      gap,
      glow,
      idleDelay,
      idleRipples: idle,
      speed,
    });
    updateRef.current = update;
    return () => {
      updateRef.current = null;
      dispose();
    };
  }, [cellSize, colors, gap, amplitude, speed, damping, idle, idleDelay, glow]);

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
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
};

export type { IsometricCubesProps };
export { IsometricCubes };
