import { exactMatch, fuzzyMatch, prefixMatch } from './fuzzy.ts';
import type { TabInfo } from './messages.ts';

type Searchable = Pick<TabInfo, 'title' | 'url'>;

export type SearchResult<T extends Searchable = TabInfo> = {
  tab: T;
  titleIndices: Set<number>;
};

// A match in the title is what the user sees, so it wins over the same match in the URL.
const URL_WEIGHT = 0.8;

export function displayUrl(url: string) {
  return url.replace(/^https?:\/\/(www\.)?/, '');
}

/** Reads the signs of fzf: 'word is exact, ^word is at the start, and !word must be absent. */
function parseTerm(word: string) {
  const exclude = word.startsWith('!');
  const rest = exclude ? word.slice(1) : word;
  if (rest.startsWith('^')) return { text: rest.slice(1), match: prefixMatch, exclude };
  if (rest.startsWith("'")) return { text: rest.slice(1), match: exactMatch, exclude };
  // A weak match must not hide a tab.
  return { text: rest, match: exclude ? exactMatch : fuzzyMatch, exclude };
}

/**
 * Every word of the query must match the title or the URL of a tab. Tabs with
 * equal scores keep the order they came in.
 */
export function searchTabs<T extends Searchable>(tabs: T[], query: string): SearchResult<T>[] {
  const terms = query
    .split(/\s+/)
    .map(parseTerm)
    // Also skips a sign that has no word yet.
    .filter(({ text }) => text);
  const results: (SearchResult<T> & { score: number })[] = [];

  for (const tab of tabs) {
    const titleIndices = new Set<number>();
    let score = 0;
    let matchesAll = true;

    for (const { text, match, exclude } of terms) {
      const inTitle = match(text, tab.title);
      // A perfect title match can't be beaten, so skip the longer URL.
      const inUrl = inTitle?.score === 1 ? null : match(text, displayUrl(tab.url));
      if (exclude) {
        if (!inTitle && !inUrl) continue;
        matchesAll = false;
        break;
      }
      if (!inTitle && !inUrl) {
        matchesAll = false;
        break;
      }
      inTitle?.indices.forEach((index) => titleIndices.add(index));
      score += Math.max(inTitle?.score ?? 0, (inUrl?.score ?? 0) * URL_WEIGHT);
    }

    if (matchesAll) results.push({ tab, titleIndices, score });
  }

  return results.sort((a, b) => b.score - a.score);
}
