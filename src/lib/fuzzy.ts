export type FuzzyMatch = {
  // 0 to 1. 1 means the letters are in one piece, at the start of a word.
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

// Points for a letter, by where it is compared to the letter before it.
const NEXT_LETTER = 1;
const NEXT_WORD_START = 0.9;
const SKIPS_LETTERS = 0.5;
// Long titles have a word for almost every letter, so this must cost something.
const SKIPS_WORDS = -0.2;

// How many letters can be left out in a row inside a word, as in "gthb".
const MAX_SKIPPED_LETTERS = 3;
const MIN_SCORE = 0.6;
// Below a match at the start of a word, but above the first letters of several words.
const INSIDE_WORD_SCORE = 0.95;
// Some URLs (data:, search results) are very long, and their tail is noise.
const MAX_TEXT_LENGTH = 300;

const WORD_CHAR = /[\p{L}\p{N}]/u;

/** Finds the T in YouTube. */
function startsWordPart(text: string, index: number) {
  const current = text.charAt(index);
  const previous = text.charAt(index - 1);
  return (
    WORD_CHAR.test(previous) &&
    previous !== previous.toUpperCase() &&
    current !== current.toLowerCase()
  );
}

function better(a: Placement | undefined, b: Placement | undefined) {
  if (!a || !b) return a ?? b;
  return b.score > a.score ? b : a;
}

/**
 * Finds the letters of `term` in `text`, in order, and returns the placement
 * with the best score. The first letter must start a word, unless the whole
 * term is in the text in one piece.
 */
export function fuzzyMatch(term: string, text: string): FuzzyMatch | null {
  const haystack = text.slice(0, MAX_TEXT_LENGTH);
  if (!term || term.length > haystack.length) return null;

  const placed = placeLetters(toLetters(term), toLetters(haystack), haystack);
  if (placed && placed.score >= INSIDE_WORD_SCORE) return placed;

  return exactMatch(term, text) ?? (placed && placed.score >= MIN_SCORE ? placed : null);
}

/** Finds `term` in one piece, at the start of a word if possible. */
export function exactMatch(term: string, text: string): FuzzyMatch | null {
  const needle = toLetters(term);
  const letters = toLetters(text.slice(0, MAX_TEXT_LENGTH));
  let inside: FuzzyMatch | null = null;

  for (let start = 0; start + needle.length <= letters.length; start++) {
    if (!needle.every((letter, i) => letters[start + i] === letter)) continue;
    const indices = needle.map((_, i) => start + i);
    if (!WORD_CHAR.test(letters[start - 1] ?? '')) return { score: 1, indices };
    inside ??= { score: INSIDE_WORD_SCORE, indices };
  }
  return inside;
}

/** Finds `term` at the very start of `text`. */
export function prefixMatch(term: string, text: string): FuzzyMatch | null {
  return exactMatch(term, text.slice(0, term.length));
}

// Letter by letter, because some letters get longer in lower case.
const toLetters = (text: string) =>
  Array.from({ length: text.length }, (_, i) => text.charAt(i).toLowerCase());

function placeLetters(needle: string[], letters: string[], haystack: string): FuzzyMatch | null {
  const isWordChar = letters.map((letter) => WORD_CHAR.test(letter));
  const wordStarts = isWordChar.map((isChar, index) => isChar && !isWordChar[index - 1]);
  const partStarts = letters.map((_, index) => startsWordPart(haystack, index));

  // placements[j]: the best way to match so far with the last letter at j.
  let placements: (Placement | undefined)[] = [];

  for (const [i, letter] of needle.entries()) {
    const next: (Placement | undefined)[] = [];
    // The best placement that ends in this word, in the word before it, and before that.
    let inWord: Placement | undefined;
    let inPreviousWord: Placement | undefined;
    let furtherBack: Placement | undefined;

    for (let index = 0; index < letters.length; index++) {
      if (wordStarts[index]) {
        furtherBack = better(furtherBack, inPreviousWord);
        inPreviousWord = inWord;
        inWord = undefined;
      }
      const isStart = wordStarts[index] || partStarts[index];

      if (letters[index] === letter) {
        const placeAfter = (
          previous: Placement | undefined,
          points: number,
        ): Placement | undefined =>
          previous && { index, score: previous.score + points, previous };

        if (i === 0) {
          if (isStart) next[index] = { index, score: 1 };
        } else {
          let best = placeAfter(placements[index - 1], NEXT_LETTER);
          if (isStart) {
            best = better(best, placeAfter(better(inPreviousWord, inWord), NEXT_WORD_START));
            best = better(best, placeAfter(furtherBack, SKIPS_WORDS));
          } else {
            for (let skipped = 1; skipped <= MAX_SKIPPED_LETTERS; skipped++) {
              // Only inside a word: a space is not a letter to leave out.
              if (!isWordChar[index - skipped]) break;
              best = better(best, placeAfter(placements[index - skipped - 1], SKIPS_LETTERS));
            }
          }
          next[index] = best;
        }
      }

      inWord = better(inWord, placements[index]);
    }

    if (next.length === 0) return null;
    placements = next;
  }

  const best = placements.reduce(better, undefined);
  if (!best) return null;

  const indices: number[] = [];
  for (let at: Placement | undefined = best; at; at = at.previous) {
    indices.unshift(at.index);
  }
  return { score: best.score / needle.length, indices };
}
