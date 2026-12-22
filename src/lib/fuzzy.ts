export type FuzzyMatch = {
  // 0 to 1. 1 means every letter starts a word or follows the letter before it.
  score: number;
  // Positions of the matched letters in the text, used for highlighting.
  indices: number[];
};

// One way to place the letters matched so far. `previous` links back to the
// placement of the letter before, so the positions can be read out at the end.
type Placement = {
  index: number;
  score: number;
  previous?: Placement;
};

const MIN_SCORE = 0.5;
// Some URLs (data:, search results) are very long, and their tail is noise.
const MAX_TEXT_LENGTH = 300;

const WORD_CHAR = /[\p{L}\p{N}]/u;

function startsWord(text: string, index: number) {
  const current = text.charAt(index);
  if (!WORD_CHAR.test(current)) return false;
  const previous = text.charAt(index - 1);
  if (!WORD_CHAR.test(previous)) return true;
  // camelCase, such as the T in YouTube
  return previous !== previous.toUpperCase() && current !== current.toLowerCase();
}

function better(a: Placement | undefined, b: Placement | undefined) {
  if (!a || !b) return a ?? b;
  return b.score > a.score ? b : a;
}

/**
 * Finds the letters of `term` in `text`, in order, and returns the placement
 * with the best score. Each letter must follow the one before it (1 point),
 * start a word (1 point), or sit later in the same word (0.3 points).
 */
export function fuzzyMatch(term: string, text: string): FuzzyMatch | null {
  const haystack = text.slice(0, MAX_TEXT_LENGTH);
  if (!term || term.length > haystack.length) return null;

  const wordStarts = Array.from({ length: haystack.length }, (_, index) => startsWord(haystack, index));

  // placements[j]: the best way to match so far with the last letter at j.
  let placements: (Placement | undefined)[] = [];

  for (let i = 0; i < term.length; i++) {
    const letter = term.charAt(i).toLowerCase();
    const next: (Placement | undefined)[] = [];
    let bestBefore: Placement | undefined;
    let bestInWord: Placement | undefined;

    for (let index = 0; index < haystack.length; index++) {
      const wordStart = wordStarts[index];
      if (wordStart) bestInWord = undefined;

      if (haystack.charAt(index).toLowerCase() === letter) {
        const placeAfter = (previous: Placement | undefined, points: number) =>
          previous && { index, score: previous.score + points, previous };

        if (i === 0) {
          next[index] = { index, score: wordStart ? 1 : 0.5 };
        } else {
          next[index] = better(
            placeAfter(placements[index - 1], 1),
            wordStart ? placeAfter(bestBefore, 1) : placeAfter(bestInWord, 0.3),
          );
        }
      }

      bestBefore = better(bestBefore, placements[index]);
      bestInWord = better(bestInWord, placements[index]);
    }

    if (next.length === 0) return null;
    placements = next;
  }

  const best = placements.reduce(better, undefined);
  if (!best) return null;

  const score = best.score / term.length;
  if (score < MIN_SCORE) return null;

  const indices: number[] = [];
  for (let at: Placement | undefined = best; at; at = at.previous) {
    indices.unshift(at.index);
  }
  return { score, indices };
}
