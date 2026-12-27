// The sprite sheets enemies are drawn from, and small helpers that name which cell of a sheet is which frame.
// This file draws nothing, so Jasmine can load it. The entries that use them are in enemy-art.js, which loads after it.

const ENEMY_SPRITE_SIZE = 16; // every sprite cell is 16x16 pixels in its sheet

const JELLY_SHEET = "assets/enemy/Jelly.png";
const CREATURE_SHEET = "assets/enemy/tiny-creatures.png";
const JELLY_SPRITE = {
  frameTime: 20,
  frames: [
    { sheet: JELLY_SHEET, x: 0, y: 16 },
    { sheet: JELLY_SHEET, x: 16, y: 16 }
  ]
};
const BIG_JELLY_SPRITE = {
  frameTime: 20,
  scale: 1,
  frames: [
    { sheet: JELLY_SHEET, x: 0, y: 48, w: 32, h: 32, ax: 16, ay: 32 },
    { sheet: JELLY_SHEET, x: 32, y: 48, w: 32, h: 32, ax: 16, ay: 32 }
  ]
};

// A frame of the Tiny Creatures sheet by tile number, 10 tiles per row counting from 0.
function creatureFrame(tile) {
  return { sheet: CREATURE_SHEET, x: (tile % 10) * 16, y: Math.floor(tile / 10) * 16 };
}

// Skeleton art, 16x16 cells: rows are walking down, up, right and left (2 or 3 frames each).
// The 8x8 shot frames sit at the bottom, from y = 64.
const SKELETON_SHEET = "assets/enemy/Skulleton.png";

function skeletonFrame(col, row) {
  return { sheet: SKELETON_SHEET, x: col * 16, y: row * 16 };
}

// One Skeleton direction, laid out like the player's walk: column 0 is standing, and the cycle
// goes step, standing, step, standing.
function skeletonWalk(row, cycleColumns) {
  return { still: skeletonFrame(0, row), cycle: cycleColumns.map((col) => skeletonFrame(col, row)) };
}

const BAT_SHEET = "assets/enemy/Bat.png";

// The two flying frames of the Bat, side by side in 16x16 cells.
function batFrame(index) {
  return { sheet: BAT_SHEET, x: index * 16, y: 16 };
}

function bombBatFrame(index) {
  return { sheet: BAT_SHEET, x: index * 16, y: 48 };
}

const BOUNCER_SHEET = "assets/enemy/Bouncer.png";
const SPARK_BARK_SHEET = "assets/enemy/Spark Bark.png";

function sparkBarkFrame(index) {
  return { sheet: SPARK_BARK_SHEET, x: index * 16, y: 16, w: 16, h: 32 };
}

// The two hop frames of one Bouncer direction row. y is the top of the row's 32x32 cells.
function bouncerHops(y) {
  return [
    { sheet: BOUNCER_SHEET, x: 0, y: y, w: 32, h: 32 },
    { sheet: BOUNCER_SHEET, x: 32, y: y, w: 32, h: 32 }
  ];
}

// Ghoul art: 16x32 cells, three columns (0 is standing, 1 and 2 are the steps). Rows of 32 pixels:
// walking down, up, right, left, then running down, up, right, left (red eyes).
const GHOUL_SHEET = "assets/enemy/Ghoul.png";

function ghoulFrame(col, row) {
  return { sheet: GHOUL_SHEET, x: col * 16, y: row * 32, w: 16, h: 32 };
}

// One Ghoul direction: the walk row and the run row of that direction. The cycle is the player's:
// step, standing, other step, standing.
function ghoulWalk(walkRow, runRow) {
  const cycle = [1, 0, 2, 0];
  return {
    still: ghoulFrame(0, walkRow),
    cycle: cycle.map((col) => ghoulFrame(col, walkRow)),
    run: cycle.map((col) => ghoulFrame(col, runRow))
  };
}

// Wrap Artist art: 16x32 cells, two columns of steps, rows of 32 pixels walking down, up, right and
// left. Downed, two 16x16 cells at y = 128: the wraps standing in a cone (falling or rising), and heaped.
const WRAP_SHEET = "assets/enemy/Wrap Artist.png";

function wrapFrame(col, row) {
  return { sheet: WRAP_SHEET, x: col * 16, y: row * 32, w: 16, h: 32 };
}

function wrapWalk(row) {
  return { still: wrapFrame(0, row), cycle: [wrapFrame(1, row), wrapFrame(0, row)] };
}

function wrapPile(col) {
  return { sheet: WRAP_SHEET, x: col * 16, y: 128, w: 16, h: 16 };
}

// Duplicannon art: 48x64 cells, nine to a row. The first row is the mirror turning from its pink side
// (column 0) through edge on (4) to its purple side (8). The second is the half ring, sweeping from
// its right side (0) to its left (8). Below them, two 32x32 frames of each orb.
const DUPLICANNON_SHEET = "assets/enemy/Duplicannon.png";
const DUPLICANNON_RING_FRAMES = 96; // one whole swing around it

function duplicannonCells(row) {
  return [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({ sheet: DUPLICANNON_SHEET, x: i * 48, y: row * 64, w: 48, h: 64 }));
}

function duplicannonOrb(y) {
  return [0, 32].map((x) => ({ sheet: DUPLICANNON_SHEET, x, y, w: 32, h: 32 }));
}

// The mirror and ring cells to draw, back to front. The ring crosses in front of the mirror on the
// way from right to left, and behind it on the way back.
function duplicannonLayers(enemy, sprite) {
  const turned = Math.min(1, (enemy.age - enemy.flippedAt) / enemy.type.flips.frames);
  const toPurple = enemy.faceColor === "purple" ? turned : 1 - turned;
  const mirror = sprite.mirror[Math.round(toPurple * 8)];
  const swing = (enemy.age % DUPLICANNON_RING_FRAMES) / DUPLICANNON_RING_FRAMES * 2; // 0 to 2
  const front = swing < 1;
  const ring = sprite.ring[Math.round((front ? swing : 2 - swing) * 8)];
  return front ? [mirror, ring] : [ring, mirror];
}

// Riley art: 16x32 cells in a row at y = 0, all holding his calculator: standing, standing with his
// head one pixel lower (so he breathes), and the calculator raised and lit while he winds up and fires.
// Below, from y = 32, the symbols he fires: 18x12 cells, four to a row, in the order of his
// attack.symbols. Each was drawn pixel by pixel, with a dark outline so it reads on any floor.
const RILEY_SHEET = "assets/enemy/Riley.png";
const RILEY_SYMBOL_FRAMES = ENEMY_TYPES.Riley.attack.symbols.map((name, i) => ({
  sheet: RILEY_SHEET, x: (i % 4) * 18, y: 32 + Math.floor(i / 4) * 12, w: 18, h: 12
}));

function rileyFrame(index) {
  return { sheet: RILEY_SHEET, x: index * 16, y: 0, w: 16, h: 32 };
}

// Peeper Jr. art: eight 16x16 eye frames at y = 16, in the same order as the Spark Bark's. The
// 8x8 shot is at the bottom left, from y = 32.
const PEEPER_SHEET = "assets/enemy/Peeper.png";

function peeperFrame(index) {
  return { sheet: PEEPER_SHEET, x: index * 16, y: 16 };
}

// Demon Knight art: 64x64 cells. Walking is five frames in the top row, shooting is six in the
// second row (two plain, three charging and one firing). The 16x16 shot is at the bottom left.
const DEMON_KNIGHT_SHEET = "assets/enemy/Demon Knight.png";

function knightFrame(col, row) {
  return { sheet: DEMON_KNIGHT_SHEET, x: col * 64, y: row * 64, w: 64, h: 64 };
}

// Moss Wyrm art. The head has a closed and an open frame for each way it looks: 32x48 from the
// front and back, 48x32 from the sides. Then 16x16 body segments, a 32x24 tail that points right,
// and four 8x8 fireball frames.
const MOSS_WYRM_SHEET = "assets/enemy/Moss Wyrm.png";

function wyrmCells(y, w, h) {
  return [0, 1].map((col) => ({ sheet: MOSS_WYRM_SHEET, x: col * w, y, w, h }));
}

// The head for the way the Wyrm is heading, open while it lunges or breathes fire. ay puts the middle
// of the art on the middle of the hitbox.
function wyrmHead(enemy, sprite) {
  const angle = enemy.facingAngle || 0;
  const x = Math.cos(angle);
  const y = Math.sin(angle);
  const side = Math.abs(x) >= Math.abs(y) ? (x >= 0 ? "right" : "left") : (y >= 0 ? "down" : "up");
  const serpent = enemy.memory.serpent;
  const open = enemy.state === "windup" || enemy.state === "attack" || Boolean(serpent && serpent.passing);
  const cell = sprite.heads[side][open ? 1 : 0];
  return { ...cell, ax: cell.w / 2, ay: cell.h / 2 + enemy.width / 2 / sprite.scale };
}

// Blockette art: 16x16 cells, two frames per row: walking down, up, right, left. The shield is on
// the side it faces.
const BLOCKETTE_SHEET = "assets/enemy/Blockette.png";

function blocketteWalk(row) {
  return {
    still: { sheet: BLOCKETTE_SHEET, x: 0, y: row * 16 },
    cycle: [0, 1].map((col) => ({ sheet: BLOCKETTE_SHEET, x: col * 16, y: row * 16 }))
  };
}

// Rackette art. Walking is 16x32 cells, two frames per row: down, up, right, left.
const RACKETTE_SHEET = "assets/enemy/Rackette.png";

function racketteWalk(row, swing) {
  const cell = (col) => ({ sheet: RACKETTE_SHEET, x: col * 16, y: row * 32, w: 16, h: 32 });
  return {
    still: cell(0),
    cycle: [cell(0), cell(1)],
    swing: { sheet: RACKETTE_SHEET, x: 0, ...swing }
  };
}

// Shadow Wizard Money Gang art, one sheet for all three. Each wizard has rows for walking down,
// up, right and left (two frames each), a row of four attack poses (down, right, up, left), and
// the art for its attack:
//   purple  16x16 cells, rows from y = 16, and the magic bolt (16x16) at y = 96
//   yellow  16x32 cells, rows from y = 128, the lightning (16x32, four frames) at y = 288
//   green   32x32 cells, rows from y = 336, the lightning body (16x32, two frames) at y = 496 and
//           the impact (a small one and a big one) at y = 532
const WIZARD_SHEET = "assets/enemy/Shadow Wizard Money Gang.png";
const WIZARD_POSE_ORDER = ["down", "right", "up", "left"]; // the order of an attack pose row

// The walk sets of one wizard colour. w and h are the cell size, firstRow the y of the walk row
// facing down, and poseRow the y of the attack pose row.
function wizardWalk(w, h, firstRow, poseRow) {
  const walk = {};
  ["down", "up", "right", "left"].forEach((dir, row) => {
    const y = firstRow + row * h;
    walk[dir] = {
      still: { sheet: WIZARD_SHEET, x: 0, y: y, w: w, h: h },
      cycle: [0, 1].map((col) => ({ sheet: WIZARD_SHEET, x: col * w, y: y, w: w, h: h })),
      act: { sheet: WIZARD_SHEET, x: WIZARD_POSE_ORDER.indexOf(dir) * w, y: poseRow, w: w, h: h }
    };
  });
  return walk;
}

// Ballrog.png is one row of 46 frames of a full turn: frame 0 faces the screen (the target is
// hidden), and the front swings to the right from there.
const BALLROG_SHEET = "assets/enemy/Ballrog.png";
const BALLROG_FRAMES = Array.from({ length: 46 }, (_, i) => (
  { sheet: BALLROG_SHEET, x: i * 64, y: 0, w: 64, h: 64, ay: 62 }
));

// Digger.png: 24x24 cells. Rows 0 to 3 are him walking down, up, right and left, two frames each;
// rows 4 to 7 are him digging down, up, right and left, four frames each (the boulder is shoveled
// on the last). The boulder is one row of four 16x16 frames at y 192.
const DIGGER_SHEET = "assets/enemy/Digger.png";
const DIGGER_CELL = 24;
const DIGGER_DIG_ROW = 96; // the y of the digging row facing down
function diggerFrame(col, y) {
  return { sheet: DIGGER_SHEET, x: col * DIGGER_CELL, y: y, w: DIGGER_CELL, h: DIGGER_CELL };
}
function diggerWalk() {
  const walk = {};
  ["down", "up", "right", "left"].forEach((dir, row) => {
    const y = row * DIGGER_CELL;
    walk[dir] = {
      still: diggerFrame(0, y),
      cycle: [0, 1].map((col) => diggerFrame(col, y)),
      act: [0, 1, 2, 3].map((col) => diggerFrame(col, DIGGER_DIG_ROW + y))
    };
  });
  return walk;
}

const GUARDENER_SHEET = "assets/enemy/Guardener.png";

function guardenerFrame(x, y) {
  return { sheet: GUARDENER_SHEET, x: x, y: y, w: 80, h: 80 };
}

function guardenerWalkFrame(x, y) {
  return { sheet: GUARDENER_SHEET, x: x, y: y, w: 80, h: 80, ax: 40, ay: 80 };
}

function guardenerSlamFrame(x, y, w, h) {
  return { sheet: GUARDENER_SHEET, x: x, y: y, w: w, h: h, ax: w / 2, ay: h };
}
