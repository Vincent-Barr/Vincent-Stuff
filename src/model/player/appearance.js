// Character appearance (#23). No p5 drawing calls, so Jasmine can test it without a canvas.
// Cosmetic only: nothing here changes the player's stats.
// Load this after player-models.js and before game.js and player.js.

// Order matters: it is the order of the rows on the customization screen.
// "body" tints the playermodel's own sprite sheet. The other three are layers drawn on top, in the
// order given by APPEARANCE_LAYER_ORDER in view/player-art.js.
const APPEARANCE_PARTS = Object.freeze(["body", "eyes", "shirt", "pants"]);

// Every part is a hex color like "#f0d0b0". The color picker and the hex box both produce these.
const DEFAULT_APPEARANCE = Object.freeze({
  body: "#ffdba2",
  eyes: "#4141ff",
  shirt: "#4161fb",
  pants: "#794100"
});

// Aseprite's NES palette, laid out as the character creator shows it: the same 4 columns and 14 rows
// as the palette window. The two black cells at the top left are one wide swatch.
const NES_PALETTE_GRID = Object.freeze([
  Object.freeze(["#000000", "#000000", "#797979", "#a2a2a2"]),
  Object.freeze(["#305182", "#4192c3", "#61d3e3", "#a2fff3"]),
  Object.freeze(["#306141", "#49a269", "#71e392", "#a2ffcb"]),
  Object.freeze(["#386d00", "#49aa10", "#71f341", "#a2f3a2"]),
  Object.freeze(["#386900", "#51a200", "#9aeb00", "#cbf382"]),
  Object.freeze(["#495900", "#8a8a00", "#ebd320", "#fff392"]),
  Object.freeze(["#794100", "#c37100", "#ffa200", "#ffdba2"]),
  Object.freeze(["#a23000", "#e35100", "#ff7930", "#ffcbba"]),
  Object.freeze(["#b21030", "#db4161", "#ff61b2", "#ffbaeb"]),
  Object.freeze(["#9a2079", "#db41c3", "#f361ff", "#e3b2ff"]),
  Object.freeze(["#6110a2", "#9241f3", "#a271ff", "#c3b2ff"]),
  Object.freeze(["#2800ba", "#4141ff", "#5182ff", "#a2baff"]),
  Object.freeze(["#2000b2", "#4161fb", "#61a2ff", "#92d3ff"]),
  Object.freeze(["#797979", "#b2b2b2", "#ebebeb", "#ffffff"])
]);
// Each color once, row by row. Every part uses the same list.
const NES_PALETTE = Object.freeze([...new Set(NES_PALETTE_GRID.flat())]);
const APPEARANCE_PALETTES = Object.freeze({
  body: NES_PALETTE,
  eyes: NES_PALETTE,
  shirt: NES_PALETTE,
  pants: NES_PALETTE
});

// Turns "#F1C299", "f1c299", "#fc9" or " #fc9 " into "#f1c299". Returns null if it is not a
// real hex color, so a typo in the hex box can never reach the drawing code.
function normalizeHex(text) {
  if (typeof text !== "string") {
    return null;
  }
  let hex = text.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(hex)) {
    hex = hex.split("").map((digit) => digit + digit).join("");
  }
  if (!/^[0-9a-fA-F]{6}$/.test(hex)) {
    return null;
  }
  return "#" + hex.toLowerCase();
}

function isValidHex(text) {
  return normalizeHex(text) !== null;
}

// "#f1c299" -> [241, 194, 153]. Returns null for anything that is not a hex color.
function hexToRgb(text) {
  const hex = normalizeHex(text);
  if (hex === null) {
    return null;
  }
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16)
  ];
}

// Returns a new, complete appearance. Missing or invalid colors fall back to the default,
// and valid ones are cleaned up into "#rrggbb", so a bad value can never reach the drawing code.
function makeAppearance(choices = {}) {
  const appearance = {};
  for (const part of APPEARANCE_PARTS) {
    appearance[part] = normalizeHex(choices[part]) || DEFAULT_APPEARANCE[part];
  }
  return appearance;
}

// Returns a new appearance with one part set to a new color. An unknown part or an invalid
// color leaves the appearance unchanged.
function setAppearanceColor(appearance, part, hex) {
  const result = makeAppearance(appearance);
  const color = normalizeHex(hex);
  if (!APPEARANCE_PARTS.includes(part) || color === null) {
    return result;
  }
  result[part] = color;
  return result;
}

// RGB color of one part, as [r, g, b].
function getAppearanceColor(appearance, part) {
  return hexToRgb(makeAppearance(appearance)[part]);
}

// Where a part's current color is in its palette, or -1 if it is not one of the palette colors.
function getPaletteIndex(appearance, part) {
  const palette = APPEARANCE_PALETTES[part];
  return palette === undefined ? -1 : palette.indexOf(makeAppearance(appearance)[part]);
}

// The [column, row] of a part's color in the grid, or null. One gray is in the grid twice, so
// remembered says which cell was picked, and is used while it still holds the part's color.
function getPaletteCell(appearance, part, remembered = null) {
  const color = makeAppearance(appearance)[part];
  if (remembered !== null && NES_PALETTE_GRID[remembered[1]][remembered[0]] === color) {
    return remembered;
  }
  for (let row = 0; row < NES_PALETTE_GRID.length; row++) {
    const column = NES_PALETTE_GRID[row].indexOf(color);
    if (column !== -1) {
      return [column, row];
    }
  }
  return null;
}

// The cell one swatch across (dx) or down (dy) from cell, wrapping round at the edges. With no cell
// (a color that is not in the grid) it is the first one.
function movePaletteCell(cell, dx, dy = 0) {
  if (cell === null) {
    return [0, 0];
  }
  const wrap = (i, n) => ((i % n) + n) % n;
  const width = NES_PALETTE_GRID[0].length;
  const color = NES_PALETTE_GRID[cell[1]][cell[0]];
  const row = wrap(cell[1] + dy, NES_PALETTE_GRID.length);
  let column = wrap(cell[0] + dx, width);
  // moving across a wide swatch steps over all of it
  while (dx !== 0 && NES_PALETTE_GRID[row][column] === color) {
    column = wrap(column + dx, width);
  }
  return [column, row];
}
