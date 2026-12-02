// The screenshot scenes behind ?shot=start|play|combo|end. Each one plays
// the real rules forward from a fresh board for a fixed stretch, steered by
// a simple autopilot (try every slide on a copy of the board, keep the one
// that scores most), so every frame is what a short game really looks like
// and the same seed always gives the same frame.
import { GRID } from './config.js';
import { findWords, scoreWord } from './board.js';

const PLAY_SECONDS = 25;
const MAX_MOVES = 40;

// A board where one slide is guaranteed to spell three words at once:
// slide row 1 right and STAR lands in the row, SUN lands in column 1,
// PORT is already sitting in row 4.
const COMBO_SETUP = [
  ['A', 'B', 'C', 'D', 'E'],
  ['S', 'T', 'A', 'R', 'Q'],
  ['F', 'U', 'G', 'H', 'I'],
  ['J', 'N', 'K', 'L', 'M'],
  ['P', 'O', 'R', 'S', 'T'],
];

// How many points a slide would earn on a copy of the board, and how many
// words it would spell, without touching the real board.
function trySlide(state, kind, index, dir) {
  const copy = state.grid.map((line) => [...line]);
  if (kind === 'row') {
    const line = copy[index];
    if (dir > 0) line.unshift(line.pop());
    else line.push(line.shift());
  } else {
    const line = [];
    for (let row = 0; row < GRID; row += 1) line.push(copy[row][index]);
    if (dir > 0) line.unshift(line.pop());
    else line.push(line.shift());
    for (let row = 0; row < GRID; row += 1) copy[row][index] = line[row];
  }
  const words = findWords(copy);
  const points = words.reduce((sum, hit) => sum + scoreWord(hit.word, 1), 0);
  return { points, count: words.length };
}

// The best-scoring slide on the board right now, or a steady fallback slide
// when nothing scores (a real player slides anyway, hunting the next word).
function autopilotMove(state) {
  let best = null;
  for (const kind of ['row', 'col']) {
    for (let index = 0; index < GRID; index += 1) {
      for (const dir of [-1, 1]) {
        const trial = trySlide(state, kind, index, dir);
        if (trial.points > 0 && (best === null || trial.points > best.points)) {
          best = { kind, index, dir, points: trial.points, count: trial.count };
        }
      }
    }
  }
  if (best !== null) return best;
  const pick = Math.floor(state.rng() * (GRID * 2));
  return {
    kind: pick < GRID ? 'row' : 'col',
    index: pick % GRID,
    dir: state.rng() < 0.5 ? -1 : 1,
    points: 0,
    count: 0,
  };
}

// Set `ctl` to the named scene and return the screen to draw over it.
// `ctl` is the live game controller from main.js; every move here is a real
// slide through the same rules a player uses.
export function stageShot(name, ctl) {
  const seed = ctl.seed;
  if (name === 'combo') {
    ctl.newRound(seed);
    let result = null;
    for (let move = 0; move < MAX_MOVES; move += 1) {
      const pick = autopilotMove(ctl.state);
      result = ctl.doSlide(pick.kind, pick.index, pick.dir);
      ctl.advance(2);
      if (result.words.length >= 3 || result.chain >= 2) break;
      if (move === MAX_MOVES - 1) {
        ctl.newRound(seed);
        ctl.setGrid(COMBO_SETUP);
        result = ctl.doSlide('row', 1, 1);
      }
    }
    ctl.finishShot(result);
    return { screen: 'play' };
  }
  if (name === 'end') {
    ctl.newRound(seed);
    let result = null;
    for (let move = 0; move < 300 && !ctl.state.over; move += 1) {
      const pick = autopilotMove(ctl.state);
      result = ctl.doSlide(pick.kind, pick.index, pick.dir);
      ctl.advance(3);
    }
    ctl.finishShot(result);
    return { screen: 'end' };
  }
  if (name === 'play') {
    ctl.newRound(seed);
    let result = null;
    let played = 0;
    while (ctl.state.timeLeft > 90 - PLAY_SECONDS && played < MAX_MOVES) {
      const pick = autopilotMove(ctl.state);
      result = ctl.doSlide(pick.kind, pick.index, pick.dir);
      ctl.advance(2);
      played += 1;
      if (played >= 12 && ctl.state.found.length > 0) break;
    }
    ctl.finishShot(result);
    return { screen: 'play' };
  }
  ctl.newRound(seed);
  ctl.finishShot(null);
  return { screen: 'title' };
}
