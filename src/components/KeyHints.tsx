import { cn } from '#lib/utils';

const HINTS = [
  { keys: '↑↓ ctrl+j/k', action: 'move' },
  { keys: 'enter', action: 'switch' },
  { keys: 'esc', action: 'close' },
];

const KeyHints = ({ className }: { className?: string }) => (
  <div
    className={cn(
      'flex items-center justify-center gap-5 font-mono text-[11px] leading-4 text-muted-foreground select-none',
      className,
    )}
  >
    {HINTS.map(({ keys, action }) => (
      <span key={action}>
        <kbd className="font-mono text-primary">{keys}</kbd> {action}
      </span>
    ))}
  </div>
);

export default KeyHints;
