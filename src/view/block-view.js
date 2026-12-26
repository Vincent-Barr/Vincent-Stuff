// Draws the short and tall blocks from DungeonInteriorWall.png. Each has a 16x16 top over its front,
// and is drawn upward from its tile, so that the top sits as high as a body standing on it is drawn.

// Where each block is on the sheet, in pixels.
const BLOCK_ART = Object.freeze({
  [TILE.INTERIOR_WALL]: Object.freeze({ sx: 0, sy: 8, w: 16, h: 24 }),
  [TILE.TALL_BLOCK]: Object.freeze({ sx: 16, sy: 0, w: 16, h: 32 })
});

// g is what to draw on (window for the screen). x, y is the block's tile.
function drawBlockTile(g, room, type, x, y) {
  const { sx, sy, w, h } = BLOCK_ART[type];
  const { art, custom } = roomArt(room);
  g.push();
  if (room.tileTint && !custom) {
    g.tint(...room.tileTint);
  }
  g.image(art.interiorWall, x, y + TILE_SIZE - h, w, h, sx, sy, w, h);
  g.pop();
}
