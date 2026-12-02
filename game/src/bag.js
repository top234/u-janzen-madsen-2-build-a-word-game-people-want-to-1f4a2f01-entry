// The letter bag: a seeded random source and a weighted draw, so the
// board is fair, vowels are plentiful, and any seed replays the same game.

// mulberry32: a small seeded generator; the same seed always deals the
// same letters, which is what makes the screenshots reproducible.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Weighted by how often each letter appears in everyday English words:
// vowels and the workhorse consonants dominate, rare letters are scarce.
const WEIGHTS = {
  E: 12, A: 9, I: 9, O: 8, N: 6, R: 6, T: 6,
  L: 4, S: 4, U: 4, D: 4, G: 3,
  B: 2, C: 2, M: 2, P: 2, F: 2, H: 2, V: 2, W: 2, Y: 2,
  K: 1, J: 1, X: 1, Q: 1, Z: 1,
};

const BAG = Object.entries(WEIGHTS).flatMap(([letter, count]) => Array(count).fill(letter));

export function drawLetter(rng) {
  return BAG[Math.floor(rng() * BAG.length)];
}

// A seed from the page URL (?seed=7) or from the clock when none is given.
export function seedFromUrl() {
  const raw = new URLSearchParams(window.location.search).get('seed');
  const parsed = raw === null ? NaN : Number.parseInt(raw, 10);
  if (Number.isFinite(parsed)) return parsed >>> 0;
  return (Date.now() % 2147483647) >>> 0;
}
