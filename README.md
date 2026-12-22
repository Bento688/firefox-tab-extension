# Tab Telescope

Find and switch Firefox tabs from the keyboard. Inspired by Neovim's Telescope.

![Tab Telescope open over a web page](docs/screenshot.png)

## Use

1. Press `Ctrl+Space` (also on a Mac).
2. Type part of a title or address. Short forms work too: `ghpr` finds "GitHub - Pull requests".
3. Press `Enter`.

The last 5 tabs that you closed show below the open ones, and a search also finds older ones. Press `Enter` on one to reopen it.

You can also use these signs, as in fzf:

- `!git` hides tabs with "git"
- `'git` finds exactly "git"
- `^git` finds titles or addresses that start with "git"

To go back to your previous tab, press `Ctrl+Space` and then `Enter`.

## Keys

| | Vim (default) | Standard |
|---|---|---|
| Move | `j` `k` | `↑` `↓` |
| Switch to the tab | `Enter` or `Space` | `Enter` |
| Close the tab | `x` | `Alt+W` |
| Reopen a closed tab | `X` | `Alt+Shift+W` |
| Pin or unpin the tab | `p` | `Alt+P` |
| Show all keys | `g?` | click "all keys" |
| Open the settings | `gs` | in "all keys" |
| Close the search | `q` or `Esc` | `Esc` |

With Vim keys, you start in insert mode. Press `Esc` or `jk` for normal mode, where the keys above work. On a Mac, `Alt` is `Option`.

In the settings, you can change the keys, the theme, the size, the text size, and the shortcut. You can also hide the key hints at the bottom.

## Install

Tab Telescope is not in the Firefox Add-ons store yet. You need Firefox 149 or later, and [Node.js](https://nodejs.org).

```sh
git clone https://github.com/Bento688/firefox-tab-extension.git
cd firefox-tab-extension
npm ci
npm run build:firefox
```

Then open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on**, and select `.output/firefox-mv3/manifest.json`. Firefox removes it when you close the browser.

To build the store package, run `npm ci` and `npm run zip:firefox`. The unpacked result is in `.output/firefox-mv3/`. Version 0.1.2 was built with Node.js 22.19.0 and npm 11.8.0 on macOS.

## Good to know

- Firefox blocks extensions on some pages, such as new tabs and settings. There, the search opens at the toolbar.
- Tab Telescope does not collect or send any data.

## License

[MIT](LICENSE)
