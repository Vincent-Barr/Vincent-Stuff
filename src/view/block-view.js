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

// One raised tile: its top drawn h pixels up, the cliff face under it, and a rim where the
// ground beside it is lower. Uses the floor (or grass) and the front of the short block.
function drawRaisedTile(g, room, col, row, x, y) {
  const ts = TILE_SIZE;
  const level = room.levelAt(col, row);
  const stair = room.isStairTile(col, row);
  const h = (stair ? level - 1 : level) * ELEVATION_STEP; // a stair is built up from its foot
  const { art, custom } = roomArt(room);
  const top = room.isOverworld ? overworldImages.grass || art.floor : art.floor;
  const sx = top === overworldImages.grass ? grassVariant(col, row) * ts : 0; // where the top sits in its sheet
  const lower = (c, r) => room.levelAt(c, r) * ELEVATION_STEP < h;
  g.push();
  if (room.tileTint && !custom) {
    g.tint(...room.tileTint);
  }
  for (let up = h; up > 0; up -= ELEVATION_STEP) {
    // one whole wall tile for each level: the front of the tall block
    g.image(art.interiorWall, x, y + ts - up, ts, ELEVATION_STEP, 16, 16, ts, ELEVATION_STEP);
  }
  g.noStroke();
  if (h > 0) {
    g.fill(0, 0, 0, 110); // the face is in shade, so it stands apart from the floors
    g.rect(x, y + ts - h, ts, h);
    g.fill(0, 0, 0, 220);
    g.rect(x, y + ts - 2, ts, 2); // where it meets the ground
  }
  g.image(top, x, y - h, ts, ts, sx, 0, ts, ts);
  g.fill(255, 230, 190, 22 * (h / ELEVATION_STEP)); // each level up is a little lighter
  g.rect(x, y - h, ts, ts);
  if (!stair) {
    drawLedgeLip(g, x, y - h, [lower(col - 1, row), lower(col + 1, row), lower(col, row - 1), lower(col, row + 1)]);
  }
  if (stair) {
    drawStairSteps(g, top, room.stairUphill(col, row), x, y - h, sx);
  }
  g.pop();
  const type = room.getTile(col, row);
  if (BLOCK_HEIGHTS[type] && !room.isOverworld) {
    drawBlockTile(g, room, type, x, y - h);
  }
}

// The lip around a raised floor, on each side where the ground is lower: a dark outline with a
// light band inside it.
function drawLedgeLip(g, x, y, [left, right, back, front]) {
  const ts = TILE_SIZE;
  const band = (inset, width) => {
    if (left) g.rect(x + inset, y, width, ts);
    if (right) g.rect(x + ts - inset - width, y, width, ts);
    if (back) g.rect(x, y + inset, ts, width);
    if (front) g.rect(x, y + ts - inset - width, ts, width);
  };
  g.noStroke();
  g.fill(255, 255, 255, 140);
  band(1, 2);
  g.fill(0, 0, 0, 200);
  band(0, 1);
}

// Four treads over a stair's foot, each a quarter of a level higher than the one before.
function drawStairSteps(g, top, [dx, dy], x, y, from = 0) {
  const size = TILE_SIZE / 4;
  const rise = ELEVATION_STEP / 4;
  for (let i = 0; i < 4; i++) {
    // from the far side of the screen to the near side, so nearer treads cover farther ones
    const step = dy > 0 || dx < 0 ? i : 3 - i; // 0 is the lowest tread
    const along = dx > 0 || dy > 0 ? step : 3 - step; // its place from the left or top
    const lift = (step + 1) * rise;
    const sx = dx ? along * size : 0; // within the tile
    const sy = dx ? 0 : along * size;
    const w = dx ? size : TILE_SIZE;
    const d = dx ? TILE_SIZE : size;
    g.image(top, x + sx, y + sy - lift, w, d, from + sx, sy, w, d);
    g.noStroke();
    g.fill(0, 0, 0, 120);
    g.rect(x + sx, y + sy - lift + d, w, lift); // the riser
    g.fill(255, 255, 255, 110);
    g.rect(x + sx, y + sy - lift + d - 1, w, 1); // the tread's edge
  }
}
