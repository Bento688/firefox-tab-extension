import type { KeyMode } from '#lib/keymap';
import { cn } from '#lib/utils';

const ALT = navigator.platform.startsWith('Mac') ? 'opt' : 'alt';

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
    ['+/-', 'size'],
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

/** In the toolbar popup, Escape always closes the search, and the size is fixed. */
function getPopupHints(mode: KeyMode): Hint[] {
  if (mode === 'insert') {
    return [['↑↓', 'move'], ['enter', 'switch'], ['jk', 'normal mode'], ['esc', 'quit']];
  }
  return HINTS[mode].filter(([, action]) => action !== 'size');
}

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
    {/* Hints that don't fit wrap to a second row, which is cut off. */}
    <div className="flex h-4 flex-wrap justify-end gap-x-4 overflow-hidden whitespace-nowrap">
      {(isPopup ? getPopupHints(mode) : HINTS[mode]).map(([keys, action]) => (
        <span key={action}>
          <kbd className="font-mono text-primary">{keys}</kbd> {action}
        </span>
      ))}
    </div>
  </div>
);

export default StatusLine;
