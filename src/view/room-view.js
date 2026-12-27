// Tile art, loaded once in setup().
const tileImages = {};
const caveTileImages = {};

async function loadTileImages() {
  tileImages.floor = await loadImageFile("assets/tiles/dungeon/DungeonFloor.png");
  tileImages.ceiling = await loadImageFile("assets/tiles/dungeon/DungeonCeiling.png");
  tileImages.interiorWall = await loadImageFile("assets/tiles/dungeon/DungeonInteriorWall.png");
  tileImages.walls = await loadImageFile("assets/tiles/dungeon/DungeonWalls.png");
  tileImages.pit = await loadImageFile("assets/tiles/dungeon/DungeonPit.png");
  tileImages.door = await loadImageFile("assets/tiles/dungeon/DungeonDoor.png");
  tileImages.water = await loadImageFile("assets/tiles/Water.png"); // 4 frames of 16x16
  tileImages.waterfall = await loadImageFile("assets/tiles/Waterfall.png"); // the same
  tileImages.tallWalls = await loadImageFile("assets/tiles/dungeon/DungeonGiantWalls.png");
  tileImages.tallDoors = await loadImageFile("assets/tiles/dungeon/DungeonGiantDoor.png");

  // Caves (cave-generator.js) have a tileset of their own. Its walls and pit are laid out like the
  // dungeon's, so they are drawn the same way. Its floor, interior walls and doors are different:
  // see drawCaveTile.
  caveTileImages.floor = await loadImageFile("assets/tiles/dungeon/CaveFloor.png");
  caveTileImages.ceiling = await loadImageFile("assets/tiles/dungeon/CaveCeiling.png");
  caveTileImages.interiorWall = await loadImageFile("assets/tiles/dungeon/CaveInteriorWall.png");
  caveTileImages.walls = await loadImageFile("assets/tiles/dungeon/CaveWalls.png");
  caveTileImages.pit = await loadImageFile("assets/tiles/dungeon/CavePit.png");
  caveTileImages.door = await loadImageFile("assets/tiles/dungeon/CaveDoor.png");
}

// Placeholder colors for door tiles that do not lead anywhere, so have no door art.
const TILE_COLORS = {
  [TILE.DOOR_CLOSED]: [150, 100, 50],
  [TILE.DOOR_OPEN]: [90, 60, 30]
};

function drawTile(g, room, col, row) {
  const ts = room.tileSize;
  const dx = col * ts;
  const dy = row * ts;
  const type = room.getTile(col, row);
  const art = room.isCave ? caveTileImages : roomArt(room).art;

  if (type === TILE.FLOOR) {
    drawFloorTile(g, room, art, col, row);
  } else if (BLOCK_HEIGHTS[type]) {
    if (room.isCave) {
      drawCaveStalagmite(g, room, col, row);
    } else {
      drawFloorTile(g, room, art, col, row); // the block goes on later, over the floor dressing
    }
  } else if (type === TILE.WALL) {
    const variant = getWallVariant(room, col, row);
    if (variant === "solid") {
      g.image(art.ceiling, dx, dy);
    } else {
      const [sc, sr] = WALL_SPRITES[variant];
      g.image(art.walls, dx, dy, ts, ts, sc * ts, sr * ts, ts, ts);
    }
  } else if (type === TILE.BARREL || type === TILE.KEG) {
    drawFloorTile(g, room, art, col, row);
    drawBarrelTile(g, dx, dy, type);
  } else if (type === TILE.BRAMBLE || type === TILE.WATER || type === TILE.ICE_BRIDGE) {
    drawElementTile(g, room, art, col, row, type);
  } else if (type === TILE.PIT) {
    g.image(art.pit, dx, dy, ts, ts, getPitVariant(room, col, row, art.pitLeftLips) * ts, 0, ts, ts);
  } else {
    const piece = getDoorPiece(room, col, row);
    if (piece) {
      // a cave's doors are always open, so its art has only the open pieces
      const [doorCol, doorRow] = room.isCave ? caveDoorArtCell(piece) : doorArtCell(piece);
      g.image(art.door, dx, dy, ts, ts, doorCol * ts, doorRow * ts, ts, ts);
    } else {
      g.fill(...TILE_COLORS[type]);
      g.rect(dx, dy, ts, ts);
    }
  }
}

// Placeholder pictures for the element tiles, until they have art.
function drawElementTile(g, room, art, col, row, type) {
  const ts = room.tileSize;
  const x = col * ts;
  const y = row * ts;
  g.noStroke();
  if (type === TILE.BRAMBLE) {
    drawFloorTile(g, room, art, col, row);
    g.fill(40, 100, 45);
    g.rect(x + 1, y + 3, 14, 11);
    g.rect(x + 3, y + 1, 10, 14);
    g.fill(130, 180, 70);
    g.rect(x + 4, y + 4, 2, 2);
    g.rect(x + 10, y + 6, 2, 2);
    g.rect(x + 6, y + 11, 2, 2);
    return;
  }
  if (type === TILE.WATER) {
    g.push();
    g.noTint(); // water is the same color in every dungeon
    g.image(art.water, x, y, ts, ts, 0, 0, ts, ts);
    g.pop();
    return;
  }
  g.fill(180, 225, 240);
  g.rect(x, y, ts, ts);
  g.fill(255, 255, 255);
  g.rect(x + 2, y + 4, 5, 1);
  g.rect(x + 8, y + 11, 5, 1);
}

// A floor tile. Cave floors come in 5 kinds, picked by getCaveFloorVariant.
function drawFloorTile(g, room, art, col, row) {
  const ts = room.tileSize;
  if (room.isCave) {
    g.image(art.floor, col * ts, row * ts, ts, ts, getCaveFloorVariant(col, row) * ts, 0, ts, ts);
  } else {
    g.image(art.floor, col * ts, row * ts);
  }
}

// One tile of a cave's interior wall: the foot of a stalagmite, on a floor tile. Only the foot is
// solid. The tip is on the tile above and is drawn by drawCaveStalagmiteTip, over whatever is on
// that tile (a barrel, a chest, an enemy), because the stalagmite stands in front of it.
function drawCaveStalagmite(g, room, col, row) {
  const ts = room.tileSize;
  drawFloorTile(g, room, caveTileImages, col, row);
  g.image(caveTileImages.interiorWall, col * ts, row * ts, ts, ts,
    getCaveStalagmiteVariant(col, row) * ts, ts, ts, ts);
}

// The tips of a cave's stalagmites, sorted with the actors so that walking behind one goes behind
// its tip. They are worked out again only when a tile changes.
const stalagmiteTipCache = new Map(); // room -> { version, tips }

function getCaveTips(room) {
  if (!room.isCave) {
    return [];
  }
  let cached = stalagmiteTipCache.get(room);
  if (!cached || cached.version !== room.tileVersion) {
    cached = { version: room.tileVersion, tips: getCaveStalagmiteTips(room) };
    stalagmiteTipCache.set(room, cached);
  }
  return cached.tips;
}

function drawCaveStalagmiteTip(room, { col, row, variant }) {
  const ts = room.tileSize;
  push();
  if (room.tileTint && !roomArt(room).custom) {
    tint(...room.tileTint);
  }
  image(caveTileImages.interiorWall, room.x + col * ts, room.y + row * ts, ts, ts, variant * ts, 0, ts, ts);
  pop();
}

function buildRoomGraphic(room) {
  const g = createGraphics(room.width, room.height);
  g.noSmooth();
  g.noStroke();
  if (room.tileTint && !roomArt(room).custom) {
    g.tint(...room.tileTint); // this dungeon's tiles are the usual art in other colors
  }
  for (let row = 0; row < room.tileGrid.length; row++) {
    for (let col = 0; col < room.tileGrid[row].length; col++) {
      if (room.isOverworld) {
        drawOverworldTile(g, room, col, row);
      } else if (room.isHouse) {
        drawHouseTile(g, room, col, row);
      } else if (room.getTile(col, row) === TILE.OVERWORLD_EXIT) {
        drawOverworldExitTile(g, room, col, row);
      } else {
        drawTile(g, room, col, row);
      }
    }
  }
  if (room.isOverworld) {
    drawOverworldPlants(g, room);
  }
  if (room.decals.length > 0) {
    drawFloorDressing(g, room);
  }
  // Blocks stand up over the tiles behind them, so they go on last, from back to front.
  if (!room.isCave && !room.isOverworld && !room.isHouse) {
    for (let row = 0; row < room.tileGrid.length; row++) {
      for (let col = 0; col < room.tileGrid[row].length; col++) {
        const type = room.getTile(col, row);
        if (BLOCK_HEIGHTS[type]) {
          drawBlockTile(g, room, type, col * room.tileSize, row * room.tileSize);
        }
      }
    }
  }
  for (let row = 0; row < room.tileGrid.length; row++) {
    for (let col = 0; col < room.tileGrid[row].length; col++) {
      const ts = room.tileSize;
      if (room.levelAt(col, row) > 0) {
        drawRaisedTile(g, room, col, row, col * ts, row * ts);
      }
    }
  }
  if (room.area) {
    g.noTint();
  }
  return g;
}

// --- Tall walls ---

// Some dungeon rooms have walls 2 tiles high, like the NES Zelda. A template says so with
// tall: true or false. Without it, only start and boss rooms are tall. The extra height is drawn
// outside the room, so floor space and collision don't change.
function hasTallWalls(room) {
  if (room.isCave || room.isOverworld || room.isHouse || !room.template) {
    return false;
  }
  return room.template.tall ?? ["start", "boss"].includes(room.template.role);
}

function wallPadding(room) {
  return hasTallWalls(room) ? room.tileSize : 0;
}

// The area the camera may show: the room and its raised walls.
function viewBounds(room) {
  const pad = wallPadding(room);
  return { x: room.x - pad, y: room.y - pad, width: room.width + 2 * pad, height: room.height + 2 * pad };
}

// DungeonGiantWalls.png and DungeonGiantDoor.png are laid out like the 1-tile sheets (WALL_SPRITES and
// DOOR_ART) with cells twice the size. A door leaf fills only half of its cell: this is the corner of
// that half for each cell, by row and then column of the sheet.
const GIANT_DOOR_OFFSETS = Object.freeze([
  [[0, 0], [16, 0], [0, 0], [16, 0], [0, 0], [16, 0], [0, 0], [0, 0]],
  [[0, 0], [0, 16], [0, 0], [0, 16], [0, 0], [0, 16], [0, 0], [0, 16]]
]);

// A see-through picture laid over the room's: the tall walls and doors, 2 tiles deep. Null when
// the room has no tall walls.
function buildWallBorder(room) {
  const pad = wallPadding(room);
  if (pad === 0) {
    return null;
  }
  const ts = room.tileSize;
  const { art } = roomArt(room);
  const rows = room.tileGrid.length;
  const cols = room.tileGrid[0].length;
  const g = createGraphics(room.width + 2 * pad, room.height + 2 * pad);
  g.noSmooth();
  g.noStroke();
  if (room.tileTint && !roomArt(room).custom) {
    g.tint(...room.tileTint);
  }
  g.fill(0);
  g.rect(0, 0, g.width, pad);
  g.rect(0, g.height - pad, g.width, pad);
  g.rect(0, pad, pad, room.height);
  g.rect(g.width - pad, pad, pad, room.height);

  const cell = 2 * ts; // one cell of the giant sheets
  // where each side starts in the picture, and which way it runs
  const sides = {
    N: { variant: "open-s", length: cols, edge: (i) => [i, 0], at: (i) => [pad + i * ts, 0] },
    S: { variant: "open-n", length: cols, edge: (i) => [i, rows - 1], at: (i) => [pad + i * ts, g.height - cell] },
    W: { variant: "open-e", length: rows, edge: (i) => [0, i], at: (i) => [0, pad + i * ts] },
    E: { variant: "open-w", length: rows, edge: (i) => [cols - 1, i], at: (i) => [g.width - cell, pad + i * ts] }
  };
  for (const [side, { variant, length, edge, at }] of Object.entries(sides)) {
    const across = side === "N" || side === "S";
    const w = across ? ts : cell;
    const h = across ? cell : ts;
    for (let i = 0; i < length; i++) {
      const [col, row] = edge(i);
      const type = room.getTile(col, row);
      const [x, y] = at(i);
      if (type === TILE.WALL && getWallVariant(room, col, row) === variant) {
        // neighbouring tiles take turns with the two halves of the cell, so the bricks run on
        const [sc, sr] = WALL_SPRITES[variant];
        const half = (i % 2) * ts;
        g.image(art.tallWalls, x, y, w, h, sc * cell + (across ? half : 0), sr * cell + (across ? 0 : half), w, h);
        continue;
      }
      let piece = getDoorPiece(room, col, row);
      if (type === TILE.OVERWORLD_EXIT) {
        piece = { side, closed: false, index: room.getTile(...edge(i - 1)) === type ? 1 : 0 };
      }
      if (piece) {
        const [sc, sr] = doorArtCell(piece);
        const [ox, oy] = GIANT_DOOR_OFFSETS[sr][sc];
        g.image(art.tallDoors, x, y, w, h, sc * cell + ox, sr * cell + oy, w, h);
      }
    }
  }

  const corners = [
    ["diag-se", 0, 0, 0, 0],
    ["diag-sw", cols - 1, 0, g.width - cell, 0],
    ["diag-ne", 0, rows - 1, 0, g.height - cell],
    ["diag-nw", cols - 1, rows - 1, g.width - cell, g.height - cell]
  ];
  for (const [variant, col, row, x, y] of corners) {
    if (getWallVariant(room, col, row) === variant) {
      const [sc, sr] = WALL_SPRITES[variant];
      g.image(art.tallWalls, x, y, cell, cell, sc * cell, sr * cell, cell, cell);
    }
  }
  return g;
}

// Draws the room, doesn't modify the room's state.
function drawRoom(room, graphic) {
  image(graphic, room.x, room.y);
  const border = roomGraphics.get(room)?.border;
  if (border) {
    image(border, room.x - wallPadding(room), room.y - wallPadding(room));
  }
  drawWater(room);
  drawThaw(room);
  drawWaterfalls(room);
  drawWallSpikes(room);
}

const WATER_FRAMES = 4;
const WATER_FRAME_TIME = 12; // game frames each
const WATERFALL_FRAME_TIME = 7;

// The source x of the frame to show now.
function waterFrameX(room, frameTime) {
  return (Math.floor(frameCount / frameTime) % WATER_FRAMES) * room.tileSize;
}

// Animated water, over the room's picture. A tile with a block just south of it keeps its still
// frame, so the block still stands in front.
function drawWater(room) {
  if (room.isOverworld || room.isHouse) {
    return;
  }
  const { art } = roomArt(room);
  const ts = room.tileSize;
  const sx = waterFrameX(room, WATER_FRAME_TIME);
  for (let row = 0; row < room.tileGrid.length; row++) {
    for (let col = 0; col < room.tileGrid[row].length; col++) {
      if (room.getTile(col, row) === TILE.WATER && !BLOCK_HEIGHTS[room.tileGrid[row + 1]?.[col]]) {
        image(art.water, room.x + col * ts, room.y + row * ts, ts, ts, sx, 0, ts, ts);
      }
    }
  }
}

// Ice about to thaw flickers back to water.
function drawThaw(room) {
  if (Math.floor(frameCount / 6) % 2 === 0) {
    return;
  }
  const { art } = roomArt(room);
  const ts = room.tileSize;
  for (const [key, frames] of room.iceTimers ?? []) {
    if (frames <= ICE_WARNING_FRAMES) {
      const [col, row] = key.split(",").map(Number);
      image(art.water, room.x + col * ts, room.y + row * ts, ts, ts, 0, 0, ts, ts);
    }
  }
}

// A 2-tile wall gets the frame twice, one above the other.
function drawWaterfalls(room) {
  const { art } = roomArt(room);
  const ts = room.tileSize;
  const sx = waterFrameX(room, WATERFALL_FRAME_TIME);
  for (const { col } of room.waterfalls) {
    for (let y = room.y - wallPadding(room); y <= room.y; y += ts) {
      image(art.waterfall, room.x + col * ts, y, ts, ts, sx, 0, ts, ts);
    }
  }
}

// Three points per spiked wall tile, standing on its inner face and pointing into the room.
function drawWallSpikes(room) {
  const ts = room.tileSize;
  push();
  stroke(40);
  strokeWeight(1);
  fill(210, 215, 225);
  for (const { side, col, row } of room.wallSpikes || []) {
    const cx = room.x + (col + 0.5) * ts;
    const cy = room.y + (row + 0.5) * ts;
    // (x, y) is measured as on the north wall, then turned to the side the tile is on
    const turn = (x, y) => ({ N: [x, y], E: [-y, x], S: [-x, -y], W: [y, -x] })[side];
    for (let i = 0; i < 3; i++) {
      const x = -ts / 2 + (i * ts) / 3;
      const points = [turn(x, ts / 2 - 3), turn(x + ts / 3, ts / 2 - 3), turn(x + ts / 6, ts / 2 + 5)];
      triangle(...points.flatMap(([dx, dy]) => [cx + dx, cy + dy]));
    }
  }
  pop();
}
