import { useEffect, useState } from 'react';
import { storage } from 'wxt/utils/storage';

export type Size = { width: number; height: number };

const DEFAULT_SIZE: Size = { width: 680, height: 474 };
const MIN_SIZE: Size = { width: 400, height: 200 };
// Space that always stays free around the overlay.
const MARGIN = 16;

const overlaySize = storage.defineItem<Size>('local:overlaySize', { fallback: DEFAULT_SIZE });

/** The size is null until the saved one is loaded. */
export function useOverlaySize() {
  const [size, setSize] = useState<Size | null>(null);

  useEffect(() => {
    overlaySize.getValue().then(setSize);
    // Keeps overlays in other tabs at the same size.
    return overlaySize.watch((next) => setSize(next));
  }, []);

  function resize(next: Size) {
    const clamped = clampToWindow(next);
    setSize(clamped);
    overlaySize.setValue(clamped);
  }

  return { size, resize, resetSize: () => resize(DEFAULT_SIZE) };
}

function clampToWindow({ width, height }: Size): Size {
  const clamp = (value: number, min: number, max: number) =>
    Math.round(Math.max(min, Math.min(value, max)));
  return {
    width: clamp(width, MIN_SIZE.width, window.innerWidth - 2 * MARGIN),
    height: clamp(height, MIN_SIZE.height, window.innerHeight - 2 * MARGIN),
  };
}

/** Keeps the overlay inside the window, also when the window is smaller than the saved size. */
export function overlayStyle({ width, height }: Size) {
  return {
    width: `min(${width}px, calc(100vw - ${2 * MARGIN}px))`,
    height: `min(${height}px, calc(100vh - ${2 * MARGIN}px))`,
    // A tall overlay moves up, so that it doesn't run off the bottom.
    top: `clamp(${MARGIN}px, calc(100vh - ${height + MARGIN}px), 18vh)`,
  };
}
