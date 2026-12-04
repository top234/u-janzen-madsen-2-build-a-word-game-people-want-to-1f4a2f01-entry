// WORDSHIFT rendering: board, arrows, HUD, targets, found words, banner.
import { SIZE, LETTER_VALUES } from './config.js';

const $ = (id) => document.getElementById(id);

function fmtTime(s) {
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m + ':' + String(r).padStart(2, '0');
}

// Build the board grid once: arrow buttons around a 6x6 tile grid.
// api: { onArrow(kind,index,dir), onArrowPreview(kind,index,dir), onArrowPreviewClear(), onTileDown(r,c,e), onTileSelect(r,c) }
export function buildBoard(api) {
  const board = $('board');
  board.innerHTML = '';
  const mkArrow = (cls, label, kind, index, dir) => {
    const b = document.createElement('button');
    b.className = 'arrow ' + cls;
    b.textContent = label;
    b.setAttribute('aria-label', `Slide ${kind} ${index + 1} ${dir > 0 ? 'forward' : 'back'}`);
    b.addEventListener('click', () => api.onArrow(kind, index, dir));
    b.addEventListener('mouseenter', () => api.onArrowPreview(kind, index, dir));
    b.addEventListener('mouseleave', () => api.onArrowPreviewClear());
    b.addEventListener('focus', () => api.onArrowPreview(kind, index, dir));
    b.addEventListener('blur', () => api.onArrowPreviewClear());
    board.appendChild(b);
    return b;
  };
  for (let c = 0; c < SIZE; c++) mkArrow('arr-up', '▲', 'col', c, -1);
  for (let r = 0; r < SIZE; r++) {
    mkArrow('arr-left', '◀', 'row', r, -1);
    for (let c = 0; c < SIZE; c++) {
      const t = document.createElement('button');
      t.className = 'tile';
      t.dataset.r = r;
      t.dataset.c = c;
      t.addEventListener('pointerdown', (e) => api.onTileDown(r, c, e));
      t.addEventListener('click', () => api.onTileSelect(r, c));
      board.appendChild(t);
    }
    mkArrow('arr-right', '▶', 'row', r, 1);
  }
  for (let c = 0; c < SIZE; c++) mkArrow('arr-down', '▼', 'col', c, 1);
  // Grid placement: 8x8 — arrows ring the 6x6 tiles.
  const kids = [...board.children];
  let i = 0;
  for (let c = 0; c < SIZE; c++) place(kids[i++], 1, 2 + c);
  for (let r = 0; r < SIZE; r++) {
    place(kids[i++], 2 + r, 1);
    for (let c = 0; c < SIZE; c++) place(kids[i++], 2 + r, 2 + c);
    place(kids[i++], 2 + r, 8);
  }
  for (let c = 0; c < SIZE; c++) place(kids[i++], 8, 2 + c);
  function place(el, row, col) {
    el.style.gridRow = String(row);
    el.style.gridColumn = String(col);
  }
}

export function renderGrid(state, flashCells = null) {
  const tiles = document.querySelectorAll('#board .tile');
  tiles.forEach((t) => {
    const r = +t.dataset.r, c = +t.dataset.c;
    const ch = state.grid[r][c];
    t.innerHTML = '';
    const letter = document.createElement('span');
    letter.className = 'letter';
    letter.textContent = ch;
    const val = document.createElement('span');
    val.className = 'value';
    val.textContent = LETTER_VALUES[ch] ?? 1;
    t.appendChild(letter);
    t.appendChild(val);
    t.classList.toggle('flash', !!(flashCells && flashCells.has(r + ',' + c)));
  });
}

export function renderHUD(state) {
  $('hud-score').textContent = state.score;
  $('hud-time').textContent = fmtTime(Math.max(0, state.timeLeft));
  $('hud-time').classList.toggle('low', state.timeLeft <= 15 && state.screen === 'play');
  $('hud-best').textContent = state.best;
  $('hud-streak').textContent = 'x' + Math.max(1, Math.min(state.streak, 5));
  $('hud-streak').parentElement.classList.toggle('hot', state.streak >= 2);
  $('hud-targets').textContent = state.targetsFound;
  $('start-best').textContent = state.best;
}

export function renderTargets(state) {
  const wrap = $('targets');
  wrap.innerHTML = '';
  for (const w of state.targets) {
    const d = document.createElement('div');
    d.className = 'target';
    const done = state.foundSet.has(w);
    d.classList.toggle('done', done);
    d.innerHTML = '<span class="target-word">' + w + '</span>' +
      '<span class="target-reward">+100 · +5s</span>' +
      (done ? '<span class="target-check">✓</span>' : '');
    wrap.appendChild(d);
  }
}

export function renderFound(state) {
  const wrap = $('found');
  wrap.innerHTML = '';
  $('found-count').textContent = state.found.length;
  for (const f of state.found.slice(-18)) {
    const chip = document.createElement('span');
    chip.className = 'found-chip';
    chip.textContent = f.word + ' +' + f.points;
    if (f.chain >= 2) chip.classList.add('chain-chip');
    wrap.appendChild(chip);
  }
}

// Preview: highlight the cells a slide would spell + show the preview chips.
export function setPreview(state, preview) {
  document.querySelectorAll('#board .tile.preview').forEach((t) => t.classList.remove('preview'));
  const bar = $('preview-bar');
  bar.innerHTML = '';
  if (!preview || !preview.words.length) {
    bar.textContent = 'Drag a tile or hover an arrow — preview what the slide would spell';
    bar.classList.remove('has-words');
    return;
  }
  bar.classList.add('has-words');
  const cells = new Set();
  for (const w of preview.words) {
    for (const [r, c] of w.cells) cells.add(r + ',' + c);
    const chip = document.createElement('span');
    chip.className = 'preview-chip';
    chip.textContent = 'would spell ' + w.word + ' +' + w.points;
    bar.appendChild(chip);
  }
  document.querySelectorAll('#board .tile').forEach((t) => {
    if (cells.has(t.dataset.r + ',' + t.dataset.c)) t.classList.add('preview');
  });
}

let bannerTimer = null;
export function showBanner(text, kind = '') {
  const b = $('banner');
  b.textContent = text;
  b.className = 'show ' + kind;
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => { b.className = ''; }, 1600);
}

export function renderEnd(state, isNewBest) {
  $('end-score').textContent = state.score;
  $('end-stars').textContent = '★'.repeat(state.stars) + '☆'.repeat(3 - state.stars);
  $('end-stars').className = 'stars s' + state.stars;
  $('stat-words').textContent = state.found.length;
  $('stat-longest').textContent = state.longest || '—';
  $('stat-streak').textContent = 'x' + Math.max(1, state.maxStreak);
  $('stat-targets').textContent = state.targetsFound;
  $('stat-slides').textContent = state.moves;
  $('end-newbest').style.display = isNewBest ? 'block' : 'none';
}

export function showScreen(name) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
  const el = $('screen-' + name);
  if (el) el.classList.add('active');
}
