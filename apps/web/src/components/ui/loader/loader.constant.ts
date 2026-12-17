import type {
  LatticeGrid,
  LatticeLit,
  LatticePattern,
  LatticePatternName,
  PatternInput,
  ResolvedPattern,
} from "./loader.type";

const ANIMATION: Record<LatticeLit, string> = {
  0.25: "animate-lattice-25",
  0.35: "animate-lattice-35",
  0.45: "animate-lattice-45",
  0.62: "animate-lattice-62",
};
const PATTERNS: Record<LatticePatternName, Partial<Record<LatticeGrid, PatternInput>>> = {
  arrow: { 3: { cells: [1, 2, 3, 0, 1, 2, 1, 2, 3], loop: 7.2, scale: 1 } },
  dots: { 3: { cells: [0, 1, 2, 0, 1, 2, 0, 1, 2], loop: 3, scale: 2.4 } },
  orbit: {
    3: { cells: [0, 1, 2, 7, null, 3, 6, 5, 4], loop: 8, scale: 1.2 },
    4: {
      cells: [0, 1, 2, 3, 11, null, null, 4, 10, null, null, 5, 9, 8, 7, 6],
      lit: 0.45,
      loop: 6,
      scale: 1.2,
    },
  },
  pulse: {
    4: {
      cells: [2, 1, 1, 2, 1, 0, 0, 1, 1, 0, 0, 1, 2, 1, 1, 2],
      lit: 0.45,
      loop: 2.4,
      scale: 2.5,
    },
  },
  rain: {
    4: { cells: [0, 2, 1, 3, 1, 3, 2, 4, 2, 4, 3, 5, 3, 5, 4, 6], lit: 0.35, loop: 4, scale: 1.2 },
  },
  ripple: { 3: { cells: [2, 1, 2, 1, 0, 1, 2, 1, 2], loop: 4.8, scale: 1.5 } },
  snake: {
    3: { cells: [0, 1, 2, 5, 4, 3, 6, 7, 8], lit: 0.35, loop: 9, scale: 1 },
    4: {
      cells: [0, 1, 2, 3, 7, 6, 5, 4, 8, 9, 10, 11, 15, 14, 13, 12],
      lit: 0.25,
      loop: 16,
      scale: 1,
    },
  },
  spin: {
    4: { cells: [0, 0, 1, 1, 0, 0, 1, 1, 3, 3, 2, 2, 3, 3, 2, 2], lit: 0.35, loop: 4, scale: 1.6 },
  },
  spiral: { 3: { cells: [0, 1, 2, 7, 8, 3, 6, 5, 4], lit: 0.35, loop: 9, scale: 1.2 } },
  sweep: {
    4: { cells: [0, 1, 2, 3, 1, 2, 3, 4, 2, 3, 4, 5, 3, 4, 5, 6], lit: 0.45, loop: 5, scale: 1 },
  },
};
const DEFAULT_PATTERN: Record<LatticeGrid, LatticePatternName> = { 3: "orbit", 4: "sweep" };
const MARKS: Record<LatticeGrid, Record<"done" | "error", number[]>> = {
  3: { done: [2, 3, 5, 7], error: [0, 2, 4, 6, 8] },
  4: { done: [7, 8, 10, 13], error: [0, 3, 5, 6, 9, 10, 12, 15] },
};

const resolvePattern = (
  pattern: LatticePatternName | LatticePattern,
  grid: LatticeGrid,
): ResolvedPattern => {
  if (typeof pattern === "string") {
    // oxlint-disable-next-line typescript/no-non-null-assertion
    const found = PATTERNS[pattern][grid] ?? PATTERNS[DEFAULT_PATTERN[grid]][grid]!;
    return { lit: 0.62, ...found };
  }

  const cells = Array.from({ length: grid * grid }, (_, i) => pattern.cells[i] ?? null);
  const max = Math.max(0, ...cells.filter((v): v is number => v != null));

  return {
    cells,
    lit: pattern.lit ?? 0.62,
    loop: pattern.loop ?? max + 4.2,
    scale: pattern.scale ?? 1,
  };
};

export { ANIMATION, PATTERNS, DEFAULT_PATTERN, MARKS, resolvePattern };
