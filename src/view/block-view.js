// Draws the short and tall blocks, after the sketch: a flat top over rows of brick.
// [y, then each brick as x, width], measured in a picture 16 wide.
const BLOCK_BRICKS = Object.freeze({
  [TILE.INTERIOR_WALL]: { h: 16, rows: [[11, 2, 1, 6, 8, 7], [14, 1, 1, 3, 5, 6, 12, 3]] },
  [TILE.TALL_BLOCK]: { h: 24, rows: [[11, 3, 1, 7, 9, 6], [15, 3, 1, 3, 5, 6, 12, 3],
    [19, 2, 1, 6, 8, 7], [22, 1, 1, 3, 5, 6, 12, 3]] }
});

// g is what to draw on (window for the screen). x, y is the block's tile.
function drawBlockTile(g, type, x, y) {
  const { h, rows } = BLOCK_BRICKS[type];
  const top = y + TILE_SIZE - h;
  g.push();
  g.noStroke();
  g.fill(0);
  g.rect(x, top, TILE_SIZE, h);
  g.fill(173, 125, 0);
  g.rect(x + 1, top + 1, 14, 9);
  g.fill(80, 48, 0);
  for (const [ry, rh, ...bricks] of rows) {
    for (let i = 0; i < bricks.length; i += 2) {
      g.rect(x + bricks[i], top + ry, bricks[i + 1], rh);
    }
  }
  g.pop();
}
