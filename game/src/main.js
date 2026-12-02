// Slipwords entry point: owns the round, the clock and the screens, and
// hands the screenshot staging a small controller over the same rules.
import { newGame, setGrid, slideCol, slideRow, tick } from './board.js';
import { seedFromUrl } from './bag.js';
import { attachInput } from './input.js';
import {
  buildBoardFrame, flashBanner, hideBanner, renderEnd, renderFound,
  renderGrid, renderHud, showScreen,
} from './render.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'slipwords-best';
const boardEl = document.getElementById('board');

let state = null;
let best = loadBest();
let selected = { r: 2, c: 2 };
let litKeys = new Set();
let timerId = 0;

function loadBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest() {
  try {
    window.localStorage.setItem(BEST_KEY, String(best));
  } catch {
    // A browser that blocks storage still plays; the best score just resets.
  }
}

function stopTimer() {
  if (timerId !== 0) {
    window.clearInterval(timerId);
    timerId = 0;
  }
}

// Paint everything the play screen shows from the current state.
function renderAll() {
  if (!state) return;
  renderGrid(boardEl, state.grid, litKeys, selected);
  renderHud(state, best);
  renderFound(state);
}

// One slide through the rules, without painting: the shots use this so a
// whole round can be fast-forwarded before the frame is ever drawn.
function applySlide(kind, index, dir) {
  if (!state || state.over) return { words: [], gained: 0, chain: 0 };
  const result = kind === 'row' ? slideRow(state, index, dir) : slideCol(state, index, dir);
  state.lastChain = result.chain;
  if (result.words.length > 0) {
    litKeys = new Set(result.words.flatMap((hit) => hit.cells.map((cell) => `${cell.r},${cell.c}`)));
    const names = [...new Set(result.words.map((hit) => hit.word.toUpperCase()))].join(' + ');
    const combo = result.chain >= 2 ? ` — COMBO x${result.chain}` : '';
    flashBanner(`SLIP! ${names} +${result.gained}${combo}`);
  } else {
    litKeys = new Set();
  }
  return result;
}

// A player's slide: the rules, then a repaint.
function doSlide(kind, index, dir) {
  const result = applySlide(kind, index, dir);
  renderAll();
  return result;
}

// Start a fresh 90-second round and run its clock.
function startRound(seed) {
  stopTimer();
  state = newGame(seed ?? seedFromUrl());
  state.lastChain = 0;
  selected = { r: 2, c: 2 };
  litKeys = new Set();
  hideBanner();
  showScreen('play');
  renderAll();
  timerId = window.setInterval(() => {
    tick(state, 0.1);
    renderHud(state, best);
    if (state.over) {
      stopTimer();
      endRound();
    }
  }, 100);
}

// The round is over: remember the best score and show the results.
function endRound() {
  // Render first: renderEnd reads the previous best to say "New best
  // score!" — once best is updated, that check can never be true.
  renderEnd(state, best);
  if (state.score > best) {
    best = state.score;
    saveBest();
  }
  showScreen('end');
}

function onArrowKey(key) {
  if (!state || state.over) return;
  const screen = document.querySelector('.screen.active');
  if (!screen || screen.id !== 'screen-play') return;
  if (key === 'ArrowLeft') doSlide('row', state.lastRow, -1);
  else if (key === 'ArrowRight') doSlide('row', state.lastRow, 1);
  else if (key === 'ArrowUp') doSlide('col', state.lastCol, -1);
  else if (key === 'ArrowDown') doSlide('col', state.lastCol, 1);
}

function onStart() {
  const screen = document.querySelector('.screen.active');
  if (screen && screen.id !== 'screen-play') startRound();
}

function onRestart() {
  const screen = document.querySelector('.screen.active');
  if (screen && screen.id !== 'screen-play') return;
  startRound();
}

buildBoardFrame(boardEl, (kind, index, dir) => doSlide(kind, index, dir));
attachInput(boardEl, {
  onSlide: (kind, index, dir) => doSlide(kind, index, dir),
  onSelect: (row, col) => {
    selected = { r: row, c: col };
    if (state) {
      state.lastRow = row;
      state.lastCol = col;
    }
    renderAll();
  },
  onArrowKey,
  onStart,
  onRestart,
});
document.getElementById('btn-start').addEventListener('click', () => startRound());
document.getElementById('btn-again').addEventListener('click', () => startRound());
const titleBest = document.getElementById('title-best');
if (titleBest) titleBest.textContent = String(best);

// Screenshot staging: ?shot=start|play|combo|end with ?seed= for a fixed
// board. The controller below is the same game, driven without a clock.
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName) {
  const seed = seedFromUrl();
  const ctl = {
    seed,
    get state() {
      return state;
    },
    newRound(s) {
      stopTimer();
      state = newGame(s);
      state.lastChain = 0;
      litKeys = new Set();
      selected = { r: 2, c: 2 };
    },
    doSlide: (kind, index, dir) => applySlide(kind, index, dir),
    advance(seconds) {
      tick(state, seconds);
    },
    setGrid: (letters) => setGrid(state, letters),
    finishShot() {
      if (state.over) {
        // Render first, same as endRound: renderEnd reads the previous
        // best to say "New best score!".
        renderEnd(state, best);
        if (state.score > best) {
          best = state.score;
          saveBest();
        }
      }
      renderAll();
    },
  };
  const staged = stageShot(shotName, ctl);
  showScreen(staged.screen);
} else {
  // A plain visit starts on the title screen, over a fresh board.
  state = newGame(seedFromUrl());
  state.lastChain = 0;
  renderAll();
  showScreen('title');
}

// A handle for automated checks: the drag test drives the real game.
window.__slipwords = {
  get state() {
    return state;
  },
  startRound,
  doSlide,
};
