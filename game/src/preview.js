// LIVE PREVIEW: what words a single slide WOULD spell, before the player
// commits to it. The slide is simulated on a copy — the board never moves.
import { slideRow, slideCol, findWords } from './board.js';
import { scoreWord } from './scoring.js';

// Returns { words: [{word, cells, points}], total } for one slide, or
// { words: [], total: 0 } when the slide spells nothing.
export function previewSlide(grid, kind, index, dir, wordSet, streak = 1) {
  const next = kind === 'row' ? slideRow(grid, index, dir) : slideCol(grid, index, dir);
  const words = findWords(next, wordSet);
  const scored = words.map((f) => ({
    ...f,
    points: scoreWord(f.word, streak, 1),
  }));
  return { words: scored, total: scored.reduce((s, w) => s + w.points, 0) };
}
