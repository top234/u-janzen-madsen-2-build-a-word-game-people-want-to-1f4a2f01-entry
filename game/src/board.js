// Slipwords rules: a 5x5 board of letters. Slide a row or a column and the
// tiles wrap around. After every slide the board is scanned for English
// words; each word found scores, its tiles clear, fresh letters fall in,
// and any words the falling letters form score again as a chain.
import { GRID, LENGTH_MULT, LETTER_VALUES, MAX_CHAIN_STEPS, MAX_WORD, MIN_WORD, ROUND_SECONDS } from './config.js';
import { drawLetter, mulberry32 } from './bag.js';
import { WORDS_A } from './words-a.js';
import { WORDS_B } from './words-b.js';

const WORD_SET = new Set([...WORDS_A, ...WORDS_B]);

// A fresh round: a full board dealt from the seeded bag, nothing scored yet.
export function newGame(seed) {
  const rng = mulberry32(seed);
  const grid = [];
  for (let row = 0; row < GRID; row += 1) {
    const line = [];
    for (let col = 0; col < GRID; col += 1) line.push(drawLetter(rng));
    grid.push(line);
  }
  return {
    rng,
    grid,
    score: 0,
    found: [],
    foundSet: new Set(),
    bestCombo: 0,
    longest: '',
    timeLeft: ROUND_SECONDS,
    over: false,
    moves: 0,
    lastRow: Math.floor(GRID / 2),
    lastCol: Math.floor(GRID / 2),
  };
}

// Every word on the board right now: each row left to right and each column
// top to bottom, longest match first in a line so a 5-letter word is never
// also counted as the 3-letter word inside it.
export function findWords(grid) {
  const found = [];
  const scanLine = (cells) => {
    const text = cells.map((cell) => cell.ch).join('').toLowerCase();
    const claimed = new Array(GRID).fill(false);
    for (let len = MAX_WORD; len >= MIN_WORD; len -= 1) {
      for (let start = 0; start + len <= GRID; start += 1) {
        if (claimed.slice(start, start + len).some(Boolean)) continue;
        const word = text.slice(start, start + len);
        if (!WORD_SET.has(word)) continue;
        found.push({ word, cells: cells.slice(start, start + len) });
        for (let i = start; i < start + len; i += 1) claimed[i] = true;
      }
    }
  };
  for (let row = 0; row < GRID; row += 1) {
    scanLine(grid[row].map((ch, col) => ({ r: row, c: col, ch })));
  }
  for (let col = 0; col < GRID; col += 1) {
    scanLine(grid.map((line, row) => ({ r: row, c: col, ch: line[col] })));
  }
  return found;
}

// Points for one word at one chain depth: letter values, times the length
// multiplier, times the chain (a word found from falling letters pays more).
export function scoreWord(word, chain) {
  // Words arrive lowercased (see the scan below) but LETTER_VALUES is
  // keyed by uppercase letters — look them up uppercase or every tile
  // scores 1 and Q/Z/X/J lose their face value.
  const face = [...word].reduce((sum, ch) => sum + (LETTER_VALUES[ch.toUpperCase()] ?? 1), 0);
  return Math.round(face * LENGTH_MULT[word.length] * chain);
}

// Score every word on the board, clear their tiles, let fresh letters fall
// in, and repeat while the falling letters form new words. Returns what the
// whole slide earned and how deep the chain ran.
function resolveBoard(state) {
  let gained = 0;
  const scored = [];
  let chain = 0;
  for (;;) {
    const words = findWords(state.grid);
    if (words.length === 0) break;
    chain += 1;
    for (const hit of words) {
      const points = scoreWord(hit.word, chain);
      gained += points;
      scored.push({ ...hit, points, chain });
      if (!state.foundSet.has(hit.word)) {
        state.foundSet.add(hit.word);
        state.found.push({ word: hit.word, points });
      }
      if (hit.word.length > state.longest.length) state.longest = hit.word;
    }
    const cleared = new Set();
    for (const hit of words) {
      for (const cell of hit.cells) cleared.add(cell.r * GRID + cell.c);
    }
    for (const key of cleared) {
      state.grid[Math.floor(key / GRID)][key % GRID] = null;
    }
    for (let col = 0; col < GRID; col += 1) {
      const kept = [];
      for (let row = GRID - 1; row >= 0; row -= 1) {
        if (state.grid[row][col] !== null) kept.push(state.grid[row][col]);
      }
      for (let row = GRID - 1, i = 0; row >= 0; row -= 1, i += 1) {
        state.grid[row][col] = i < kept.length ? kept[i] : drawLetter(state.rng);
      }
    }
    if (chain >= MAX_CHAIN_STEPS) break;
  }
  state.score += gained;
  if (chain > state.bestCombo) state.bestCombo = chain;
  return { words: scored, gained, chain };
}

// Slide one row: dir +1 moves it right, -1 moves it left, wrapping around.
export function slideRow(state, row, dir) {
  if (state.over) return { words: [], gained: 0, chain: 0 };
  const line = state.grid[row];
  if (dir > 0) line.unshift(line.pop());
  else line.push(line.shift());
  state.lastRow = row;
  state.moves += 1;
  return resolveBoard(state);
}

// Slide one column: dir +1 moves it down, -1 moves it up, wrapping around.
export function slideCol(state, col, dir) {
  if (state.over) return { words: [], gained: 0, chain: 0 };
  const line = [];
  for (let row = 0; row < GRID; row += 1) line.push(state.grid[row][col]);
  if (dir > 0) line.unshift(line.pop());
  else line.push(line.shift());
  for (let row = 0; row < GRID; row += 1) state.grid[row][col] = line[row];
  state.lastCol = col;
  state.moves += 1;
  return resolveBoard(state);
}

// Replace the whole board (the combo screenshot sets up a known board).
export function setGrid(state, letters) {
  for (let row = 0; row < GRID; row += 1) {
    for (let col = 0; col < GRID; col += 1) state.grid[row][col] = letters[row][col];
  }
}

// Run the clock down; the round ends at zero.
export function tick(state, dt) {
  if (state.over) return;
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.over = true;
  }
}
