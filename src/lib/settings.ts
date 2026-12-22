import { storage } from 'wxt/utils/storage';

export type Keybindings = 'vim' | 'standard';

export const keybindingsSetting = storage.defineItem<Keybindings>('local:keybindings', {
  fallback: 'vim',
});

// The colors are in src/assets/themes.css.
export const THEMES = {
  everforest: 'Everforest',
  gruvbox: 'Gruvbox',
  catppuccin: 'Catppuccin',
  'tokyo-night': 'Tokyo Night',
  nord: 'Nord',
  dracula: 'Dracula',
  'rose-pine': 'Rosé Pine',
  kanagawa: 'Kanagawa',
  'gruvbox-light': 'Gruvbox Light',
  'catppuccin-latte': 'Catppuccin Latte',
  'rose-pine-dawn': 'Rosé Pine Dawn',
  'github-light': 'GitHub Light',
};

export type Theme = keyof typeof THEMES;

export const themeSetting = storage.defineItem<Theme>('local:theme', {
  fallback: 'everforest',
});

// Hides the key hints at the bottom of the search.
export const minimalSetting = storage.defineItem<boolean>('local:minimal', {
  fallback: false,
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
// A size above the default one covers at most this part of the window.
export const MAX_WINDOW_SHARE = 0.8;

export const overlaySizeSetting = storage.defineItem<Size>('local:overlaySize', {
  fallback: DEFAULT_SIZE,
});

// In pixels. The other text and the icons of the search are relative to it.
export const FONT_SIZES = [12, 13, 14, 15, 16, 18, 20];
export const DEFAULT_FONT_SIZE = 16;

export const fontSizeSetting = storage.defineItem<number>('local:fontSize', {
  fallback: DEFAULT_FONT_SIZE,
});
