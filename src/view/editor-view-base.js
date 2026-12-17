// The editor's colors and small drawing helpers.
// One of the editor's drawing files; editor-view.js has the whole screen and the library. No p5 setup here, only drawing.

// The color of each character where there is no art, and for the swatch on a button.
const EDITOR_CHAR_COLORS = Object.freeze({
  "#": PALETTE.slate,
  ".": PALETTE.night,
  o: PALETTE.black,
  x: PALETTE.grey,
  "+": PALETTE.gold,
  "=": PALETTE.sky,
  ">": PALETTE.hurtRed,
  "@": PALETTE.green,
  C: PALETTE.amber,
  k: PALETTE.highlight,
  $: PALETTE.red,
  J: PALETTE.leaf,
  M: PALETTE.leaf,
  b: PALETTE.peach,
  q: PALETTE.hurtRed,
  "^": PALETTE.silver,
  [WALL_SPIKE_TOOL]: PALETTE.silver,
  "!": PALETTE.orange,
  F: PALETTE.hurtRed,
  W: PALETTE.sky,
  N: PALETTE.green,
  Z: PALETTE.stone,
  S: PALETTE.silver,
  B: PALETTE.mist,
  E: PALETTE.pink,
  K: PALETTE.orange,
  T: PALETTE.peach,
  L: PALETTE.frost,
  P: PALETTE.violet,
  Y: PALETTE.highlight,
  G: PALETTE.green,
  D: PALETTE.red,
  U: PALETTE.gold,
  R: PALETTE.hurtRed,
  A: PALETTE.frost,
  O: PALETTE.red
});

// Tiles that are just the ground or a wall, drawn without a letter when there is no art.
const EDITOR_PLAIN_CHARS = Object.freeze(["#", ".", "o", "x", "+", "=", ">"]);

const EDITOR_ICON_SIZE = 28; // the picture on a palette button
const EDITOR_TOOLTIP_WIDTH = 350;

function editorColor(char) {
  return EDITOR_CHAR_COLORS[char] || PALETTE.grey;
}

// Black or white lettering, whichever shows on this color.
function editorTextColor(color) {
  const brightness = 0.3 * color[0] + 0.59 * color[1] + 0.11 * color[2];
  return brightness > 140 ? PALETTE.black : PALETTE.white;
}

function editorPointerIn(pointer, box) {
  return pointer.x >= box.x && pointer.y >= box.y && pointer.x < box.x + box.w && pointer.y < box.y + box.h;
}

// ---- the game's art

// True once the tile pictures are loaded (they load in setup(), before the title screen).
function editorArtReady() {
  return typeof tileImages !== "undefined" && Boolean(tileImages.floor && tileImages.door && tileImages.pit);
}

// The player model and look the editor draws: the ones chosen for the last run, or the defaults.
function editorPlayerLook() {
  const chosen = typeof game !== "undefined" && game.selectedModel ? game.selectedModel : PLAYER_MODEL_NAMES[0];
  const look = typeof game !== "undefined" && game.appearance ? game.appearance : makeAppearance();
  return { modelName: chosen, appearance: look };
}

// The player standing still, facing the viewer, on the tile whose top left corner is x, y (a tile is
// TILE_SIZE across in whatever scale is set). Does nothing if the player art is not loaded.
function drawEditorPlayer(x, y) {
  const { modelName, appearance } = editorPlayerLook();
  const model = PLAYER_ART[modelName];
  if (!playerSheets[modelName] || !appearanceLayers[modelName]) {
    return false;
  }
  drawPlayerSprite(modelName, appearance, 0, 0, x + (TILE_SIZE - model.spriteW) / 2,
    y + TILE_SIZE - model.spriteH, model.spriteW, model.spriteH);
  return true;
}
