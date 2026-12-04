// WORDSHIFT — slide the board, hunt the words.
// Round flow, scoring resolution, screens, timer. Imports the word lists,
// board logic, preview, targets and scoring; render.js / input.js own the DOM.
import { SIZE, ROUND_SECONDS, MAX_CHAIN, makeRng } from './config.js';
import { WORDS_A } from './words-a.js';
import { WORDS_B } from './words-b.js';
import { WORDS_C } from './words-c.js';
import { createGrid, slideRow, slideCol, findWords, applyGravity, bestSlide } from './board.js';
import { previewSlide } from './preview.js';
import { pickTargets, replaceTarget } from './targets.js';
import { scoreWord, starsFor } from './scoring.js';
import { buildBoard, renderGrid, renderHUD, renderTargets, renderFound, setPreview, showBanner, renderEnd, showScreen } from './render.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';

export const WORD_LIST = [...WORDS_A, ...WORDS_B, ...WORDS_C];
export const WORD_SET = new Set(WORD_LIST.map((w) => w.toUpperCase()));

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed') || Date.now() % 2147483647);
const shotMode = params.get('shot');

const state = {
  screen: 'start',
  grid: createGrid(makeRng(seedParam)),
  score: 0,
  timeLeft: ROUND_SECONDS,
  best: Number(localStorage.getItem('wordshift-best') || 0),
  streak: 0,
  maxStreak: 0,
  maxChain: 1,
  moves: 0,
  found: [],
  foundSet: new Set(),
  targets: [],
  targetsFound: 0,
  longest: '',
  stars: 0,
  over: false,
  lastRow: 2,
  lastCol: 2,
  rng: makeRng(seedParam),
  timerId: null,
};

function saveBest() {
  if (state.score > state.best) {
    state.best = state.score;
    localStorage.setItem('wordshift-best', String(state.best));
    return true;
  }
  return false;
}

function startRound(seed = seedParam, noTimer = false) {
  state.rng = makeRng(seed);
  state.grid = createGrid(state.rng);
  state.score = 0;
  state.timeLeft = ROUND_SECONDS;
  state.streak = 0;
  state.maxStreak = 0;
  state.maxChain = 1;
  state.moves = 0;
  state.found = [];
  state.foundSet = new Set();
  state.targets = pickTargets(WORD_LIST.map((w) => w.toUpperCase()), state.rng, new Set());
  state.targetsFound = 0;
  state.longest = '';
  state.stars = 0;
  state.over = false;
  state.screen = 'play';
  stopTimer();
  renderGrid(state);
  renderHUD(state);
  renderTargets(state);
  renderFound(state);
  setPreview(state, null);
  showScreen('play');
  if (!noTimer) {
    state.timerId = setInterval(() => {
      state.timeLeft -= 1;
      renderHUD(state);
      if (state.timeLeft <= 0) endRound();
    }, 1000);
  }
}

function stopTimer() {
  if (state.timerId) { clearInterval(state.timerId); state.timerId = null; }
}

function endRound() {
  stopTimer();
  state.over = true;
  state.screen = 'end';
  state.timeLeft = 0;
  state.stars = starsFor(state.score);
  const isNewBest = saveBest();
  renderHUD(state);
  renderEnd(state, isNewBest);
  showScreen('end');
}

function doSlide(kind, index, dir) {
  if (state.screen !== 'play' || state.over) return false;
  const next = kind === 'row' ? slideRow(state.grid, index, dir) : slideCol(state.grid, index, dir);
  state.grid = next;
  state.moves += 1;
  const first = findWords(next, WORD_SET);
  if (!first.length) {
    state.streak = 0;
    renderGrid(state);
    renderHUD(state);
    return false;
  }
  state.streak += 1;
  state.maxStreak = Math.max(state.maxStreak, state.streak);
  let chain = 1;
  let grid = next;
  let scoredAny = false;
  let targetHit = null;
  const flash = new Set();
  while (chain <= MAX_CHAIN) {
    const words = findWords(grid, WORD_SET);
    if (!words.length) break;
    for (const f of words) {
      const pts = scoreWord(f.word, state.streak, chain);
      state.score += pts;
      state.found.push({ word: f.word, points: pts, chain });
      state.foundSet.add(f.word);
      for (const [r, c] of f.cells) flash.add(r + ',' + c);
      if (f.word.length > state.longest.length) state.longest = f.word;
      if (state.targets.includes(f.word)) {
        targetHit = f.word;
        state.score += 100;
        state.timeLeft += 5;
        state.targetsFound += 1;
        const nextTarget = replaceTarget(
          WORD_LIST.map((w) => w.toUpperCase()), state.rng, state.targets, state.foundSet,
        );
        state.targets = state.targets.map((t) => (t === f.word ? (nextTarget || t) : t));
      }
      scoredAny = true;
    }
    state.maxChain = Math.max(state.maxChain, chain);
    grid = applyGravity(grid, words, state.rng);
    chain += 1;
  }
  state.grid = grid;
  renderGrid(state, flash);
  renderHUD(state);
  renderTargets(state);
  renderFound(state);
  if (targetHit) showBanner('TARGET! ' + targetHit + ' +100 +5s', 'target');
  else if (state.maxChain >= 3 && chain - 1 >= 3) showBanner('CHAIN x' + (chain - 1) + '!', 'chain');
  else if (state.streak >= 3) showBanner('STREAK x' + Math.min(state.streak, 5), 'streak');
  setTimeout(() => renderGrid(state), 450);
  return scoredAny;
}

function doPreview(kind, index, dir, forShot = false) {
  if (state.screen !== 'play' || state.over) return { words: [], total: 0 };
  const streak = Math.min(state.streak + 1, 5);
  return previewSlide(state.grid, kind, index, dir, WORD_SET, streak);
}

// ---- wire up ----
const inputApi = attachInput({
  state,
  slide: (kind, index, dir) => doSlide(kind, index, dir),
  preview: (kind, index, dir) => {
    const p = doPreview(kind, index, dir);
    setPreview(state, p);
  },
  clearPreview: () => setPreview(state, null),
  restart: () => startRound(),
});

buildBoard({
  onArrow: (kind, index, dir) => doSlide(kind, index, dir),
  onArrowPreview: (kind, index, dir) => setPreview(state, doPreview(kind, index, dir)),
  onArrowPreviewClear: () => setPreview(state, null),
  onTileDown: (r, c, e) => inputApi.onTileDown(r, c, e),
  onTileSelect: (r, c) => { state.lastRow = r; state.lastCol = c; },
});

document.getElementById('btn-start').addEventListener('click', () => startRound());
document.getElementById('btn-again').addEventListener('click', () => startRound());

// Initial paint (title screen over a live board behind it).
renderGrid(state);
renderHUD(state);
state.targets = pickTargets(WORD_LIST.map((w) => w.toUpperCase()), state.rng, new Set());
renderTargets(state);
renderFound(state);
setPreview(state, null);

if (shotMode) {
  applyShot(shotMode, seedParam, {
    state,
    startRound: (seed, noTimer) => startRound(seed, noTimer),
    preview: (kind, index, dir, forShot) => doPreview(kind, index, dir, forShot),
  });
}

// Playtest + debug hooks.
window.__wordshift = {
  state,
  WORD_LIST,
  WORD_SET,
  findWords,
  scoreWord,
  bestSlide,
  previewSlide,
  startRound,
  doSlide,
  endRound,
  debug: {
    setTarget(i, word) {
      state.targets[i] = word.toUpperCase();
      renderTargets(state);
    },
    setTimeLeft(n) { state.timeLeft = n; renderHUD(state); },
    forceWord(word, row = 2) {
      const w = word.toUpperCase();
      for (let i = 0; i < w.length && i < SIZE; i++) state.grid[row][i] = w[i];
      renderGrid(state);
    },
  },
};
