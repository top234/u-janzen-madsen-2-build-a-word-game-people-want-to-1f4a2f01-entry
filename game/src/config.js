// Slipwords tuning: one place holds every number the rules use, so the
// board, the scoring and the shots all agree on them.
export const GRID = 5;
export const ROUND_SECONDS = 90;
export const MIN_WORD = 3;
export const MAX_WORD = 6;

// Letter values, in the spirit of classic tile games: common letters are
// cheap, rare letters pay.
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8,
  K: 5, L: 1, M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1,
  U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

// Longer words pay more per letter: a 3-letter word pays its face value,
// a 6-letter word pays three times it.
export const LENGTH_MULT = { 3: 1, 4: 1.5, 5: 2, 6: 3 };

// A chain (words found again from the falling refill) multiplies the
// points of that step: chain 1 pays x1, chain 2 pays x2, and so on.
export const MAX_CHAIN_STEPS = 24;

// How far a pointer must travel before a drag counts as a slide.
export const DRAG_MIN_PX = 28;
