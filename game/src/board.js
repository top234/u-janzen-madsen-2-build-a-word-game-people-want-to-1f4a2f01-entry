// WORDSHIFT board: sliding, word scanning and gravity. Pure logic — no DOM,
// so the playtest can import it in Node.
import { SIZE, MIN_WORD, MAX_WORD, pickLetter } from './config.js';

export function emptyGrid() {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill('A'));
}

export function createGrid(rng) {
  const g = emptyGrid();
  for (let r = 0; r < SIZE; r++)
    for (let c = 0; c < SIZE; c++) g[r][c] = pickLetter(rng);
  return g;
}

export function cloneGrid(g) {
  return g.map((row) => row.slice());
}

// Slide one row left (-1) or right (+1), wrapping around. Returns a new grid.
export function slideRow(g, row, dir) {
  const out = cloneGrid(g);
  const src = g[row];
  for (let c = 0; c < SIZE; c++) {
    out[row][c] = src[(c - dir + SIZE * 2) % SIZE];
  }
  return out;
}

// Slide one column up (-1) or down (+1), wrapping around. Returns a new grid.
export function slideCol(g, col, dir) {
  const out = cloneGrid(g);
  for (let r = 0; r < SIZE; r++) {
    out[r][col] = g[(r - dir + SIZE * 2) % SIZE][col];
  }
  return out;
}

// Scan every row and column for dictionary words (longest match wins at each
// start cell). Returns [{ word, cells: [[r,c]...], dir: 'row'|'col' }].
export function findWords(g, wordSet) {
  const found = [];
  const seen = new Set();
  const scan = (line, cells, dir) => {
    const s = line.join('');
    let i = 0;
    while (i <= SIZE - MIN_WORD) {
      let matched = null;
      for (let len = Math.min(MAX_WORD, SIZE - i); len >= MIN_WORD; len--) {
        const w = s.slice(i, i + len);
        if (wordSet.has(w)) { matched = w; break; }
      }
      if (matched) {
        const wordCells = cells.slice(i, i + matched.length);
        const key = matched + '@' + wordCells.map(([r, c]) => r + ',' + c).join(';');
        if (!seen.has(key)) {
          seen.add(key);
          found.push({ word: matched, cells: wordCells, dir });
        }
        i += matched.length;
      } else {
        i += 1;
      }
    }
  };
  for (let r = 0; r < SIZE; r++) {
    scan(g[r], Array.from({ length: SIZE }, (_, c) => [r, c]), 'row');
  }
  for (let c = 0; c < SIZE; c++) {
    const line = Array.from({ length: SIZE }, (_, r) => g[r][c]);
    scan(line, Array.from({ length: SIZE }, (_, r) => [r, c]), 'col');
  }
  return found;
}

// Remove the found words' tiles: the tiles above fall down, fresh letters
// drop in from the top. Returns a new grid.
export function applyGravity(g, found, rng) {
  const out = cloneGrid(g);
  const remove = new Set();
  for (const f of found) for (const [r, c] of f.cells) remove.add(r + ',' + c);
  for (let c = 0; c < SIZE; c++) {
    const kept = [];
    for (let r = SIZE - 1; r >= 0; r--) {
      if (!remove.has(r + ',' + c)) kept.push(out[r][c]);
    }
    let r = SIZE - 1;
    for (const ch of kept) { out[r][c] = ch; r--; }
    while (r >= 0) { out[r][c] = pickLetter(rng); r--; }
  }
  return out;
}

// Try every one-step slide; return the best-scoring one (for the playtest and
// for a "hint" of what a good slide looks like). Pure helper, not used by the
// game loop itself.
export function bestSlide(g, wordSet, scoreFn) {
  let best = null;
  const consider = (kind, index, dir, next) => {
    const words = findWords(next, wordSet);
    if (!words.length) return;
    const pts = words.reduce((s, f) => s + scoreFn(f.word, 1, 1), 0);
    if (!best || pts > best.points) best = { kind, index, dir, words, points: pts };
  };
  for (let r = 0; r < SIZE; r++) {
    consider('row', r, -1, slideRow(g, r, -1));
    consider('row', r, 1, slideRow(g, r, 1));
  }
  for (let c = 0; c < SIZE; c++) {
    consider('col', c, -1, slideCol(g, c, -1));
    consider('col', c, 1, slideCol(g, c, 1));
  }
  return best;
}
