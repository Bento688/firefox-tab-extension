import { useSetting } from '#hooks/use-setting';
import {
  DEFAULT_SIZE,
  MIN_SIZE,
  OVERLAY_MARGIN,
  overlaySizeSetting,
  type Size,
} from '#lib/settings';

/** The size is null until the saved one is loaded. */
export function useOverlaySize() {
  const [size, saveSize] = useSetting(overlaySizeSetting);
  const resize = (next: Size) => saveSize(clampToWindow(next));

  return { size, resize, resetSize: () => saveSize(DEFAULT_SIZE) };
}

function clampToWindow({ width, height }: Size): Size {
  const clamp = (value: number, min: number, max: number) =>
    Math.round(Math.max(min, Math.min(value, max)));
  return {
    width: clamp(width, MIN_SIZE.width, window.innerWidth - 2 * OVERLAY_MARGIN),
    height: clamp(height, MIN_SIZE.height, window.innerHeight - 2 * OVERLAY_MARGIN),
  };
}

/** Keeps the overlay inside the window, also when the window is smaller than the saved size. */
export function overlayStyle({ width, height }: Size) {
  return {
    width: `min(${width}px, calc(100vw - ${2 * OVERLAY_MARGIN}px))`,
    height: `min(${height}px, calc(100vh - ${2 * OVERLAY_MARGIN}px))`,
  };
}
