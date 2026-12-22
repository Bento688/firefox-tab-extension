import { fuzzyMatch } from './fuzzy.ts';
import type { TabInfo } from './messages.ts';

export type SearchResult = {
  tab: TabInfo;
  titleIndices: Set<number>;
};

// A match in the title is what the user sees, so it wins over the same match in the URL.
const URL_WEIGHT = 0.8;

export function displayUrl(url: string) {
  return url.replace(/^https?:\/\/(www\.)?/, '');
}

/**
 * Every word of the query must match the title or the URL of a tab. Tabs with
 * equal scores keep the order they came in.
 */
export function searchTabs(tabs: TabInfo[], query: string): SearchResult[] {
  const terms = query.split(/\s+/).filter(Boolean);
  const results: (SearchResult & { score: number })[] = [];

  for (const tab of tabs) {
    const titleIndices = new Set<number>();
    let score = 0;
    let matchesAll = true;

    for (const term of terms) {
      const inTitle = fuzzyMatch(term, tab.title);
      // A perfect title match can't be beaten, so skip the longer URL.
      const inUrl = inTitle?.score === 1 ? null : fuzzyMatch(term, displayUrl(tab.url));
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
