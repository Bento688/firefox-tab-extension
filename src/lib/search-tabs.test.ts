import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fuzzyMatch } from './fuzzy.ts';
import { searchTabs } from './search-tabs.ts';

const tabs = [
  { id: 1, title: 'Inbox - Mail', url: 'https://mail.example.com/inbox' },
  { id: 2, title: 'Digital clocks', url: 'https://clocks.example.com/' },
  { id: 3, title: 'GitHub - Pull requests', url: 'https://github.com/pulls' },
  { id: 4, title: 'Git documentation', url: 'https://git-scm.com/doc' },
  { id: 5, title: 'YouTube', url: 'https://www.youtube.com/' },
].map((tab) => ({ ...tab, pinned: false }));

const search = (query: string) => searchTabs(tabs, query).map(({ tab }) => tab.id);

test('an empty query keeps every tab in order', () => {
  assert.deepEqual(search(''), [1, 2, 3, 4, 5]);
  assert.deepEqual(search('   '), [1, 2, 3, 4, 5]);
});

test('word starts rank above matches inside a word, and ties keep their order', () => {
  assert.deepEqual(search('git'), [3, 4, 2]);
});

test('abbreviations and skipped letters match', () => {
  assert.deepEqual(search('gpr'), [3]);
  assert.equal(search('gthb')[0], 3);
  assert.equal(search('yt')[0], 5);
  assert.equal(search('ytb')[0], 5);
});

test('every word must match, in any order, in the title or the URL', () => {
  assert.deepEqual(search('doc git'), [4]);
  assert.equal(search('scm')[0], 4);
  assert.deepEqual(search('git zzz'), []);
});

test('letters scattered over unrelated words do not match', () => {
  assert.equal(fuzzyMatch('doc', 'Digital clocks'), null);
});

test('indices point at the matched letters', () => {
  assert.deepEqual(fuzzyMatch('pull', 'GitHub - Pull requests')?.indices, [9, 10, 11, 12]);
  assert.deepEqual(fuzzyMatch('gpr', 'GitHub - Pull requests')?.indices, [0, 9, 14]);
});

test('odd input does not throw', () => {
  assert.equal(fuzzyMatch('a', ''), null);
  assert.equal(fuzzyMatch('longer than text', 'text'), null);
  assert.deepEqual(fuzzyMatch('日本', '新しい日本語')?.indices, [3, 4]);
  assert.doesNotThrow(() => fuzzyMatch('(.*', 'a (.* b İ 😀'));
});
