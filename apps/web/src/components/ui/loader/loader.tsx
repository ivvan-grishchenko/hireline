import type { VariantProps } from "class-variance-authority";
import type { CSSProperties, ComponentProps, FC } from "react";

import { useStopwatch } from "@hooks/use-stopwatch";
import { cva } from "class-variance-authority";
import { cn } from "cn";
import { useCallback, useEffect, useMemo, useState } from "react";

import type { LatticeGrid, LatticePattern, LatticePatternName, LatticeStatus } from "./loader.type";

import { ANIMATION, MARKS, resolvePattern } from "./loader.constant";

const latticeVariants = cva("inline-flex items-center", {
  defaultVariants: { size: "default" },
  variants: {
    size: {
      default: "gap-2.5 text-sm/none [--ll-cell:6px] [--ll-gap:2px]",
      lg: "gap-3 text-base/none [--ll-cell:8px] [--ll-gap:3px]",
      sm: "gap-2 text-xs/none [--ll-cell:4px] [--ll-gap:1.5px]",
    },
  },
});
interface LatticeLoaderProps
  extends Omit<ComponentProps<"span">, "children">, VariantProps<typeof latticeVariants> {
  status?: LatticeStatus;
  label?: string;
  doneLabel?: string;
  errorLabel?: string;
  pattern?: LatticePatternName | LatticePattern;
  grid?: LatticeGrid;
  shape?: "round" | "square";
  step?: number;
  glow?: boolean;
  showTimer?: boolean;
  elapsed?: number;
}

const GLOW = "shadow-[0_0_calc(var(--ll-cell)*1.2)_calc(var(--ll-cell)*0.12)_currentColor]";
const GRID = "[grid-area:1/1] grid gap-(--ll-gap) transition-[opacity,scale] duration-200";

export const Loader: FC<LatticeLoaderProps> = ({
  status = "working",
  label = "Thinking",
  doneLabel = "Done in",
  errorLabel = "Failed after",
  pattern = "orbit",
  grid = 3,
  shape = "round",
  step = 90,
  glow = false,
  showTimer = true,
  elapsed,
  size,
  className,
  style,
  ...props
}) => {
  const working = status === "working";
  const { cells, loop, scale, lit } = resolvePattern(pattern, grid);
  const delay = step * scale;
  const timer = useStopwatch(working, elapsed);
  const text = useMemo(
    () => ({ done: doneLabel, error: errorLabel, working: label }),
    [label, doneLabel, errorLabel],
  );

  // Remember the last result so the mark doesn't change shape while fading out
  const [mark, setMark] = useState<"done" | "error">("done");
  if (status !== "working" && status !== mark) setMark(status);

  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    const time = showTimer ? ` ${timer.spoken()}` : "";
    // oxlint-disable-next-line react/set-state-in-effect
    setAnnouncement(working ? `${label}, in progress` : `${text[status]}${time}`);
  }, [status, label, showTimer, timer, text, working]);

  const cell = cn(
    "size-(--ll-cell) bg-current",
    shape === "round" ? "rounded-full" : "rounded-[25%]",
  );
  const columnsStyle: CSSProperties = useMemo(
    () => ({
      gridTemplateColumns: `repeat(${grid}, var(--ll-cell))`,
    }),
    [grid],
  );
  const containerStyle: CSSProperties = useMemo(
    () => ({
      "--ll-cycle": `${Math.round(loop * delay)}ms`,
      ...style,
    }),
    [delay, loop, style],
  );
  const cellStyle = useCallback(
    (unit: number | null) => {
      return unit == null ? undefined : { animationDelay: `${Math.round(unit * delay)}ms` };
    },
    [delay],
  );

  return (
    <span
      data-slot="lattice-loader"
      data-status={status}
      role="status"
      className={cn(latticeVariants({ size }), className)}
      style={containerStyle}
      {...props}
    >
      <span className="grid shrink-0" aria-hidden>
        <span
          data-slot="lattice-run"
          className={cn(GRID, !working && "opacity-0")}
          style={columnsStyle}
        >
          {cells.map((unit, i) => (
            <span
              // oxlint-disable-next-line react/no-array-index-key
              key={i}
              className={cn(
                cell,
                "opacity-(--ll-idle,0.15)",
                unit == null ? "opacity-7" : [ANIMATION[lit], glow && GLOW],
                !working && "paused",
              )}
              style={cellStyle(unit)}
            />
          ))}
        </span>
        <span className={cn(GRID, working && "scale-90 opacity-0")} style={columnsStyle}>
          {cells.map((_, i) => {
            const on = MARKS[grid][mark].includes(i);
            return (
              <span
                // oxlint-disable-next-line react/no-array-index-key
                key={i}
                className={cn(
                  cell,
                  "transition-[opacity,color] duration-200",
                  on
                    ? [mark === "done" ? "text-emerald-500" : "text-destructive", glow && GLOW]
                    : "opacity-(--ll-idle,0.15)",
                )}
              />
            );
          })}
        </span>
      </span>

      <span className="grid font-medium whitespace-nowrap" aria-hidden>
        <span key={status} className="animate-lattice-text">
          {text[status]}
        </span>
      </span>

      {showTimer && (
        <span
          // oxlint-disable-next-line react/refs
          ref={timer.ref}
          className="font-mono text-[0.875em] tabular-nums opacity-60"
          aria-hidden
        >
          0.0s
        </span>
      )}
      <span className="sr-only">{announcement}</span>
    </span>
  );
};
