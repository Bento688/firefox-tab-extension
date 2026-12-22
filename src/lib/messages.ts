export type TabInfo = {
  id: number;
  title: string;
  url: string;
  favIconUrl?: string;
  pinned: boolean;
};

export type TabList = {
  tabs: TabInfo[];
  // The tab used before the current one.
  previousTabId?: number;
};

// Sent by the background to the overlay.
export type OverlayMessage = { type: 'toggle-overlay' };

// Sent by the overlay or the popup to the background.
export type BackgroundMessage =
  | { type: 'get-tabs' }
  | { type: 'activate-tab'; tabId: number }
  | { type: 'close-tab'; tabId: number }
  // Answers with the id of the tab, or nothing when no tab was closed.
  | { type: 'reopen-tab' }
  | { type: 'pin-tab'; tabId: number; pinned: boolean }
  | { type: 'open-settings' };
