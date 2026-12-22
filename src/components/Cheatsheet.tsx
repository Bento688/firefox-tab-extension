import type { Ref } from 'react';

import type { KeyMode } from '#lib/keymap';
import { ALT_KEY } from '#lib/platform';

type Section = { title: string; keys: [keys: string, action: string][] };

const SEARCH_SECTION: Section = {
  title: 'Search words',
  keys: [
    ['!git', 'hide tabs with "git"'],
    ["'git", 'exactly "git"'],
    ['^git', 'starts with "git"'],
  ],
};

// The toolbar popup has a fixed size, and Escape always closes it.
const getVimSections = (isPopup: boolean): Section[] => [
  {
    title: 'Tabs',
    keys: [
      ['j k', 'move down, up'],
      ['gg G', 'first, last tab'],
      ['5G', 'go to row 5'],
      ['ctrl+d ctrl+u', 'half a page down, up'],
      ['enter space', 'switch to the tab'],
      ['x', 'close the tab'],
      ['X', 'reopen a closed tab'],
      ['p', 'pin or unpin'],
    ],
  },
  {
    title: 'Start typing',
    keys: [
      ['i a', 'before, after cursor'],
      ['I A', 'at the start, end'],
      ['cc', 'clear it first'],
    ],
  },
  {
    title: 'While typing',
    keys: [
      [isPopup ? 'jk ctrl+[' : 'esc jk ctrl+[', 'to normal mode'],
      ['↑ ↓', 'move up, down'],
      ['ctrl+w', 'delete a word'],
      ['ctrl+u', 'delete to the start'],
    ],
  },
  SEARCH_SECTION,
  {
    title: 'Edit the search',
    keys: [
      ['h l', 'left, right'],
      ['w b e', 'word by word'],
      ['0 ^ $', 'start, end'],
      ['f t F T', 'jump to a letter'],
      ['dd', 'clear the search'],
      ['d c + move', 'like dw, ciw, d$'],
      ['D C S s r', 'short forms'],
      ['u ctrl+r', 'undo, redo'],
      ['3j d2w', 'repeat a key'],
    ],
  },
  {
    title: 'Window',
    keys: [
      ...(isPopup ? [] : [['+ - =', 'change the size'] as [string, string]]),
      ['gs', 'open the settings'],
      ['click the mode', 'use standard keys'],
      ['q esc', 'quit'],
    ],
  },
];

const getStandardSections = (isPopup: boolean): Section[] => [
  {
    title: 'Tabs',
    keys: [
      ['↑ ↓', 'move up, down'],
      ['home end', 'first, last tab'],
      ['enter', 'switch to the tab'],
      [`${ALT_KEY}+w`, 'close the tab'],
      [`${ALT_KEY}+shift+w`, 'reopen a closed tab'],
      [`${ALT_KEY}+p`, 'pin or unpin the tab'],
    ],
  },
  SEARCH_SECTION,
  {
    title: 'Window',
    keys: [
      ...(isPopup ? [] : [['drag an edge', 'change the size'] as [string, string]]),
      ['click the mode', 'use Vim keys'],
      ['esc', 'quit'],
    ],
  },
];

type CheatsheetProps = {
  ref: Ref<HTMLDivElement>;
  mode: KeyMode;
  isPopup: boolean;
  onOpenSettings: () => void;
};

const Cheatsheet = ({ ref, mode, isPopup, onOpenSettings }: CheatsheetProps) => (
  <div
    ref={ref}
    className="@container min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pt-2.5 [scrollbar-color:var(--ring)_transparent] [scrollbar-width:thin]"
  >
    {mode === 'standard' && (
      <button
        type="button"
        onClick={onOpenSettings}
        className="mb-2.5 rounded-sm text-[0.92em] text-primary underline underline-offset-4 outline-none hover:text-foreground focus-visible:text-foreground"
      >
        Open the settings
      </button>
    )}
    <div className="gap-8 @min-[43em]:columns-2">
      {(mode === 'standard' ? getStandardSections(isPopup) : getVimSections(isPopup)).map(({ title, keys }) => (
        <section key={title} className="mb-2.5 break-inside-avoid">
          <h2 className="mb-0.5 font-bold text-match">{title}</h2>
          <dl className="grid grid-cols-[14ch_1fr] gap-x-2 text-[0.92em] leading-[1.5]">
            {keys.map(([key, action]) => (
              <div key={key} className="contents">
                <dt className="text-primary">{key}</dt>
                <dd className="text-foreground">{action}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  </div>
);

export default Cheatsheet;
