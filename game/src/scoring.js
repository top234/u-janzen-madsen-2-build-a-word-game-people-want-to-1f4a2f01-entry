// WORDSHIFT scoring: letter values x length multiplier x streak x chain.
import { LETTER_VALUES, LENGTH_MULT, STAR_BANDS } from './config.js';

export function letterValue(ch) {
  return LETTER_VALUES[ch] ?? 1;
}

export function wordBase(word) {
  let sum = 0;
  for (const ch of word) sum += letterValue(ch);
  return sum;
}

// streak: consecutive scoring slides (1 = first word slide). chain: 1 = the
// slide itself, 2+ = words formed by falling letters afterwards.
export function scoreWord(word, streak = 1, chain = 1) {
  const base = wordBase(word);
  const lenMult = LENGTH_MULT[word.length] ?? 1;
  const streakMult = Math.max(1, Math.min(streak, 5));
  const chainMult = Math.max(1, chain);
  return Math.round(base * lenMult * streakMult * chainMult);
}

// Stars for a final score.
export function starsFor(score) {
  if (score >= STAR_BANDS[3]) return 3;
  if (score >= STAR_BANDS[2]) return 2;
  if (score >= STAR_BANDS[1]) return 1;
  return 0;
}
