// The little pictures on the editor's palette buttons: tiles, enemies, chests, keys and props.
// One of the editor's drawing files; editor-view.js has the whole screen and the library. No p5 setup here, only drawing.

const editorIconEnemies = {}; // letter -> an enemy kept just to be drawn
const editorIconChests = {}; // letter -> a chest kept just to be drawn
const editorIconProps = {}; // barrel and keg pictures kept for the palette
let editorExitIcon = null; // the way-out tile, drawn once
let editorKeyIcon = null; // a key kept just to be drawn

// A red key standing still on the floor at 0, 0, at rest.
function editorIconKey() {
  if (editorKeyIcon === null) {
    editorKeyIcon = new ItemDrop(0, 0, createKey("red"));
    editorKeyIcon.z = 0;
  }
  return editorKeyIcon;
}

// The enemy for a letter, standing still with its feet at 0, 0 and fully there (not fading in).
function editorIconEnemy(char) {
  if (!editorIconEnemies[char]) {
    const enemy = createEnemy(ENEMY_CHARS[char], 0, 0);
    enemy.spawnTimer = 0;
    enemy.pos.x = -enemy.length / 2;
    enemy.pos.y = -enemy.width;
    editorIconEnemies[char] = enemy;
  }
  return editorIconEnemies[char];
}

function editorIconProp(char) {
  if (!editorIconProps[char]) {
    const graphic = createGraphics(TILE_SIZE, TILE_SIZE);
    graphic.noSmooth();
    drawBarrelTile(graphic, 0, 0, char === "q" ? TILE.KEG : TILE.BARREL);
    editorIconProps[char] = graphic;
  }
  return editorIconProps[char];
}

// How many pixels the enemy's picture covers on its longer side, which sets how far it is shrunk.
function editorEnemyPictureSize(enemy) {
  const art = ENEMY_ART[enemy.typeName];
  if (!art || !art.sprite) {
    return Math.max(enemy.length, enemy.width);
  }
  const frame = enemySpriteFrame(enemy, art.sprite, 0);
  const pixelSize = art.sprite.scale || enemy.length / ENEMY_SPRITE_SIZE;
  return Math.max((frame.w || ENEMY_SPRITE_SIZE) * pixelSize, (frame.h || ENEMY_SPRITE_SIZE) * pixelSize);
}

// One thing from the palette as the game draws it, fitted into a size x size square at x, y.
function drawEditorIcon(char, x, y, size) {
  if (!editorArtReady()) {
    drawEditorFlatSwatch(char, x, y, size, 255);
    return;
  }
  const item = editorPaletteItem(char);
  if (item && item.decor) {
    drawEditorDecor(item.decor, x, y, size);
  } else if (FOUNTAIN_CHARS[char]) {
    push();
    noStroke();
    fill("#9ca3af");
    ellipse(x + size / 2, y + size * 0.65, size * 0.9, size * 0.5);
    fill(FOUNTAIN_COLORS[FOUNTAIN_CHARS[char]]);
    ellipse(x + size / 2, y + size * 0.55, size * 0.65, size * 0.35);
    pop();
  } else if (char === PRIZE_BOX_CHAR) {
    const { w, h } = PRIZE_BOX_FRAME;
    image(prizeBoxSheet, x + size / 6, y, (size * w) / h, size, 0, 0, w, h);
  } else if (char === "b" || char === "q") {
    image(editorIconProp(char), x, y, size, size);
  } else if (char === "^" || char === "!") {
    push();
    translate(x, y);
    scale(size / TILE_SIZE);
    drawTrapTile(char === "^" ? "spikes" : "fire", "active", 0, 0, frameCount);
    pop();
  } else if (char === WALL_SPIKE_TOOL) {
    push();
    translate(x, y);
    scale(size / TILE_SIZE);
    image(tileImages.ceiling, 0, 0);
    drawWallSpikes({ x: 0, y: 0, tileSize: TILE_SIZE, wallSpikes: [{ side: "N", col: 0, row: 0 }] });
    pop();
  } else if (SHRINE_CHARS[char] !== undefined) {
    push();
    // the shrine is about 28 pixels from its gem to its shadow, centered 6 above its own position
    translate(x + size / 2, y + size / 2 + (6 * size) / 28);
    scale(size / 28);
    drawShrine({ kind: SHRINE_CHARS[char], x: 0, y: 0, used: false }, frameCount);
    pop();
  } else if (ENEMY_CHARS[char] !== undefined) {
    const enemy = editorIconEnemy(char);
    if (drawEditorSheetIcon(enemy, x, y, size)) {
      return;
    }
    push();
    translate(x + size / 2, y + size - 1);
    scale(size / editorEnemyPictureSize(enemy));
    drawEnemy(enemy);
    pop();
  } else if (char === PLAYER_START_CHAR) {
    push();
    translate(x, y);
    scale(size / (TILE_SIZE * 2));
    // the tall player rises above the tile it stands on, so the tile is the bottom half of the square
    if (!drawEditorPlayer(TILE_SIZE / 2, TILE_SIZE)) {
      drawEditorFlatSwatch(char, 0, 0, TILE_SIZE * 2, 255);
    }
    pop();
  } else if (char === KEY_CHAR) {
    const key = editorIconKey();
    drawEditorTrimmed(itemSpriteImage(key.item), x, y, size);
  } else if (char === CHEST_CHAR || char === LOCKED_CHEST_CHAR) {
    if (chestSheet === null) {
      drawEditorFlatSwatch(char, x, y, size, 255);
      return;
    }
    if (!editorIconChests[char]) {
      editorIconChests[char] = new Chest(0, 0, char === LOCKED_CHEST_CHAR ? "red" : null);
    }
    push();
    translate(x, y);
    scale(size / editorIconChests[char].size);
    drawChestSprite(editorIconChests[char]);
    pop();
  } else {
    drawEditorTileIcon(char, x, y, size);
  }
}

const editorIconBounds = new Map(); // picture -> the part of it that is not see-through

// Draws a picture without its empty margin, as large as fits in the square.
function drawEditorTrimmed(picture, x, y, size) {
  if (!picture) {
    return;
  }
  let box = editorIconBounds.get(picture);
  if (!box) {
    let left = picture.width, top = picture.height, right = -1, bottom = -1;
    for (let row = 0; row < picture.height; row++) {
      for (let col = 0; col < picture.width; col++) {
        if (picture.get(col, row)[3] > 0) {
          left = Math.min(left, col);
          right = Math.max(right, col);
          top = Math.min(top, row);
          bottom = Math.max(bottom, row);
        }
      }
    }
    box = right < 0 ? { x: 0, y: 0, w: picture.width, h: picture.height }
      : { x: left, y: top, w: right - left + 1, h: bottom - top + 1 };
    editorIconBounds.set(picture, box);
  }
  const fit = size / Math.max(box.w, box.h);
  push();
  noSmooth();
  image(picture, x + (size - box.w * fit) / 2, y + (size - box.h * fit) / 2, box.w * fit, box.h * fit,
    box.x, box.y, box.w, box.h);
  pop();
}

// The enemy's standing frame cut straight from its sprite sheet. False if it has no single sprite.
function drawEditorSheetIcon(enemy, x, y, size) {
  const art = ENEMY_ART[enemy.typeName];
  if (!art || !art.sprite || enemy.rig) {
    return false;
  }
  const frame = enemySpriteFrame(enemy, art.sprite, 0);
  const sheet = enemySheets[frame.sheet];
  if (!sheet) {
    return false;
  }
  const w = frame.w || ENEMY_SPRITE_SIZE;
  const h = frame.h || ENEMY_SPRITE_SIZE;
  const fit = size / Math.max(w, h);
  push();
  noSmooth();
  image(sheet, x + (size - w * fit) / 2, y + (size - h * fit) / 2, w * fit, h * fit, frame.x, frame.y, w, h);
  pop();
  return true;
}

// One decoration as the game draws it, on the tile square at x, y.
const editorDecorIcons = {};

function drawEditorDecor(type, x, y, size) {
  if (type === "torch") {
    push();
    translate(x, y);
    scale(size / TILE_SIZE);
    drawTorch(0, 0, AREA_THEMES.mossy.light, frameCount);
    pop();
    return;
  }
  if (!editorDecorIcons[type]) {
    const graphic = createGraphics(TILE_SIZE, TILE_SIZE);
    graphic.noSmooth();
    graphic.translate(TILE_SIZE / 2, TILE_SIZE / 2);
    if (type === "ember") { // the game animates embers each frame, so this is a still of one
      graphic.noStroke();
      graphic.fill(255, 130, 40);
      graphic.rect(-2, -1, 3, 3);
    } else {
      drawDecal(graphic, type);
    }
    editorDecorIcons[type] = graphic;
  }
  image(editorDecorIcons[type], x, y, size, size);
}

// A wall, floor, pit, interior wall, door or exit tile, cut from the game's tile pictures.
function drawEditorTileIcon(char, x, y, size) {
  const ts = TILE_SIZE;
  if (char === "#") {
    image(tileImages.ceiling, x, y, size, size);
  } else if (char === ".") {
    image(tileImages.floor, x, y, size, size);
  } else if (char === "t" || char === "~") {
    fill(...(char === "t" ? [40, 100, 45] : [40, 90, 170]));
    rect(x, y, size, size);
  } else if (char === "x" || char === "%") {
    const block = BLOCK_ART[char === "x" ? TILE.INTERIOR_WALL : TILE.TALL_BLOCK];
    const w = size * block.w / block.h; // the whole block, its front too, inside the square
    image(tileImages.interiorWall, x + (size - w) / 2, y, w, size, block.sx, block.sy, block.w, block.h);
  } else if (char === "o") {
    image(tileImages.pit, x, y, size, size, 0, 0, ts, ts); // the first column is pit all round
  } else if (char === DOOR_CHAR || char === ONWARD_DOOR_CHAR) {
    const [col, row] = doorArtCell({ side: "N", closed: char === ONWARD_DOOR_CHAR, index: 0 });
    image(tileImages.door, x, y, size, size, col * ts, row * ts, ts, ts);
  } else if (char === OVERWORLD_EXIT_CHAR) {
    if (editorExitIcon === null) {
      editorExitIcon = createGraphics(ts, ts);
      editorExitIcon.noSmooth();
      editorExitIcon.noStroke();
      drawOverworldExitTile(editorExitIcon, { tileSize: ts, overworldExit: { side: "S" } }, 0, 0);
    }
    image(editorExitIcon, x, y, size, size);
  } else {
    drawEditorFlatSwatch(char, x, y, size, 255);
  }
}

// A flat colored square with a letter, for where there is no art.
function drawEditorFlatSwatch(char, x, y, size, alpha) {
  const color = editorColor(char);
  push();
  stroke(...PALETTE.black, alpha);
  strokeWeight(1);
  fill(...color, alpha);
  rect(x, y, size, size);
  noStroke();
  if (!EDITOR_PLAIN_CHARS.includes(char)) {
    fill(...editorTextColor(color), alpha);
    textAlign(CENTER, CENTER);
    textSize(Math.max(8, Math.floor(size * 0.55)));
    text(char, x + size / 2, y + size / 2 + 1);
  }
  pop();
}
