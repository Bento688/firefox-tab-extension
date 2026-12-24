import { browser } from 'wxt/browser';

import type { BackgroundMessage, ClosedTabInfo, OverlayMessage, TabList } from '#lib/messages';

export default defineBackground(() => {
  browser.commands.onCommand.addListener((command, tab) => {
    if (command === 'toggle-tab-search' && tab?.id) {
      return toggleTabSearch(tab.id);
    }
  });

  browser.tabs.onZoomChange.addListener(({ tabId, newZoomFactor }) => {
    // This fails on pages without the overlay.
    sendToPage(tabId, { type: 'set-zoom', zoom: newZoomFactor }).catch(() => {});
  });

  browser.runtime.onMessage.addListener((message: BackgroundMessage, sender) => {
    switch (message.type) {
      case 'get-tabs':
        return getTabs();
      case 'activate-tab':
        return activateTab(message.tabId);
      case 'close-tab':
        return browser.tabs.remove(message.tabId);
      case 'reopen-tab':
        return reopenTab(message.sessionId);
      case 'open-closed-tab':
        return openClosedTab(message.sessionId);
      case 'pin-tab':
        return browser.tabs.update(message.tabId, { pinned: message.pinned });
      case 'open-settings':
        return browser.runtime.openOptionsPage();
      case 'get-zoom':
        return browser.tabs.getZoom(sender.tab?.id);
      case 'close-overlay':
        return sendToPage(sender.tab?.id, message);
      case 'is-overlay':
        return sendToPage(sender.tab?.id, { ...message, frameId: sender.frameId });
    }
  });
});

async function toggleTabSearch(tabId: number) {
  const popup = browser.extension.getViews({ type: 'popup' })[0] as typeof globalThis | undefined;
  if (popup) {
    popup.close();
    return;
  }

  try {
    await sendToPage(tabId, { type: 'toggle-overlay' });
    return;
  } catch {
    // This page has no overlay yet. It is added on first use, so pages where
    // the shortcut is never pressed don't load it.
  }

  if (!(await injectOverlay(tabId))) {
    await browser.action.openPopup();
  }
}

/** Only the top frame has the script. */
async function sendToPage(tabId: number | undefined, message: OverlayMessage) {
  if (tabId !== undefined) return browser.tabs.sendMessage(tabId, message, { frameId: 0 });
}

/**
 * Returns false on pages where Firefox blocks scripts, such as about: pages and
 * the add-ons store.
 */
async function injectOverlay(tabId: number) {
  try {
    const [result] = await browser.scripting.executeScript({
      target: { tabId },
      files: ['/content-scripts/tab-search.js'],
      injectImmediately: true,
    });
    // Some about: pages give an empty result instead of an error.
    return Boolean(result);
  } catch {
    return false;
  }
}

/** Pinned tabs first. Both groups are sorted by last use, with the current tab last. */
async function getTabs(): Promise<TabList> {
  const [tabs, [current], closedTabs] = await Promise.all([
    browser.tabs.query({}),
    browser.tabs.query({ active: true, lastFocusedWindow: true }),
    getClosedTabs(),
  ]);

  const recent = tabs
    .filter((tab) => tab.id !== undefined && !(tab as { hidden?: boolean }).hidden)
    .sort((a, b) => {
      if (a.id === current?.id) return 1;
      if (b.id === current?.id) return -1;
      return (b.lastAccessed ?? 0) - (a.lastAccessed ?? 0);
    });

  return {
    previousTabId: recent[0]?.id,
    closedTabs: withoutCopies(closedTabs, tabs),
    tabs: recent
      .toSorted((a, b) => Number(b.pinned) - Number(a.pinned))
      .map((tab) => ({
        id: tab.id!,
        title: tab.title || tab.url || 'Untitled',
        url: tab.url ?? '',
        favIconUrl: tab.favIconUrl,
        pinned: tab.pinned,
      })),
  };
}

/** The tab closed last comes first. Firefox gives at most 25. */
async function getClosedTabs(): Promise<ClosedTabInfo[]> {
  const sessions = await browser.sessions.getRecentlyClosed();
  // The list also has closed windows.
  return sessions.flatMap(({ tab }) =>
    tab?.sessionId
      ? {
          sessionId: tab.sessionId,
          title: tab.title || tab.url || 'Untitled',
          url: tab.url ?? '',
          favIconUrl: tab.favIconUrl,
        }
      : [],
  );
}

/** Leaves out the closed tabs with a page that is still open, or was closed again later. */
function withoutCopies(closedTabs: ClosedTabInfo[], openTabs: { url?: string }[]) {
  const seen = new Set(openTabs.map(({ url }) => url));
  return closedTabs.filter(({ url }) => !seen.has(url) && seen.add(url));
}

/** Brings back a closed tab with its history, and stays on the current tab. */
async function reopenTab(closedId?: string) {
  const [closedTabs, [current]] = await Promise.all([
    getClosedTabs(),
    browser.tabs.query({ active: true, lastFocusedWindow: true }),
  ]);
  const sessionId = closedId ?? closedTabs[0]?.sessionId;
  if (!sessionId) return;
  const session = await browser.sessions.restore(sessionId);
  // Firefox switches to the restored tab, but the search is open in this one.
  if (current?.id) await browser.tabs.update(current.id, { active: true });
  return session.tab?.id;
}

async function openClosedTab(sessionId: string) {
  const { tab } = await browser.sessions.restore(sessionId);
  if (tab?.id !== undefined) await activateTab(tab.id);
}

async function activateTab(tabId: number) {
  const tab = await browser.tabs.update(tabId, { active: true });
  if (tab?.windowId !== undefined) {
    await browser.windows.update(tab.windowId, { focused: true });
  }
}
