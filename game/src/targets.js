// THE HUNT: three target words (4-6 letters) the player chases for +100 and +5s.
import { TARGET_COUNT } from './config.js';

function shuffle(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Pick `count` fresh targets: 4-6 letters, not in `exclude` (active targets
// or words already found this round).
export function pickTargets(wordList, rng, exclude, count = TARGET_COUNT) {
  const pool = shuffle(
    wordList.filter((w) => w.length >= 4 && w.length <= 6 && !exclude.has(w)),
    rng,
  );
  return pool.slice(0, count);
}

// Replace one found target with a fresh one (never a duplicate of an active
// target or a word already found this round).
export function replaceTarget(wordList, rng, active, foundSet) {
  const exclude = new Set([...active, ...foundSet]);
  const next = pickTargets(wordList, rng, exclude, 1);
  return next[0] ?? null;
}
