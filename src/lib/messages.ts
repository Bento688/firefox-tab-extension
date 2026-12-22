export type TabInfo = {
  id: number;
  title: string;
  url: string;
  favIconUrl?: string;
  pinned: boolean;
};

// Sent by the background to the overlay.
export type OverlayMessage = { type: 'toggle-overlay' };

// Sent by the overlay or the popup to the background.
export type BackgroundMessage =
  | { type: 'get-tabs' }
  | { type: 'activate-tab'; tabId: number }
  | { type: 'close-tab'; tabId: number }
  | { type: 'pin-tab'; tabId: number; pinned: boolean };
