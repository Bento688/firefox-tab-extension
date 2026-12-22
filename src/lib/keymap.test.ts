import assert from 'node:assert/strict';
import { test } from 'node:test';

import { getInsertAction, getStandardAction, isJk } from './keymap.ts';

const press = (key: string, extra = {}) => ({
  key,
  code: '',
  altKey: false,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  ...extra,
});

test('insert mode leaves plain letters to the search', () => {
  for (const key of ['j', 'x', 'd', 'p', 'i', '/', '[', 'w', 'u', 'Enter']) {
    assert.equal(getInsertAction(press(key)), null);
  }
});

test('insert mode keys', () => {
  assert.equal(getInsertAction(press('Escape')), 'leave-insert');
  assert.equal(getInsertAction(press('[', { ctrlKey: true })), 'leave-insert');
  assert.equal(getInsertAction(press('w', { ctrlKey: true })), 'delete-word');
  assert.equal(getInsertAction(press('u', { ctrlKey: true })), 'delete-all');
  assert.equal(getInsertAction(press('w', { metaKey: true })), null);
});

test('jk counts only when typed quickly', () => {
  const at = (key: string, timeStamp: number, extra = {}) => ({ ...press(key, extra), timeStamp });

  assert.equal(isJk(at('j', 1000), at('k', 1100)), true);
  assert.equal(isJk(at('j', 1000), at('k', 1300)), true);
  assert.equal(isJk(at('j', 1000), at('k', 1301)), false);
  assert.equal(isJk(at('k', 1000), at('j', 1100)), false);
  assert.equal(isJk(null, at('k', 1100)), false);
  assert.equal(isJk(at('j', 1000, { ctrlKey: true }), at('k', 1100)), false);
  assert.equal(isJk(at('j', 1000), at('k', 1100, { ctrlKey: true })), false);
});

test('standard mode needs Alt, also when the Mac types a symbol', () => {
  assert.equal(getStandardAction(press('w')), null);
  assert.equal(getStandardAction(press('Escape')), null);
  assert.equal(getStandardAction(press('w', { altKey: true, code: 'KeyW' })), 'close-tab');
  assert.equal(getStandardAction(press('∑', { altKey: true, code: 'KeyW' })), 'close-tab');
  assert.equal(
    getStandardAction(press('W', { altKey: true, shiftKey: true, code: 'KeyW' })),
    'reopen-tab',
  );
  assert.equal(getStandardAction(press('P', { altKey: true, shiftKey: true, code: 'KeyP' })), null);
  assert.equal(getStandardAction(press('π', { altKey: true, code: 'KeyP' })), 'toggle-pin');
  assert.equal(getStandardAction(press('w', { altKey: true, ctrlKey: true })), null);
});
