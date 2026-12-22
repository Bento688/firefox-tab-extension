import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  clampCursor,
  deleteTarget,
  insertPosition,
  type Line,
  moveCursor,
  parseKeys,
  replaceLetters,
} from './vim.ts';

/** Runs keys on a line. The | marks the cursor, which sits on the letter after it. */
function run(marked: string, keys: string) {
  const line: Line = { text: marked.replace('|', ''), cursor: marked.indexOf('|') };
  const show = ({ text, cursor }: Line) => `${text.slice(0, cursor)}|${text.slice(cursor)}`;

  const command = parseKeys(keys);
  assert.ok(command && command !== 'incomplete', `${keys} is not a command`);
  switch (command.type) {
    case 'motion':
      return show(moveCursor(line, command.motion, command.count));
    case 'operator': {
      const next = deleteTarget(line, command.operator, command.target) ?? line;
      return show(command.operator === 'd' ? clampCursor(next) : next);
    }
    case 'replace':
      return show(replaceLetters(line, command.letter, command.count) ?? line);
    case 'insert':
      return show({ ...line, cursor: insertPosition(line, command.key) });
    default:
      return command;
  }
}

const cases = (list: [before: string, keys: string, after: string][]) => {
  for (const [before, keys, after] of list) {
    assert.equal(run(before, keys), after, `${keys} on "${before}"`);
  }
};

test('motions', () => {
  cases([
    ['one t|wo', 'h', 'one |two'],
    ['|one', 'h', '|one'],
    ['on|e', 'l', 'on|e'],
    ['|one two', '3l', 'one| two'],
    ['  one t|wo', '0', '|  one two'],
    ['  one t|wo', '^', '  |one two'],
    ['|one two', '$', 'one tw|o'],
    ['|one two three', 'w', 'one |two three'],
    ['|one two three', '2w', 'one two |three'],
    ['one |two', 'w', 'one tw|o'],
    ['|git-hub.com x', 'w', 'git|-hub.com x'],
    ['|git-hub.com x', 'W', 'git-hub.com |x'],
    ['one two| three', 'b', 'one |two three'],
    ['a git-hub.co|m', 'B', 'a |git-hub.com'],
    ['|one two', 'e', 'on|e two'],
    ['on|e two', 'e', 'one tw|o'],
    ['|one two', 'fw', 'one t|wo'],
    ['|one two', 'tw', 'one |two'],
    ['one tw|o', 'Fn', 'o|ne two'],
    ['one tw|o', 'Tn', 'on|e two'],
    ['|one two', 'fz', '|one two'],
    ['|', 'e', '|'],
    ['|', 'w', '|'],
  ]);
});

test('delete', () => {
  cases([
    ['one t|wo', 'dd', '|'],
    ['|one two', 'dw', '|two'],
    ['one |two', 'dw', 'one| '],
    ['|one two three', 'd2w', '|three'],
    ['|one two three', '2dw', '|three'],
    ['one two| three', 'db', 'one | three'],
    ['|one two', 'de', '| two'],
    ['one |two three', 'D', 'one| '],
    ['one |two three', 'd0', '|two three'],
    ['one t|wo three', 'diw', 'one | three'],
    ['one t|wo three', 'daw', 'one |three'],
    ['one t|wo', 'daw', 'on|e'],
    ['|one two', 'dft', '|wo'],
    ['|one two', 'dtt', '|two'],
    ['|one', 'dl', '|ne'],
    ['|one', 'dh', '|one'],
    ['|', 'dd', '|'],
    ['|', 'diw', '|'],
  ]);
});

test('change', () => {
  cases([
    ['one t|wo', 'cc', '|'],
    ['one t|wo', 'S', '|'],
    ['|one two', 'cw', '| two'],
    ['on|e two', 'cw', 'on| two'],
    ['|one two three', 'c2w', '| three'],
    ['one |two', 'C', 'one |'],
    ['one t|wo three', 'ciw', 'one | three'],
    ['|one', 's', '|ne'],
    ['|one', 'rx', '|xne'],
    ['|one', '5rx', '|one'],
  ]);
});

test('insert', () => {
  cases([
    ['  one t|wo', 'i', '  one t|wo'],
    ['  one t|wo', 'I', '  |one two'],
    ['one t|wo', 'a', 'one tw|o'],
    ['|one two', 'A', 'one two|'],
    ['|one two', '/', 'one two|'],
    ['|', 'a', '|'],
  ]);
});

test('tab and window commands', () => {
  assert.deepEqual(parseKeys('j'), { type: 'down', count: 1 });
  assert.deepEqual(parseKeys('12k'), { type: 'up', count: 12 });
  assert.deepEqual(parseKeys('gg'), { type: 'first', row: undefined });
  assert.deepEqual(parseKeys('3G'), { type: 'last', row: 3 });
  assert.deepEqual(parseKeys(' '), { type: 'open-tab' });
  assert.deepEqual(parseKeys('q'), { type: 'quit' });
  assert.deepEqual(parseKeys('x'), { type: 'close-tab' });
  assert.deepEqual(parseKeys('X'), { type: 'reopen-tab' });
  assert.deepEqual(parseKeys('p'), { type: 'toggle-pin' });
  assert.deepEqual(parseKeys('g?'), { type: 'help' });
  assert.deepEqual(parseKeys('gs'), { type: 'settings' });
  assert.deepEqual(parseKeys('+'), { type: 'grow' });
  assert.deepEqual(parseKeys('-'), { type: 'shrink' });
  assert.deepEqual(parseKeys('='), { type: 'reset-size' });
});

test('unfinished and unknown keys', () => {
  for (const keys of ['2', 'd', 'd2', 'c', 'di', 'ca', 'f', 'dt', 'g', 'r']) {
    assert.equal(parseKeys(keys), 'incomplete', keys);
  }
  for (const keys of ['z', 'dz', 'dc', 'cd', 'gx', 'dp', 'dj', 'dix', '2z']) {
    assert.equal(parseKeys(keys), null, keys);
  }
});
