let ctx: CanvasRenderingContext2D | null = null;

const getContext = (): CanvasRenderingContext2D | null => {
  if (!ctx) ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });

  return ctx;
};

export const resolveCssColor = (input: string): string => {
  if (typeof document === 'undefined') return '#000000';

  const probe = document.createElement('span');
  probe.style.color = input;
  probe.style.display = 'none';
  document.documentElement.appendChild(probe);
  const computed = getComputedStyle(probe).color;
  probe.remove();

  const context = getContext();
  if (!context) return '#000000';

  context.clearRect(0, 0, 1, 1);
  context.fillStyle = '#000';
  context.fillStyle = computed;
  context.fillRect(0, 0, 1, 1);
  const [r, g, b] = context.getImageData(0, 0, 1, 1).data;

  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};
