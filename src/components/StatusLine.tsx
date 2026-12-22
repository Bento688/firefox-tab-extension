import type { KeyMode } from '#lib/keymap';
import { ALT_KEY } from '#lib/platform';
import { cn } from '#lib/utils';

type Hint = [keys: string, action: string];

const HINTS: Record<KeyMode, Hint[]> = {
  insert: [
    ['↑↓', 'move'],
    ['enter', 'switch'],
    ['esc/jk', 'normal mode'],
  ],
  normal: [
    ['j/k', 'move'],
    ['enter', 'switch'],
    ['x', 'close tab'],
    ['p', 'pin'],
    ['i', 'search'],
    ['esc', 'quit'],
  ],
  standard: [
    ['↑↓', 'move'],
    ['enter', 'switch'],
    [`${ALT_KEY}+w`, 'close tab'],
    [`${ALT_KEY}+p`, 'pin'],
    ['esc', 'quit'],
  ],
};

// In the toolbar popup, Escape always closes the search.
const POPUP_INSERT_HINTS: Hint[] = [
  ['↑↓', 'move'],
  ['enter', 'switch'],
  ['jk', 'normal mode'],
  ['esc', 'quit'],
];

function getHints(mode: KeyMode, isPopup: boolean, helpOpen: boolean): Hint[] {
  if (helpOpen) {
    return [
      [mode === 'standard' ? '↑↓' : 'j/k', 'scroll'],
      [isPopup ? 'q' : 'esc', 'back'],
    ];
  }
  return isPopup && mode === 'insert' ? POPUP_INSERT_HINTS : HINTS[mode];
}

type StatusLineProps = {
  className?: string;
  mode: KeyMode;
  isPopup?: boolean;
  // Without the key hints.
  minimal: boolean;
  helpOpen: boolean;
  onHelpChange: (open: boolean) => void;
  onToggleKeybindings: () => void;
};

const StatusLine = ({
  className,
  mode,
  isPopup = false,
  minimal,
  helpOpen,
  onHelpChange,
  onToggleKeybindings,
}: StatusLineProps) => (
  <div
    className={cn(
      'flex items-center justify-between gap-4 px-1 font-mono text-[0.85em] leading-[1.45] text-muted-foreground select-none',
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
    {/* Hints that don't fit wrap to a second row, which is cut off. */}
    <div className="flex h-[1.45em] min-w-0 flex-1 flex-wrap justify-end gap-x-4 overflow-hidden whitespace-nowrap">
      {/* The help keeps its hints, because they tell how to leave it. */}
      {(!minimal || helpOpen) &&
        getHints(mode, isPopup, helpOpen).map(([keys, action]) => (
          <span key={action}>
            <kbd className="font-mono text-primary">{keys}</kbd> {action}
          </span>
        ))}
    </div>
    {!helpOpen && mode !== 'insert' && (
      <button
        type="button"
        title="Show all keys"
        onClick={() => onHelpChange(true)}
        className="shrink-0 rounded-sm outline-none hover:text-foreground focus-visible:text-foreground focus-visible:underline"
      >
        {minimal ? (
          <span className="text-primary">{mode === 'normal' ? 'g?' : 'all keys'}</span>
        ) : (
          <>
            <kbd className="font-mono text-primary">{mode === 'normal' ? 'g?' : 'click'}</kbd> all keys
          </>
        )}
      </button>
    )}
  </div>
);

export default StatusLine;
