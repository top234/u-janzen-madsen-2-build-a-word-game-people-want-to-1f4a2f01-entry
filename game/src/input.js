// Slipwords input: drag a tile to slide its row or column, click an arrow
// button to slide one step, or use the keyboard. A plain click on a tile
// just selects it, so the arrow keys know which row and column to move.
import { DRAG_MIN_PX } from './config.js';

// Wire the board's pointer drags and the page's keys. `handlers` gets:
//   onSlide(kind, index, dir) — 'row' or 'col', 0-based, dir -1 or +1
//   onSelect(row, col)        — a tile was tapped without dragging
//   onStart()                 — Enter or Space on the title screen
//   onRestart()               — R anywhere
export function attachInput(boardEl, handlers) {
  let startX = 0;
  let startY = 0;
  let startRow = -1;
  let startCol = -1;
  let dragging = false;

  boardEl.addEventListener('pointerdown', (event) => {
    const tile = event.target.closest('.tile');
    if (!tile) return;
    startRow = Number(tile.dataset.row);
    startCol = Number(tile.dataset.col);
    startX = event.clientX;
    startY = event.clientY;
    dragging = true;
    boardEl.setPointerCapture(event.pointerId);
  });

  boardEl.addEventListener('pointerup', (event) => {
    if (!dragging) return;
    dragging = false;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < DRAG_MIN_PX) {
      handlers.onSelect(startRow, startCol);
      return;
    }
    if (Math.abs(dx) > Math.abs(dy)) {
      handlers.onSlide('row', startRow, dx > 0 ? 1 : -1);
    } else {
      handlers.onSlide('col', startCol, dy > 0 ? 1 : -1);
    }
  });

  boardEl.addEventListener('pointercancel', () => {
    dragging = false;
  });

  document.addEventListener('keydown', (event) => {
    const tag = (event.target.tagName ?? '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;
    const key = event.key;
    if (key === 'ArrowLeft' || key === 'ArrowRight' || key === 'ArrowUp' || key === 'ArrowDown') {
      event.preventDefault();
      handlers.onArrowKey(key);
      return;
    }
    if (key === 'r' || key === 'R') {
      handlers.onRestart();
      return;
    }
    if (key === 'Enter' || key === ' ') {
      handlers.onStart();
    }
  });
}
