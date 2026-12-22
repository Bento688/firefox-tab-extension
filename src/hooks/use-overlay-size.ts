import { useSetting } from '#hooks/use-setting';
import {
  DEFAULT_SIZE,
  MAX_WINDOW_SHARE,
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
  const clamp = (value: number, min: number, defaultValue: number, space: number) => {
    const max = Math.min(space - 2 * OVERLAY_MARGIN, Math.max(space * MAX_WINDOW_SHARE, defaultValue));
    return Math.round(Math.max(min, Math.min(value, max)));
  };
  return {
    width: clamp(width, MIN_SIZE.width, DEFAULT_SIZE.width, window.innerWidth),
    height: clamp(height, MIN_SIZE.height, DEFAULT_SIZE.height, window.innerHeight),
  };
}

/** The same limits in CSS, because the window can be smaller than when the size was saved. */
export function overlayStyle({ width, height }: Size) {
  const share = 100 * MAX_WINDOW_SHARE;
  return {
    width: `min(${width}px, 100vw - ${2 * OVERLAY_MARGIN}px, max(${share}vw, ${DEFAULT_SIZE.width}px))`,
    height: `min(${height}px, 100vh - ${2 * OVERLAY_MARGIN}px, max(${share}vh, ${DEFAULT_SIZE.height}px))`,
  };
}
