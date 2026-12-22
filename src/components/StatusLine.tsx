import type { KeyMode } from '#lib/keymap';
import { cn } from '#lib/utils';

const ALT = navigator.platform.startsWith('Mac') ? 'opt' : 'alt';

type Hint = [keys: string, action: string];

const HINTS: Record<KeyMode, Hint[]> = {
  insert: [
    ['↑↓', 'move'],
    ['enter', 'switch'],
    ['esc', 'normal mode'],
  ],
  normal: [
    ['j/k', 'move'],
    ['enter', 'switch'],
    ['x/dd', 'close tab'],
    ['p', 'pin'],
    ['i', 'search'],
    ['esc', 'quit'],
  ],
  standard: [
    ['↑↓', 'move'],
    ['enter', 'switch'],
    [`${ALT}+w`, 'close tab'],
    [`${ALT}+p`, 'pin'],
    ['esc', 'quit'],
  ],
};

// In the toolbar popup, Escape always closes the search.
const POPUP_INSERT_HINTS: Hint[] = [
  ['↑↓', 'move'],
  ['enter', 'switch'],
  ['ctrl+[', 'normal mode'],
  ['esc', 'quit'],
];

type StatusLineProps = {
  className?: string;
  mode: KeyMode;
  isPopup?: boolean;
  onToggleKeybindings: () => void;
};

const StatusLine = ({ className, mode, isPopup = false, onToggleKeybindings }: StatusLineProps) => (
  <div
    className={cn(
      'flex items-center justify-between gap-4 px-1 font-mono text-[11px] leading-4 text-muted-foreground select-none',
      className,
    )}
  >
    <button
      type="button"
      title={mode === 'standard' ? 'Switch to Vim keys' : 'Switch to standard keys'}
      onClick={onToggleKeybindings}
      className="shrink-0 rounded-sm font-bold text-primary uppercase outline-none hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring"
    >
      --{mode}--
    </button>
    <div className="flex gap-4 whitespace-nowrap">
      {(isPopup && mode === 'insert' ? POPUP_INSERT_HINTS : HINTS[mode]).map(([keys, action]) => (
        <span key={action}>
          <kbd className="font-mono text-primary">{keys}</kbd> {action}
        </span>
      ))}
    </div>
  </div>
);

export default StatusLine;
