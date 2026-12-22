export type TabInfo = {
  id: number;
  title: string;
  url: string;
  favIconUrl?: string;
};

// Sent by the background to the overlay.
export type OverlayMessage = { type: 'toggle-overlay' };

// Sent by the overlay or the popup to the background.
export type BackgroundMessage =
  | { type: 'get-tabs' }
  | { type: 'activate-tab'; tabId: number };
