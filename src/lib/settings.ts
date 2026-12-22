import { storage } from 'wxt/utils/storage';

export type Keybindings = 'vim' | 'standard';

export const keybindingsSetting = storage.defineItem<Keybindings>('local:keybindings', {
  fallback: 'vim',
});

export type Size = { width: number; height: number };

export const SIZE_PRESETS = {
  S: { width: 540, height: 380 },
  M: { width: 680, height: 474 },
  L: { width: 860, height: 600 },
  XL: { width: 1080, height: 740 },
} satisfies Record<string, Size>;

export const DEFAULT_SIZE: Size = SIZE_PRESETS.M;
export const MIN_SIZE: Size = { width: 400, height: 200 };
// Space that always stays free around the overlay.
export const OVERLAY_MARGIN = 16;

export const overlaySizeSetting = storage.defineItem<Size>('local:overlaySize', {
  fallback: DEFAULT_SIZE,
});
