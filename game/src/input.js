// WORDSHIFT input: drag a tile to slide its row/column, arrow buttons,
// arrow keys slide the last-touched row/column, R restarts.
// api: { state, slide(kind,index,dir), preview(kind,index,dir), clearPreview(), restart() }
export function attachInput(api) {
  let drag = null; // { r, c, x, y, kind, index, dir }

  function onTileDown(r, c, e) {
    if (api.state.screen !== 'play' || api.state.over) return;
    e.preventDefault();
    drag = { r, c, x: e.clientX, y: e.clientY, kind: null, index: -1, dir: 0 };
    api.state.lastRow = r;
    api.state.lastCol = c;
    const board = document.getElementById('board');
    board.setPointerCapture?.(e.pointerId);
  }

  function onTileMove(e) {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;
    if (Math.abs(dx) >= Math.abs(dy)) {
      drag.kind = 'row'; drag.index = drag.r; drag.dir = dx > 0 ? 1 : -1;
    } else {
      drag.kind = 'col'; drag.index = drag.c; drag.dir = dy > 0 ? 1 : -1;
    }
    api.preview(drag.kind, drag.index, drag.dir);
  }

  function onTileUp() {
    if (!drag) return;
    const d = drag;
    drag = null;
    api.clearPreview();
    if (d.kind) api.slide(d.kind, d.index, d.dir);
  }

  document.addEventListener('pointermove', onTileMove);
  document.addEventListener('pointerup', onTileUp);
  document.addEventListener('pointercancel', () => { drag = null; api.clearPreview(); });

  document.addEventListener('keydown', (e) => {
    const s = api.state;
    if (s.screen !== 'play' || s.over) {
      if ((e.key === 'r' || e.key === 'R') && s.screen === 'end') api.restart();
      return;
    }
    if (e.key === 'ArrowLeft') { e.preventDefault(); api.slide('row', s.lastRow, -1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); api.slide('row', s.lastRow, 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); api.slide('col', s.lastCol, -1); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); api.slide('col', s.lastCol, 1); }
    else if (e.key === 'r' || e.key === 'R') { api.restart(); }
  });

  return { onTileDown };
}
