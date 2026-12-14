type LatticeGrid = 3 | 4;
type LatticeLit = 0.25 | 0.35 | 0.45 | 0.62;
type LatticeStatus = 'working' | 'done' | 'error';

interface LatticePattern {
  cells: (number | null)[];
  loop?: number;
  scale?: number;
  lit?: LatticeLit;
}

type ResolvedPattern = Required<LatticePattern>;
type PatternInput = Omit<ResolvedPattern, 'lit'> & { lit?: LatticeLit };

type LatticePatternName =
  | 'arrow'
  | 'dots'
  | 'orbit'
  | 'ripple'
  | 'snake'
  | 'spiral'
  | 'sweep'
  | 'spin'
  | 'rain'
  | 'pulse';

export type {
  LatticeGrid,
  LatticeLit,
  LatticeStatus,
  LatticePattern,
  ResolvedPattern,
  PatternInput,
  LatticePatternName,
};
