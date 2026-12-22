import assert from 'node:assert/strict';
import { test } from 'node:test';

import { getKeyAction } from './keymap.ts';

const press = (key: string, extra = {}) => ({
  key,
  code: '',
  altKey: false,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  repeat: false,
  ...extra,
});

test('insert mode only reacts to Escape and Ctrl+[', () => {
  assert.equal(getKeyAction('insert', press('Escape')), 'normal');
  assert.equal(getKeyAction('insert', press('[', { ctrlKey: true })), 'normal');
  assert.equal(getKeyAction('insert', press('[')), null);
  for (const key of ['j', 'k', 'x', 'd', 'p', 'i', '/']) {
    assert.equal(getKeyAction('insert', press(key)), null);
  }
});

test('normal mode keys', () => {
  assert.equal(getKeyAction('normal', press('j')), 'down');
  assert.equal(getKeyAction('normal', press('k')), 'up');
  assert.equal(getKeyAction('normal', press('x')), 'close-tab');
  assert.equal(getKeyAction('normal', press('p')), 'toggle-pin');
  assert.equal(getKeyAction('normal', press('i')), 'insert');
  assert.equal(getKeyAction('normal', press('Escape')), null);
  assert.equal(getKeyAction('normal', press('z')), null);
});

test('dd needs both presses, and another key breaks the sequence', () => {
  assert.equal(getKeyAction('normal', press('d')), null);
  assert.equal(getKeyAction('normal', press('d'), 'd'), 'close-tab');
  assert.equal(getKeyAction('normal', press('j'), 'd'), 'down');
});

test('normal mode leaves browser and cmdk shortcuts alone', () => {
  assert.equal(getKeyAction('normal', press('p', { ctrlKey: true })), null);
  assert.equal(getKeyAction('normal', press('x', { metaKey: true })), null);
  assert.equal(getKeyAction('normal', press('x', { altKey: true })), null);
});

test('standard mode needs Alt, also when the Mac types a symbol', () => {
  assert.equal(getKeyAction('standard', press('w')), null);
  assert.equal(getKeyAction('standard', press('Escape')), null);
  assert.equal(getKeyAction('standard', press('w', { altKey: true, code: 'KeyW' })), 'close-tab');
  assert.equal(getKeyAction('standard', press('∑', { altKey: true, code: 'KeyW' })), 'close-tab');
  assert.equal(getKeyAction('standard', press('π', { altKey: true, code: 'KeyP' })), 'toggle-pin');
  assert.equal(getKeyAction('standard', press('w', { altKey: true, ctrlKey: true })), null);
});

test('holding a key only repeats movement', () => {
  assert.equal(getKeyAction('normal', press('j', { repeat: true })), 'down');
  assert.equal(getKeyAction('normal', press('x', { repeat: true })), null);
  assert.equal(getKeyAction('normal', press('d', { repeat: true }), 'd'), null);
  assert.equal(getKeyAction('standard', press('w', { altKey: true, repeat: true })), null);
});
