// "standard" is the setup without Vim keys. The other two are the Vim modes.
export type KeyMode = 'insert' | 'normal' | 'standard';

export type KeyPress = Pick<
  KeyboardEvent,
  'key' | 'code' | 'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey'
>;

// Not listed here: cmdk handles the arrow keys, Enter, and Ctrl+J/K/N/P, and the
// browser handles the Escape that closes the search. Normal mode is in vim.ts.

export type InsertAction = 'leave-insert' | 'delete-word' | 'delete-all';

export function getInsertAction({ key, altKey, ctrlKey, metaKey }: KeyPress): InsertAction | null {
  if (key === 'Escape') return 'leave-insert';
  if (!ctrlKey || altKey || metaKey) return null;
  switch (key) {
    // Vim's other Escape. The toolbar popup needs it, because Firefox always
    // closes that on Escape.
    case '[':
      return 'leave-insert';
    case 'w':
      return 'delete-word';
    case 'u':
      return 'delete-all';
    default:
      return null;
  }
}

// How long after j a k still counts as jk, in milliseconds.
const JK_TIMEOUT = 300;

type TimedKeyPress = KeyPress & Pick<KeyboardEvent, 'timeStamp'>;

/** Typing jk quickly leaves insert mode. A slower j and k are normal letters. */
export function isJk(previous: TimedKeyPress | null, press: TimedKeyPress) {
  return (
    previous !== null &&
    isPlain(previous, 'j') &&
    isPlain(press, 'k') &&
    press.timeStamp - previous.timeStamp <= JK_TIMEOUT
  );
}

function isPlain(press: KeyPress, key: string) {
  return press.key === key && !press.altKey && !press.ctrlKey && !press.metaKey;
}

export type StandardAction = 'close-tab' | 'reopen-tab' | 'toggle-pin';

export function getStandardAction(press: KeyPress): StandardAction | null {
  if (!press.altKey || press.ctrlKey || press.metaKey) return null;
  const letter = letterOf(press);
  if (press.shiftKey) return letter === 'w' ? 'reopen-tab' : null;
  switch (letter) {
    case 'w':
      return 'close-tab';
    case 'p':
      return 'toggle-pin';
    default:
      return null;
  }
}

/** On a Mac, Option+W types "∑", so the letter has to come from the key itself. */
function letterOf({ key, code }: KeyPress) {
  return /^[a-z]$/i.test(key) ? key.toLowerCase() : code.replace('Key', '').toLowerCase();
}
