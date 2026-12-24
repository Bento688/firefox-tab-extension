# Repository Guide

## Product

- "Tab Telescope" is a keyboard-first tab switcher that also works with the mouse: search open tabs and jump to one. Inspired by the "Tab Search" extension, Vimium's `T` command, the AltTab macOS app, and Neovim Telescope.
- Works: fuzzy search over title and URL, Enter or click to switch, close and pin tabs. Two key setups: Vim (default; opens in insert mode) and standard. Clicking the mode label at the bottom left switches between them. Lists tabs from all windows, pinned tabs first, then most recently used, with the current tab last. The last 5 closed tabs come below the open ones, and a search looks through all that Firefox gives (at most 25). The highlight starts on the previously used tab, so the shortcut and Enter go back to it. Firefox first, Chrome later.
- Publishing to the Firefox Add-ons store is a possible goal, so keep permissions small.

## Runtime Shape

- This is a WXT, React, and TypeScript Firefox Manifest V3 extension. `wxt.config.ts` and source files under `src/` (`srcDir: 'src'`) generate the extension in `.output/firefox-mv3/`.
- `src/entrypoints/background/index.ts` listens for the `toggle-tab-search` command, and lists and activates tabs for the UI. The background file must be `.ts` or `.js`: WXT treats `background/index.tsx` as an unlisted script and leaves it out of the manifest.
- `src/entrypoints/overlay/` is the overlay: a page of the extension that covers the webpage in a transparent `<iframe>`. Keep it in a frame: Vimium and other extensions take the keys typed in any element of the webpage itself. Firefox gives this page only the APIs of a content script (`runtime`, `storage`), so it asks the background for everything else.
- `src/entrypoints/tab-search.content/index.tsx` adds that frame to the webpage, in WXT's Shadow DOM, and opens and closes it. It uses `registration: 'runtime'` without `matches`: the background injects it when the shortcut is first pressed on a page. This needs only `activeTab` and `scripting`. Adding `matches` would request access to those sites. It also cancels the page zoom with `zoom` on the frame, so inside the overlay a pixel is always the same size.
- Keep the shadow root `mode: 'closed'` and the `is-overlay` check. Without them, a webpage could reach the frame, or show the overlay in a frame of its own to trick the user into clicking on tabs.
- `src/entrypoints/popup/` is the toolbar popup. The background also opens it where Firefox blocks scripts (`about:` pages, the add-ons store). Firefox fixes its position at the toolbar. A centered `windows.create()` window was tried and rejected: tiling window managers such as AeroSpace take it over.
- `src/components/TabSearch.tsx` is the search UI shared by both. `TabSearchOverlay.tsx` wraps it in a modal `<dialog>`, which puts it above everything on the page, including fullscreen video and the page's own modals. Its size can be changed by dragging the edges or, in normal mode, with `+`, `-`, and `=`, and is saved.
- `src/entrypoints/options/` is the settings page (`gs`, or the button in the standard cheatsheet). `src/lib/settings.ts` defines what is saved. The page only links to Firefox's own page for the shortcut. Don't add Option/Alt keys for rare actions such as resizing: they belong here.
- `src/lib/fuzzy.ts` and `search-tabs.ts` do the matching and ranking. cmdk only handles arrow keys, Enter, and Ctrl+J/K/N/P (`shouldFilter={false}`). It must not choose the highlighted row, because it always takes the first one: that is why it doesn't get the search text, and the rows have `forceMount`.
- `src/lib/vim.ts` holds normal mode: `parseKeys` turns typed keys into a command, and the other functions edit the search text. `x` and `p` act on tabs, so there is no yank or paste. `src/hooks/use-vim-line.ts` keeps the text, cursor, and undo history. `src/lib/keymap.ts` has the insert and standard keys. When you change a key, also change its hint in `src/components/StatusLine.tsx` and its entry in `src/components/Cheatsheet.tsx` (opened with `g?`). Firefox always closes the toolbar popup on Escape, so jk or Ctrl+[ leaves insert mode there.
- Put manifest changes in `wxt.config.ts` or entrypoint options. The extension ID there must not change after publishing.

## Commands And Checks

- Use npm; `package-lock.json` is authoritative. `npm ci` runs `wxt prepare` through `postinstall`.
- Run `npm run compile` for TypeScript and `npm run build:firefox` for the production Firefox MV3 build. Run `npm test` for the search and key logic (Node's built-in test runner; imports between tested files need relative `.ts` paths). There is no linter, formatter, or CI workflow.
- Use `npm run dev:firefox` for a temporary Firefox profile with the extension loaded. WXT defaults Firefox to MV2, so keep the explicit `--mv3` flags in package scripts.
- `npm run zip:firefox` makes the two files for the Firefox Add-ons store: the extension and its source. Mozilla rebuilds the source and allows no differences, so Tailwind reads class names only from `src/`. The store texts and images are in `docs/store/`.
- Inspect the generated manifest at `.output/firefox-mv3/manifest.json`; there is no hand-written manifest.

## UI Tooling

- Tailwind CSS v4 is configured through `@tailwindcss/vite` in `wxt.config.ts`; do not add a separate `vite.config.ts` or a Tailwind config file.
- `src/assets/themes.css` contains the themes, as shadcn variables. Everforest is the default. Use those variables in components instead of fixed Tailwind colors. `data-theme` selects a theme: on the `<html>` of the popup and the settings page, and on the `<dialog>` of the overlay. The overlay's `<html>` has no theme or `dark` class, because its `color-scheme` would make the frame opaque.
- The user can change the text size. The overlay and the popup set it in pixels on their outer element, so inside them use `em` for text and icon sizes.
- Shadcn uses package import aliases from `package.json`. Keep `components.json` aliases as `#components`, `#lib`, and `#hooks`; using WXT's generated `@` alias makes the shadcn CLI write outside this repository.
- Add shadcn components with `npx shadcn@latest add <component>`. In the overlay, components that use portals must target an element inside its `<dialog>`, because the rest of the page is behind it.

## Possible Next Steps

- Chrome support: PNG icons, and a check of `runtime.onMessage` listeners that return promises.
