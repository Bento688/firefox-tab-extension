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

test("'word matches in one piece only", () => {
  assert.deepEqual(search('gthb'), [3]);
  assert.deepEqual(search("'gthb"), []);
  assert.deepEqual(search("'git"), [3, 4, 2]);
});

test('^word matches at the start of the title or the URL', () => {
  assert.deepEqual(search('^git'), [3, 4]);
  assert.deepEqual(search('^mail'), [1]);
  assert.deepEqual(search('^youtube.com'), [5]);
  assert.deepEqual(search('^requests'), []);
});

test('!word hides the tabs that have it in one piece', () => {
  assert.deepEqual(search('git !pull'), [4, 2]);
  assert.deepEqual(search('!git'), [1, 5]);
  assert.deepEqual(search('!example.com'), [3, 4, 5]);
  assert.deepEqual(search('!^git'), [1, 2, 5]);
  assert.deepEqual(search("!'git"), [1, 5]);
  // A short form is too weak to hide a tab.
  assert.deepEqual(search('!gthb'), [1, 2, 3, 4, 5]);
});

test('a sign without a word does nothing yet', () => {
  for (const sign of ['!', "'", '^', '!^', "!'"]) {
    assert.deepEqual(search(sign), [1, 2, 3, 4, 5]);
    assert.deepEqual(search(`git ${sign}`), [3, 4, 2]);
  }
});

test('letters scattered over unrelated words do not match', () => {
  assert.equal(fuzzyMatch('doc', 'Digital clocks'), null);
  assert.equal(fuzzyMatch('git', 'Google Images of the Taj Mahal'), null);
  assert.equal(fuzzyMatch('ins', 'Browser extensions in the news'), null);
  assert.equal(fuzzyMatch('git', 'graphite'), null);
});

test('inside a word, only the whole term in one piece matches', () => {
  assert.deepEqual(fuzzyMatch('git', 'Digital clocks')?.indices, [2, 3, 4]);
  assert.equal(fuzzyMatch('gtl', 'Digital clocks'), null);
});

test('long and shortened words match', () => {
  assert.ok(fuzzyMatch('ghpr', 'GitHub - Pull requests'));
  assert.ok(fuzzyMatch('pullreq', 'GitHub - Pull requests'));
  assert.ok(fuzzyMatch('stackof', 'Stack Overflow'));
  assert.ok(fuzzyMatch('kbrnts', 'Kubernetes'));
  assert.ok(fuzzyMatch('ghextension', 'GitHub - My new browser extension'));
});

test('one piece ranks above the first letters of several words', () => {
  const score = (text: string) => fuzzyMatch('git', text)?.score ?? 0;
  assert.ok(score('Git') > score('Digital'));
  assert.ok(score('Digital') > score('Get into this'));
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
