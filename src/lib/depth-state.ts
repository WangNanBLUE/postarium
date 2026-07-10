export type DepthDirection = -1 | 1;

interface FocusOwner {
  tagName?: string;
}

export function moveDepth(current: number, direction: DepthDirection, planeCount: number) {
  return (current + direction + planeCount) % planeCount;
}

export function shouldHandleArrow(owner: FocusOwner | null, dialogOpen: boolean) {
  if (dialogOpen) return false;

  const tagName = owner?.tagName?.toUpperCase();
  return tagName !== 'INPUT' && tagName !== 'TEXTAREA' && tagName !== 'SELECT';
}

export function swipeDirection(distance: number, threshold = 48): DepthDirection | 0 {
  if (Math.abs(distance) < threshold) return 0;
  return distance > 0 ? 1 : -1;
}
