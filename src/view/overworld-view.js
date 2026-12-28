// How the overworld's tiles (and the inside of its houses) look. Drawing only, never changes the
// model. The meadow has tile art in assets/tiles/overworld/; everything else is drawn with plain
// shapes (trees, rock, a cave mouth, houses and wooden floors).

// The meadow's own art: four grass tiles side by side, a tree 2 tiles wide and 4 tall, and a shrub.
const overworldImages = {};
const MEADOW_TREE = Object.freeze({ cols: 2, rows: 4 });

async function loadOverworldImages() {
  overworldImages.grass = await loadImageFile("assets/tiles/overworld/Grass.png");
  overworldImages.tree = await loadImageFile("assets/tiles/overworld/Tree.png");
  overworldImages.shrub = await loadImageFile("assets/tiles/overworld/Shrub.png");
}

const OVERWORLD_ROCK_DISTANCE = 5; // trees this close to a dungeon entrance are drawn as rock

// The colors each overworld is drawn in, picked by the theme in its drawing (see overworld-map.js).
// Each color is [r, g, b]. An unknown theme, or a dungeon room (the way out of a start room opens
// onto grass), uses the meadow.
const OVERWORLD_THEMES = Object.freeze({
  meadow: {
    grass: [88, 150, 74], blade: [64, 120, 56], flower: [240, 230, 120],
    forest: [28, 72, 44], leafDark: [40, 96, 56], leafLight: [52, 116, 66],
    trunk: [96, 66, 40], canopy: [34, 100, 54], canopyLight: [52, 130, 70]
  },
  autumn: {
    grass: [152, 130, 72], blade: [122, 98, 50], flower: [216, 104, 44],
    forest: [88, 42, 24], leafDark: [124, 60, 28], leafLight: [164, 88, 34],
    trunk: [84, 56, 34], canopy: [178, 86, 32], canopyLight: [224, 142, 54]
  },
  ashen: {
    grass: [108, 108, 116], blade: [80, 80, 92], flower: [204, 204, 218],
    forest: [36, 38, 50], leafDark: [52, 54, 70], leafLight: [72, 76, 96],
    trunk: [70, 58, 52], canopy: [64, 72, 92], canopyLight: [94, 106, 130]
  }
});

function overworldTheme(room) {
  return OVERWORLD_THEMES[room.theme] || OVERWORLD_THEMES.meadow;
}

// A number from 0 up to (but not counting) range, that is always the same for the same tile, so
// the grass looks scattered but never flickers or changes when the picture is rebuilt.
function tileNoise(col, row, range) {
  return (((col * 73856093) ^ (row * 19349663)) >>> 0) % range;
}

// Which of the four grass tiles a spot gets. The bits are stirred well first: tileNoise's own low
// bits run 0, 1, 2, 3 along every row, which lays the four out as one repeating 64 pixel strip.
function grassVariant(col, row) {
  let h = Math.imul(col, 73856093) ^ Math.imul(row, 19349663);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0 & 3;
}

// True when the tile is within a few tiles of a dungeon entrance.
function isNearEntrance(room, col, row) {
  return room.entrances.some((e) => e.tiles.some((t) =>
    Math.abs(t.col - col) <= OVERWORLD_ROCK_DISTANCE && Math.abs(t.row - row) <= OVERWORLD_ROCK_DISTANCE
  ));
}

// Where the meadow's trees and shrubs go. A tree is named by its left column and the row its trunk
// stands on. Trees fill the whole outer wall, and some pairs of obstacle tiles get one too; every
// other obstacle tile gets a shrub. Returns { trees, shrubs }, the trees from back to front.
function planMeadowPlants(room) {
  const rows = room.tileGrid.length;
  const cols = room.tileGrid[0].length;
  const at = (col, row) => (row < 0 || row >= rows || col < 0 || col >= cols ? TILE.WALL : room.getTile(col, row));
  const trees = [];
  const covered = new Set(); // wall tiles that already have a tree over them
  const trunks = new Set();
  const key = (col, row) => col + "," + row;
  const trunkFits = (col, row) => at(col, row) === TILE.WALL && at(col + 1, row) === TILE.WALL;
  // True when the tree's lower "depth" rows are all wall, so it hangs over little or no grass.
  const inWall = (col, row, depth) => {
    for (let r = row - depth + 1; r <= row; r++) {
      if (!trunkFits(col, r)) return false;
    }
    return true;
  };
  const plant = (col, row) => {
    trees.push({ col, row });
    for (let r = row - 2; r <= row; r++) {
      covered.add(key(col, r));
      covered.add(key(col + 1, r));
    }
  };

  // The outer wall: rows of trees, every other row shifted by a tile.
  for (let row = rows - 1; row >= 0; row -= 2) {
    for (let col = -((row >> 1) % 2); col < cols; col += 2) {
      if (inWall(col, row, 3)) plant(col, row);
    }
  }
  // Fill what the pattern missed along the ragged edge, hanging over as little grass as possible.
  for (let row = rows - 1; row >= 0; row--) {
    for (let col = 0; col < cols; col++) {
      for (let depth = 3; depth >= 1 && at(col, row) === TILE.WALL && !covered.has(key(col, row)); depth--) {
        search: for (let base = row; base <= row + 2 && base < rows; base++) {
          for (let left = col - 1; left <= col; left++) {
            if (inWall(left, base, depth)) {
              plant(left, base);
              break search;
            }
          }
        }
      }
    }
  }

  // Inside the meadow: a tree on some side by side pairs, kept off houses and entrances.
  const free = (col, row) => at(col, row) === TILE.INTERIOR_WALL && !trunks.has(key(col, row))
    && !isNearEntrance(room, col, row);
  const clear = (col, row) => [TILE.HOUSE, TILE.HOUSE_DOOR, TILE.DUNGEON_ENTRANCE].indexOf(at(col, row)) === -1;
  for (let row = rows - 1; row >= 0; row--) {
    for (let col = 0; col < cols - 1; col++) {
      if (!free(col, row) || !free(col + 1, row) || tileNoise(col, row, 3) === 0) continue;
      let open = true;
      // no tree straight above another: the front one would hide its trunk
      for (let r = row + 1; r <= row + 2; r++) {
        open = open && !trunks.has(key(col, r)) && !trunks.has(key(col + 1, r));
      }
      for (let r = row - 3; r < row; r++) {
        open = open && clear(col, r) && clear(col + 1, r);
      }
      if (open) {
        trees.push({ col, row });
        trunks.add(key(col, row));
        trunks.add(key(col + 1, row));
      }
    }
  }
  const shrubs = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (free(col, row) || (at(col, row) === TILE.WALL && !covered.has(key(col, row)))) {
        shrubs.push({ col, row });
      }
    }
  }
  trees.sort((a, b) => a.row - b.row || a.col - b.col);
  return { trees, shrubs };
}

// Draws the shrubs and then the trees onto the overworld's picture, once every tile is drawn.
function drawOverworldPlants(g, room) {
  if (room.theme !== "meadow" || !overworldImages.tree) return;
  const ts = room.tileSize;
  room.plants = planMeadowPlants(room);
  for (const shrub of room.plants.shrubs) {
    g.image(overworldImages.shrub, shrub.col * ts, shrub.row * ts, ts, ts);
  }
  for (const tree of room.plants.trees) {
    g.image(overworldImages.tree, tree.col * ts, (tree.row - MEADOW_TREE.rows + 1) * ts,
      MEADOW_TREE.cols * ts, MEADOW_TREE.rows * ts);
  }
}

// Draws again the part of each tree that stands in front of something: inside the box around it,
// every tree whose trunk is lower on the screen than its feet (depth). Call right after drawing it.
function drawTreesInFront(room, box, depth) {
  if (!room.plants) return;
  const ts = room.tileSize;
  const w = MEADOW_TREE.cols * ts;
  const h = MEADOW_TREE.rows * ts;
  for (const tree of room.plants.trees) {
    const x = room.x + tree.col * ts;
    const bottom = room.y + (tree.row + 1) * ts;
    if (bottom <= depth) continue;
    const left = Math.max(box.x, x);
    const top = Math.max(box.y, bottom - h);
    const width = Math.min(box.x + box.w, x + w) - left;
    const height = Math.min(box.y + box.h, bottom) - top;
    if (width > 0 && height > 0) {
      image(overworldImages.tree, left, top, width, height, left - x, top - (bottom - h), width, height);
    }
  }
}

function drawGrass(g, x, y, ts, col, row, theme = OVERWORLD_THEMES.meadow) {
  if (theme === OVERWORLD_THEMES.meadow && overworldImages.grass) {
    g.image(overworldImages.grass, x, y, ts, ts, grassVariant(col, row) * ts, 0, ts, ts);
    return;
  }
  const shade = (col + row) % 2 === 0 ? 0 : 6; // a faint checkerboard, so scrolling is visible
  g.fill(theme.grass[0] - shade, theme.grass[1] - shade, theme.grass[2] - shade);
  g.rect(x, y, ts, ts);
  // A few darker blades, in a spot that depends on the tile.
  g.fill(...theme.blade);
  const n = tileNoise(col, row, 64);
  g.rect(x + (n % 12) + 1, y + ((n >> 2) % 12) + 1, 1, 3);
  g.rect(x + ((n >> 1) % 11) + 2, y + ((n >> 3) % 11) + 2, 1, 2);
  if (tileNoise(row, col, 9) === 0) {
    g.fill(...theme.flower); // the odd flower
    g.rect(x + (n % 13) + 1, y + ((n >> 3) % 13) + 1, 2, 2);
  }
}

function drawOverworldTile(g, room, col, row) {
  const ts = room.tileSize;
  const x = col * ts;
  const y = row * ts;
  const type = room.getTile(col, row);
  const theme = overworldTheme(room);

  const meadowArt = theme === OVERWORLD_THEMES.meadow && overworldImages.tree;

  if (type === TILE.WALL && meadowArt) {
    g.fill(24, 54, 38); // the shade between the trunks
    g.rect(x, y, ts, ts);
  } else if (type === TILE.WALL) {
    // The forest edge: dark canopy with lighter leaves on top.
    g.fill(...theme.forest);
    g.rect(x, y, ts, ts);
    g.fill(...theme.leafDark);
    g.circle(x + 4 + tileNoise(col, row, 5), y + 4 + tileNoise(row, col, 5), 9);
    g.fill(...theme.leafLight);
    g.circle(x + 8 + tileNoise(row, col, 4), y + 6 + tileNoise(col, row, 4), 6);
  } else if (type === TILE.INTERIOR_WALL) {
    drawGrass(g, x, y, ts, col, row, theme);
    if (isNearEntrance(room, col, row)) {
      g.fill(112, 108, 120); // rock
      g.rect(x, y, ts, ts);
      g.fill(138, 134, 146);
      g.rect(x, y, ts, 3);
      g.fill(86, 82, 94);
      g.rect(x + 2 + tileNoise(col, row, 8), y + 7, 4, 2);
    } else if (!meadowArt) {
      g.fill(...theme.trunk);
      g.rect(x + 6, y + 9, 4, 7);
      g.fill(...theme.canopy);
      g.circle(x + 8, y + 7, 15);
      g.fill(...theme.canopyLight);
      g.circle(x + 6, y + 5, 6);
    }
  } else if (type === TILE.HOUSE) {
    drawHouseOutside(g, room, col, row, x, y, ts);
  } else if (type === TILE.HOUSE_DOOR) {
    drawGrass(g, x, y, ts, col, row, theme);
    g.fill(70, 44, 26); // the door frame
    g.rect(x, y, ts, ts);
    g.fill(128, 84, 48); // the planks
    g.rect(x + 1, y + 1, ts - 2, ts - 1);
    g.fill(92, 60, 34);
    g.rect(x + 7, y + 1, 2, ts - 1);
    if (room.getTile(col + 1, row) === TILE.HOUSE_DOOR && room.getTile(col - 1, row) !== TILE.HOUSE_DOOR) {
      g.fill(236, 200, 90); // a knob, on the left-hand tile only
      g.rect(x + 12, y + 8, 2, 2);
    }
  } else if (type === TILE.DUNGEON_ENTRANCE) {
    g.fill(18, 12, 26); // the dark mouth of the cave
    g.rect(x, y, ts, ts);
    if (room.getTile(col, row - 1) !== TILE.DUNGEON_ENTRANCE) {
      g.fill(112, 108, 120); // a stone lip along the top
      g.rect(x, y, ts, 3);
    }
  } else {
    drawGrass(g, x, y, ts, col, row, theme);
  }
}

// A start room's way out to the overworld: a gap in the dungeon wall that opens onto grass, with
// a stone step on the side that faces into the room. Drawn in place of the dungeon's own tile art.
function drawOverworldExitTile(g, room, col, row) {
  const ts = room.tileSize;
  const x = col * ts;
  const y = row * ts;
  drawGrass(g, x, y, ts, col, row);
  g.fill(138, 134, 146);
  const side = room.overworldExit ? room.overworldExit.side : "S";
  const step = 3;
  if (side === "N") g.rect(x, y + ts - step, ts, step);
  if (side === "S") g.rect(x, y, ts, step);
  if (side === "W") g.rect(x + ts - step, y, step, ts);
  if (side === "E") g.rect(x, y, step, ts);
}

// A house seen from outside: a roof over the upper rows, and a plain front wall with windows
// along the bottom row, where the door is.
function drawHouseOutside(g, room, col, row, x, y, ts) {
  const isHouse = (c, r) => room.getTile(c, r) === TILE.HOUSE;
  if (isHouse(col, row + 1)) {
    g.fill(150, 60, 50); // roof shingles
    g.rect(x, y, ts, ts);
    g.fill(124, 46, 40);
    g.rect(x, y + 4, ts, 1);
    g.rect(x, y + 10, ts, 1);
    g.rect(x + (row % 2 === 0 ? 4 : 10), y, 1, 4);
    g.rect(x + (row % 2 === 0 ? 10 : 4), y + 5, 1, 5);
    if (!isHouse(col, row - 1)) {
      g.fill(96, 34, 32); // the top edge of the roof
      g.rect(x, y, ts, 2);
    }
  } else {
    g.fill(214, 196, 160); // the front wall
    g.rect(x, y, ts, ts);
    g.fill(160, 142, 108);
    g.rect(x, y + ts - 2, ts, 2);
    if ((col + row) % 2 === 0) {
      g.fill(70, 44, 26); // a window with its frame
      g.rect(x + 3, y + 3, 10, 8);
      g.fill(150, 200, 230);
      g.rect(x + 4, y + 4, 8, 6);
      g.fill(70, 44, 26);
      g.rect(x + 7, y + 4, 2, 6);
    }
  }
  if (!isHouse(col - 1, row)) {
    g.fill(96, 34, 32);
    g.rect(x, y, 1, ts); // the left edge of the building
  }
  if (!isHouse(col + 1, row)) {
    g.fill(96, 34, 32);
    g.rect(x + ts - 1, y, 1, ts); // and the right edge
  }
}

// The inside of a house: wooden floor and walls, furniture, and a mat at the door.
function drawHouseTile(g, room, col, row) {
  const ts = room.tileSize;
  const x = col * ts;
  const y = row * ts;
  const type = room.getTile(col, row);

  if (type === TILE.WALL) {
    g.fill(70, 46, 30);
    g.rect(x, y, ts, ts);
    g.fill(54, 34, 22);
    g.rect(x, y + 7, ts, 1);
    g.rect(x + (row % 2 === 0 ? 5 : 11), y, 1, 7);
    g.rect(x + (row % 2 === 0 ? 11 : 5), y + 8, 1, 8);
  } else if (type === TILE.HOUSE_DOOR) {
    g.fill(176, 140, 92); // the doormat on the floor
    g.rect(x, y, ts, ts);
    g.fill(140, 106, 66);
    g.rect(x + 1, y + 1, ts - 2, ts - 2);
  } else {
    g.fill(row % 2 === 0 ? 168 : 156, row % 2 === 0 ? 128 : 118, row % 2 === 0 ? 82 : 76); // wooden planks
    g.rect(x, y, ts, ts);
    g.fill(124, 92, 58);
    g.rect(x, y + ts - 1, ts, 1);
    g.rect(x + ((col * 7 + row * 3) % 14) + 1, y, 1, ts - 1);
    if (type === TILE.INTERIOR_WALL) {
      g.fill(96, 62, 36); // a table or shelf
      g.rect(x, y + 1, ts, ts - 1);
      g.fill(130, 88, 52);
      g.rect(x, y + 1, ts, 5);
      g.fill(70, 44, 26);
      g.rect(x, y + ts - 2, ts, 2);
    }
  }
}
