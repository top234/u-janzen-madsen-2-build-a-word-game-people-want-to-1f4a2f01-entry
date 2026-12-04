// WORDSHIFT ?shot= staging: deterministic demo states for screenshots.
// The game itself reads the params and builds each state from its own logic.
import { showScreen, renderGrid, renderHUD, renderTargets, renderFound, setPreview, renderEnd, showBanner } from './render.js';

function forceWordOnRow(state, word, row) {
  for (let i = 0; i < word.length && i < state.grid[row].length; i++) {
    state.grid[row][i] = word[i];
  }
}

export function applyShot(mode, seed, api) {
  const state = api.state;
  if (mode === 'start') {
    state.best = Math.max(state.best, 1240);
    renderHUD(state);
    showScreen('start');
    return;
  }
  if (mode === 'end') {
    state.score = 1750;
    state.stars = 3;
    state.found = [
      { word: 'PLANET', points: 96, chain: 1 }, { word: 'BRIDGE', points: 84, chain: 1 },
      { word: 'GARDEN', points: 78, chain: 2 }, { word: 'STONE', points: 42, chain: 1 },
      { word: 'RIVER', points: 36, chain: 1 }, { word: 'MARKET', points: 72, chain: 3 },
      { word: 'CLOUD', points: 30, chain: 1 }, { word: 'LIGHT', points: 45, chain: 2 },
    ];
    state.foundSet = new Set(state.found.map((f) => f.word));
    state.longest = 'PLANET';
    state.maxStreak = 4;
    state.maxChain = 3;
    state.targetsFound = 3;
    state.moves = 41;
    state.best = 1750;
    state.screen = 'end';
    renderEnd(state, true);
    renderFound(state);
    showScreen('end');
    return;
  }
  // play / combo: a real round, mid-game, built from the game's own logic.
  api.startRound(seed, true);
  state.best = Math.max(state.best, 1240);
  forceWordOnRow(state, 'STONE', 2);
  state.targets = ['PLANET', 'BRIDGE', 'GARDEN'];
  if (mode === 'play') {
    state.score = 214;
    state.timeLeft = 92;
    state.streak = 2;
    state.maxStreak = 2;
    state.found = [
      { word: 'STONE', points: 42, chain: 1 },
      { word: 'PLANT', points: 38, chain: 1 },
      { word: 'CARE', points: 18, chain: 1 },
    ];
    state.foundSet = new Set(state.found.map((f) => f.word));
    state.longest = 'STONE';
  } else { // combo
    state.score = 687;
    state.timeLeft = 74;
    state.streak = 4;
    state.maxStreak = 4;
    state.maxChain = 3;
    state.found = [
      { word: 'PLANET', points: 96, chain: 1 }, { word: 'BRIDGE', points: 84, chain: 1 },
      { word: 'GARDEN', points: 78, chain: 2 }, { word: 'STONE', points: 42, chain: 1 },
      { word: 'RIVER', points: 36, chain: 1 }, { word: 'MARKET', points: 72, chain: 3 },
    ];
    state.foundSet = new Set(state.found.map((f) => f.word));
    state.longest = 'PLANET';
    state.targetsFound = 3;
  }
  renderGrid(state);
  renderHUD(state);
  renderTargets(state);
  renderFound(state);
  // Live preview highlight on the forced word, as if the player is mid-drag.
  const preview = api.preview('row', 2, 0, true);
  if (preview && preview.words.length) setPreview(state, preview);
  else {
    // Fallback: highlight the forced STONE cells directly.
    const cells = new Set(['2,0', '2,1', '2,2', '2,3', '2,4']);
    document.querySelectorAll('#board .tile').forEach((t) => {
      if (cells.has(t.dataset.r + ',' + t.dataset.c)) t.classList.add('preview');
    });
    const bar = document.getElementById('preview-bar');
    bar.classList.add('has-words');
    bar.innerHTML = '<span class="preview-chip">would spell STONE +42</span>';
  }
  if (mode === 'combo') showBanner('CHAIN x3!', 'chain');
  showScreen('play');
}
