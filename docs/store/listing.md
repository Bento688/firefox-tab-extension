# Firefox Add-ons store listing

## Summary

Find and switch tabs from the keyboard, with fuzzy search and optional Vim keys.

## Description

Press Ctrl+Space on any page, type a few letters, and press Enter. That's it.

- Searches titles and addresses in all windows. Short forms work: "ghpr" finds "GitHub - Pull requests".
- Lists pinned tabs first, then the ones you used last. Ctrl+Space and Enter takes you back to your previous tab.
- Finds recently closed tabs too. Press Enter to reopen one.
- Closes, reopens, and pins tabs without leaving the search.
- Vim keys by default, or standard keys if you prefer them. The mouse works too.
- Choose from 12 themes, such as Everforest, Gruvbox, Catppuccin, and Tokyo Night.
- Change the size, the text size, and the shortcut in the settings.

Firefox blocks extensions on some pages, such as new tabs and settings. There, the search opens at the toolbar.

Tab Telescope does not collect or send any data. Your settings stay in Firefox.

## Form

- Platform: Firefox (desktop only)
- Category: Tabs
- License: MIT
- Support website: https://github.com/Bento688/firefox-tab-extension/issues
- Privacy policy: not needed, because no data leaves the browser

## Notes for reviewers

No account is needed. Press Ctrl+Space on any web page to open the search.

Build: Node.js 22.19.0, npm 11.8.0, macOS (no other tools). Run "npm ci" and "npm run zip:firefox". The result is in .output/firefox-mv3/.

Permissions:
- tabs: read the titles and addresses of the open tabs, to list and search them.
- activeTab and scripting: show the search on the current page when the user presses the shortcut. The extension has no access to pages before that.
- sessions: show recently closed tabs in the search, and reopen them when the user asks for it.
- storage: save the settings (keys, theme, size, text size).

The innerHTML warnings come from bundled libraries (React). The extension's own code does not use innerHTML.
