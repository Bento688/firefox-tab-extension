// Vim's normal mode for a single line of text, plus the commands for the tab
// list. The letters x and p act on tabs, so they don't delete or paste text, and
// a space opens the tab instead of moving the cursor.

export type Line = { text: string; cursor: number };

type Operator = 'd' | 'c';

// f, F, t, and T carry the letter they look for, such as "fa".
type Motion = string;

type Target =
  | { type: 'motion'; motion: Motion; count: number }
  | { type: 'word'; around: boolean; big: boolean }
  | { type: 'line' };

export type LineCommand =
  | { type: 'motion'; motion: Motion; count: number }
  | { type: 'operator'; operator: Operator; target: Target }
  | { type: 'replace'; letter: string; count: number }
  | { type: 'insert'; key: 'i' | 'I' | 'a' | 'A' }
  | { type: 'undo' };

export type TabCommand =
  | { type: 'down' | 'up'; count: number }
  // `row` starts at 1. Without it, the command goes to the first or last tab.
  | { type: 'first' | 'last'; row?: number }
  | { type: 'open-tab' }
  | { type: 'close-tab' }
  | { type: 'reopen-tab' }
  | { type: 'toggle-pin' };

export type PageCommand = { type: 'help' | 'settings' | 'quit' };

export type ResizeCommand = { type: 'grow' | 'shrink' | 'reset-size' };

export type VimCommand = LineCommand | TabCommand | PageCommand | ResizeCommand;

const SHORTHANDS: Record<string, string> = { D: 'd$', C: 'c$', S: 'cc', s: 'cl', '/': 'A' };

/**
 * Reads the keys typed so far. Returns 'incomplete' when more keys can follow,
 * and null when no command starts with them.
 */
export function parseKeys(keys: string): VimCommand | 'incomplete' | null {
  const { count, rest } = splitCount(keys);
  if (!rest) return 'incomplete';

  const command = SHORTHANDS[rest] ?? rest;
  switch (command) {
    case 'j':
      return { type: 'down', count: count ?? 1 };
    case 'k':
      return { type: 'up', count: count ?? 1 };
    case 'g':
      return 'incomplete';
    case 'g?':
      return { type: 'help' };
    case 'gs':
      return { type: 'settings' };
    case 'q':
      return { type: 'quit' };
    case 'gg':
      return { type: 'first', row: count };
    case 'G':
      return { type: 'last', row: count };
    case ' ':
      return { type: 'open-tab' };
    case 'x':
      return { type: 'close-tab' };
    case 'X':
      return { type: 'reopen-tab' };
    case 'p':
      return { type: 'toggle-pin' };
    case 'u':
      return { type: 'undo' };
    case '+':
      return { type: 'grow' };
    case '-':
      return { type: 'shrink' };
    case '=':
      return { type: 'reset-size' };
    case 'i':
    case 'I':
    case 'a':
    case 'A':
      return { type: 'insert', key: command };
    case 'r':
      return 'incomplete';
  }

  const first = command.charAt(0);
  if (first === 'r') return { type: 'replace', letter: command.slice(1), count: count ?? 1 };
  if (first === 'd' || first === 'c') {
    const target = parseTarget(first, command.slice(1), count ?? 1);
    return target && target !== 'incomplete'
      ? { type: 'operator', operator: first, target }
      : target;
  }
  return parseMotion(command, count ?? 1);
}

function splitCount(keys: string) {
  // A count can't start with 0, because 0 goes to the start of the line.
  const digits = /^[1-9]\d*/.exec(keys)?.[0] ?? '';
  return {
    count: digits ? Math.min(Number(digits), 999) : undefined,
    rest: keys.slice(digits.length),
  };
}

function parseTarget(operator: Operator, keys: string, outerCount: number) {
  const { count = 1, rest } = splitCount(keys);
  if (!rest || rest === 'i' || rest === 'a') return 'incomplete';
  if (rest === operator) return { type: 'line' } as const;
  if (/^[ia][wW]$/.test(rest)) {
    return { type: 'word', around: rest[0] === 'a', big: rest[1] === 'W' } as const;
  }
  return parseMotion(rest, outerCount * count);
}

function parseMotion(keys: string, count: number) {
  if (/^[fFtT]$/.test(keys)) return 'incomplete';
  if (!/^([hl 0^$wbeWBE]|[fFtT].)$/u.test(keys)) return null;
  return { type: 'motion', motion: keys, count } as const;
}

/** Keeps the cursor on a letter. In normal mode it can't sit after the last one. */
export function clampCursor({ text, cursor }: Line): Line {
  return { text, cursor: Math.max(0, Math.min(cursor, text.length - 1)) };
}

export function moveCursor(line: Line, motion: Motion, count: number): Line {
  const end = findMotionEnd(line, motion, count);
  return end ? clampCursor({ text: line.text, cursor: end.index }) : line;
}

/** Where typing starts after i, I, a, or A. */
export function insertPosition({ text, cursor }: Line, key: 'i' | 'I' | 'a' | 'A') {
  switch (key) {
    case 'i':
      return cursor;
    case 'I':
      return firstNonBlank(text);
    case 'a':
      return Math.min(cursor + 1, text.length);
    case 'A':
      return text.length;
  }
}

/** Removes the text that an operator covers. Returns null when there is no such text. */
export function deleteTarget(line: Line, operator: Operator, target: Target): Line | null {
  const range = findRange(line, operator, target);
  return range && deleteRange(line, ...range);
}

export function deleteRange({ text }: Line, start: number, end: number): Line {
  return { text: text.slice(0, start) + text.slice(end), cursor: start };
}

export function replaceLetters({ text, cursor }: Line, letter: string, count: number): Line | null {
  if (cursor + count > text.length) return null;
  return {
    text: text.slice(0, cursor) + letter.repeat(count) + text.slice(cursor + count),
    cursor: cursor + count - 1,
  };
}

function findRange(line: Line, operator: Operator, target: Target): [number, number] | null {
  const { text, cursor } = line;
  if (target.type === 'line') return [0, text.length];
  if (target.type === 'word') return text ? findWord(line, target) : null;

  const { motion } = target;
  if (operator === 'c' && /^w$/i.test(motion) && kindOf(text, cursor) !== 'blank') {
    // Vim's exception: cw stops at the end of the word and keeps the space after it.
    const big = motion === 'W';
    let end = wordEnd(text, cursor, big);
    for (let i = 1; i < target.count; i++) end = nextWordEnd(text, end, big);
    return [cursor, end + 1];
  }

  const end = findMotionEnd(line, motion, target.count);
  if (!end) return null;
  const range: [number, number] =
    end.index < cursor ? [end.index, cursor] : [cursor, end.index + (end.inclusive ? 1 : 0)];
  return range[0] === range[1] ? null : range;
}

function findMotionEnd({ text, cursor }: Line, motion: Motion, count: number) {
  const repeat = (step: (index: number) => number) => {
    let index = cursor;
    for (let i = 0; i < count; i++) index = step(index);
    return index;
  };
  const big = motion === motion.toUpperCase();

  switch (motion) {
    case 'h':
      return { index: Math.max(0, cursor - count), inclusive: false };
    case 'l':
    case ' ':
      return { index: Math.min(text.length, cursor + count), inclusive: false };
    case '0':
      return { index: 0, inclusive: false };
    case '^':
      return { index: firstNonBlank(text), inclusive: false };
    case '$':
      return { index: text.length, inclusive: false };
    case 'w':
    case 'W':
      return { index: repeat((i) => nextWordStart(text, i, big)), inclusive: false };
    case 'b':
    case 'B':
      return { index: repeat((i) => wordStartBefore(text, i, big)), inclusive: false };
    case 'e':
    case 'E':
      return text ? { index: repeat((i) => nextWordEnd(text, i, big)), inclusive: true } : null;
  }

  const letter = motion.slice(1);
  const forward = motion[0] === 'f' || motion[0] === 't';
  let index = cursor;
  for (let i = 0; i < count; i++) {
    if (!forward && index === 0) return null;
    index = forward ? text.indexOf(letter, index + 1) : text.lastIndexOf(letter, index - 1);
    if (index < 0) return null;
  }
  if (motion[0] === 't') index--;
  if (motion[0] === 'T') index += letter.length;
  return { index, inclusive: forward };
}

function firstNonBlank(text: string) {
  const index = text.search(/\S/);
  return index < 0 ? 0 : index;
}

/** Vim sees a run of letters and a run of symbols as separate words, unless `big`. */
function kindOf(text: string, index: number, big = false) {
  const letter = text.charAt(index);
  if (!letter || /\s/.test(letter)) return 'blank';
  return big || /[\p{L}\p{N}_]/u.test(letter) ? 'word' : 'symbol';
}

function nextWordStart(text: string, index: number, big: boolean) {
  const kind = kindOf(text, index, big);
  let i = index;
  if (kind !== 'blank') while (i < text.length && kindOf(text, i, big) === kind) i++;
  while (i < text.length && kindOf(text, i, big) === 'blank') i++;
  return i;
}

export function wordStartBefore(text: string, index: number, big = false) {
  let i = index;
  while (i > 0 && kindOf(text, i - 1, big) === 'blank') i--;
  const kind = kindOf(text, i - 1, big);
  while (i > 0 && kindOf(text, i - 1, big) === kind) i--;
  return i;
}

function wordEnd(text: string, index: number, big: boolean) {
  const kind = kindOf(text, index, big);
  let i = index;
  while (i + 1 < text.length && kindOf(text, i + 1, big) === kind) i++;
  return i;
}

function nextWordEnd(text: string, index: number, big: boolean) {
  let i = index + 1;
  while (i < text.length && kindOf(text, i, big) === 'blank') i++;
  return i < text.length ? wordEnd(text, i, big) : text.length - 1;
}

function findWord(
  { text, cursor }: Line,
  { around, big }: { around: boolean; big: boolean },
): [number, number] {
  const kind = kindOf(text, cursor, big);
  let start = cursor;
  while (start > 0 && kindOf(text, start - 1, big) === kind) start--;
  let end = wordEnd(text, cursor, big) + 1;

  if (around && kind === 'blank') {
    end = end < text.length ? wordEnd(text, end, big) + 1 : end;
  } else if (around) {
    const wordEndIndex = end;
    while (end < text.length && kindOf(text, end, big) === 'blank') end++;
    // Without a space after the word, take the one before it.
    if (end === wordEndIndex) while (start > 0 && kindOf(text, start - 1, big) === 'blank') start--;
  }
  return [start, end];
}
