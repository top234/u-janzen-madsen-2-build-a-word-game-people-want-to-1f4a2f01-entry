// WORDSHIFT tuning — every number that shapes the game lives here.
export const SIZE = 6;               // 6x6 board: 6-letter words really fit
export const ROUND_SECONDS = 120;    // 2:00 per round
export const MIN_WORD = 3;
export const MAX_WORD = 6;
export const TARGET_COUNT = 3;       // how many hunt targets are shown
export const TARGET_BONUS = 100;     // points for spelling a target
export const TARGET_TIME_BONUS = 5;  // extra seconds for spelling a target
export const MAX_CHAIN = 24;         // gravity-chain safety cap
export const MAX_STREAK_MULT = 5;    // streak multiplier caps at x5

// Scrabble-style letter values (shown small on every tile).
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};

// Length multiplier: longer words pay much more.
export const LENGTH_MULT = { 3: 1, 4: 1.5, 5: 2, 6: 3 };

// Star bands for the end screen (tuned after playtest).
export const STAR_BANDS = { 1: 400, 2: 900, 3: 1600 };

// Weighted letter bag for fresh tiles (common letters appear more often).
export const LETTER_BAG =
  'EEEEEEEEEEEE' + 'AAAAAAAAA' + 'IIIIIIIII' + 'OOOOOOOO' +
  'NNNNNN' + 'RRRRRR' + 'TTTTTT' + 'LLLL' + 'SSSS' + 'UUUU' + 'DDDD' +
  'GGG' + 'BB' + 'CC' + 'MM' + 'PP' + 'FF' + 'HH' + 'VV' + 'WW' + 'YY' +
  'K' + 'J' + 'X' + 'Q' + 'Z';

// Seeded RNG (mulberry32) so ?shot=&seed= renders are deterministic.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickLetter(rng) {
  return LETTER_BAG[Math.floor(rng() * LETTER_BAG.length)];
}
