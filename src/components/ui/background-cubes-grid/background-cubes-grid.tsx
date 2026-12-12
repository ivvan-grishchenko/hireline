import type { IsometricCubesProps } from './isometric-cubes';
import type { PerspectiveCubesProps } from './perspective-cubes';

import { IsometricCubes } from './isometric-cubes';
import { PerspectiveCubes } from './perspective-cubes';

type BackgroundCubesGridProps = IsometricCubesProps | PerspectiveCubesProps;

export const BackgroundCubesGrid = (props: BackgroundCubesGridProps) =>
  props.variant === 'perspective' ? <PerspectiveCubes {...props} /> : <IsometricCubes {...props} />;
