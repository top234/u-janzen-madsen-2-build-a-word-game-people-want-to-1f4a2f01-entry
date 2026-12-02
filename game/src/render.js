// Slipwords rendering: plain DOM and CSS. The board is a frame of arrow
// buttons around a 5x5 grid of chunky letter tiles; the screens are plain
// sections the game shows and hides.
import { GRID, LETTER_VALUES } from './config.js';

const ARROWS = { left: '◀', right: '▶', up: '▲', down: '▼' };

// Build the board frame once: arrow buttons on all four sides, tiles in
// the middle. Arrow clicks and tile drags are wired by input.js.
export function buildBoardFrame(boardEl, onArrow) {
  boardEl.innerHTML = '';
  const corner = () => {
    const span = document.createElement('span');
    span.className = 'corner';
    return span;
  };
  boardEl.append(corner());
  for (let col = 0; col < GRID; col += 1) {
    const up = document.createElement('button');
    up.type = 'button';
    up.className = 'arrow';
    up.textContent = ARROWS.up;
    up.setAttribute('aria-label', `Slide column ${col + 1} up`);
    up.addEventListener('click', () => onArrow('col', col, -1));
    boardEl.append(up);
  }
  boardEl.append(corner());
  for (let row = 0; row < GRID; row += 1) {
    const left = document.createElement('button');
    left.type = 'button';
    left.className = 'arrow';
    left.textContent = ARROWS.left;
    left.setAttribute('aria-label', `Slide row ${row + 1} left`);
    left.addEventListener('click', () => onArrow('row', row, -1));
    boardEl.append(left);
    for (let col = 0; col < GRID; col += 1) {
      const tile = document.createElement('div');
      tile.className = 'tile';
      tile.dataset.row = String(row);
      tile.dataset.col = String(col);
      boardEl.append(tile);
    }
    const right = document.createElement('button');
    right.type = 'button';
    right.className = 'arrow';
    right.textContent = ARROWS.right;
    right.setAttribute('aria-label', `Slide row ${row + 1} right`);
    right.addEventListener('click', () => onArrow('row', row, 1));
    boardEl.append(right);
  }
  boardEl.append(corner());
  for (let col = 0; col < GRID; col += 1) {
    const down = document.createElement('button');
    down.type = 'button';
    down.className = 'arrow';
    down.textContent = ARROWS.down;
    down.setAttribute('aria-label', `Slide column ${col + 1} down`);
    down.addEventListener('click', () => onArrow('col', col, 1));
    boardEl.append(down);
  }
  boardEl.append(corner());
}

// Paint the letters onto the tiles; `lit` is a set of "row,col" keys to glow
// because they just formed a word, `selected` marks the last-touched tile.
export function renderGrid(boardEl, grid, lit, selected) {
  for (const tile of boardEl.querySelectorAll('.tile')) {
    const row = Number(tile.dataset.row);
    const col = Number(tile.dataset.col);
    const letter = grid[row][col];
    tile.textContent = '';
    const big = document.createElement('span');
    big.className = 'letter';
    big.textContent = letter;
    const small = document.createElement('span');
    small.className = 'value';
    small.textContent = String(LETTER_VALUES[letter] ?? 1);
    tile.append(big, small);
    tile.classList.toggle('lit', lit.has(`${row},${col}`));
    tile.classList.toggle('sel', selected !== null && selected.r === row && selected.c === col);
  }
}

// The score, the clock, the best score and the combo badge.
export function renderHud(state, best) {
  const score = document.getElementById('hud-score');
  if (score) score.textContent = String(state.score);
  const time = document.getElementById('hud-time');
  if (time) {
    const seconds = Math.ceil(state.timeLeft);
    time.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    time.classList.toggle('low', state.timeLeft <= 10);
  }
  const bestEl = document.getElementById('hud-best');
  if (bestEl) bestEl.textContent = String(Math.max(best, state.score));
  const combo = document.getElementById('hud-combo');
  if (combo) {
    const chain = state.lastChain ?? 0;
    combo.textContent = chain >= 2 ? `COMBO x${chain}` : '';
    combo.classList.toggle('on', chain >= 2);
  }
}

// The strip of words found so far, newest first, with their points.
export function renderFound(state) {
  const list = document.getElementById('found-list');
  if (!list) return;
  list.innerHTML = '';
  if (state.found.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'found-empty';
    empty.textContent = 'No words yet — slide a row or column to spell one.';
    list.append(empty);
    return;
  }
  for (const entry of [...state.found].reverse()) {
    const chip = document.createElement('li');
    chip.className = 'found-chip';
    chip.textContent = `${entry.word.toUpperCase()} +${entry.points}`;
    list.append(chip);
  }
}

// The big banner over the board: "SLIP! CAT +12" after a scoring slide.
let bannerTimer = 0;
export function flashBanner(text) {
  const banner = document.getElementById('banner');
  if (!banner) return;
  banner.textContent = text;
  banner.classList.add('show');
  window.clearTimeout(bannerTimer);
  bannerTimer = window.setTimeout(() => banner.classList.remove('show'), 1600);
}

export function hideBanner() {
  const banner = document.getElementById('banner');
  if (banner) banner.classList.remove('show');
}

// Show one screen (title, play or end) and hide the others.
export function showScreen(name) {
  for (const screen of document.querySelectorAll('.screen')) {
    screen.classList.toggle('active', screen.id === `screen-${name}`);
  }
}

// The end-of-round panel: final score and the round's best moments.
export function renderEnd(state, best) {
  const finalScore = document.getElementById('end-score');
  if (finalScore) finalScore.textContent = String(state.score);
  const words = document.getElementById('end-words');
  if (words) words.textContent = String(state.found.length);
  const longest = document.getElementById('end-longest');
  if (longest) longest.textContent = state.longest ? state.longest.toUpperCase() : '—';
  const combo = document.getElementById('end-combo');
  if (combo) combo.textContent = state.bestCombo >= 2 ? `x${state.bestCombo}` : '—';
  const moves = document.getElementById('end-moves');
  if (moves) moves.textContent = String(state.moves);
  const note = document.getElementById('end-note');
  if (note) {
    note.textContent = state.score > best
      ? 'New best score!'
      : `Best score: ${best}`;
  }
  const bestEl = document.getElementById('title-best');
  if (bestEl) bestEl.textContent = String(Math.max(best, state.score));
}
