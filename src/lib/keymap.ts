// "standard" is the setup without Vim keys. The other two are the Vim modes.
export type KeyMode = 'insert' | 'normal' | 'standard';

export type KeyAction = 'down' | 'up' | 'close-tab' | 'toggle-pin' | 'insert' | 'normal';

type KeyPress = Pick<
  KeyboardEvent,
  'key' | 'code' | 'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'repeat'
>;

const NORMAL_KEYS: Record<string, KeyAction> = {
  j: 'down',
  k: 'up',
  x: 'close-tab',
  dd: 'close-tab',
  p: 'toggle-pin',
  i: 'insert',
  a: 'insert',
  '/': 'insert',
};

const STANDARD_ALT_KEYS: Record<string, KeyAction> = {
  w: 'close-tab',
  p: 'toggle-pin',
};

/**
 * Finds what a key press does in the given mode. `pending` is the first key of
 * an unfinished sequence, such as the first d of dd.
 *
 * Not listed here: cmdk handles the arrow keys, Enter, and Ctrl+J/K/N/P, and
 * the browser handles the Escape that closes the search.
 */
export function getKeyAction(mode: KeyMode, press: KeyPress, pending = ''): KeyAction | null {
  const action = findAction(mode, press, pending);
  // Holding a key down must not close a whole row of tabs.
  if (press.repeat && action !== 'down' && action !== 'up') return null;
  return action;
}

function findAction(mode: KeyMode, press: KeyPress, pending: string): KeyAction | null {
  const { key, altKey } = press;
  const otherModifier = press.ctrlKey || press.metaKey;

  switch (mode) {
    case 'insert':
      // Ctrl+[ is Vim's other Escape. The toolbar popup needs it, because
      // Firefox always closes that on Escape.
      return key === 'Escape' || (key === '[' && press.ctrlKey) ? 'normal' : null;
    case 'normal':
      if (altKey || otherModifier) return null;
      return NORMAL_KEYS[pending + key] ?? NORMAL_KEYS[key] ?? null;
    case 'standard':
      if (!altKey || otherModifier || press.shiftKey) return null;
      return STANDARD_ALT_KEYS[letterOf(press)] ?? null;
  }
}

/** On a Mac, Option+W types "∑", so the letter has to come from the key itself. */
function letterOf({ key, code }: KeyPress) {
  return /^[a-z]$/i.test(key) ? key.toLowerCase() : code.replace('Key', '').toLowerCase();
}
