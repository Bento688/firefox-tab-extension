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
- Change the size, the text size, and the shortcut in the settings, or hide the key hints.

Firefox blocks extensions on some pages, such as new tabs and settings. There, the search opens at the toolbar.

Tab Telescope does not collect or send any data. Your settings stay in Firefox.

## Release notes for 0.1.3

New
- Reopen recently closed tabs (new permission)
- 12 themes
- Search signs: !git, 'git, ^git
- Minimal bottom line
- Normal mode: Space switches tabs, q quits
- New icon

Fixed
- Conflict with Vimium
- Search too large on small screens
- Search changed size with the page zoom
- Highlight jumped to the first tab after jk
- Small typing problems

## Form

- Platform: Firefox (desktop only)
- Category: Tabs
- License: MIT
- Support website: https://github.com/Bento688/firefox-tab-extension/issues
- Privacy policy: not needed, because no data leaves the browser

## Notes for reviewers

To test: press Ctrl+Space on any web page. No account is needed.

Build: Node.js 22.19.0, npm 11.8.0, macOS. Run "npm ci" and "npm run zip:firefox". Result: .output/firefox-mv3/.

Permissions:
- tabs: list and search the open tabs
- activeTab, scripting: show the search on the current page after the shortcut
- sessions: list and reopen closed tabs
- storage: save the settings

overlay.html is the search, in a frame on the page, so that other extensions don't take its keys. It shows its content only in the extension's own frame.

The innerHTML warnings come from React.
