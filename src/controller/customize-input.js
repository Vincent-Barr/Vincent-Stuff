// Keys and clicks in the character creator (the customization screen). Q and E pick the part of the
// look (body, eyes, shirt, pants), WASD or the arrows move round the color grid, H starts typing a
// hex code, and Enter or Space starts the run. A click picks a part or a color.

// Where the clickable things are on the 1280x720 screen. menu-view.js draws them here.
const CUSTOMIZE_TABS = Object.freeze({ x: 560, y: 254, w: 250, h: 80, gap: 24 });
const CUSTOMIZE_GRID = Object.freeze({ x: 870, y: 254, cellW: 70, cellH: 28 });

const CUSTOMIZE_KEYS = Object.freeze({
  q: { type: "part", step: -1 },
  e: { type: "part", step: 1 },
  w: { type: "color", dx: 0, dy: -1 },
  s: { type: "color", dx: 0, dy: 1 },
  a: { type: "color", dx: -1, dy: 0 },
  d: { type: "color", dx: 1, dy: 0 },
  arrowup: { type: "color", dx: 0, dy: -1 },
  arrowdown: { type: "color", dx: 0, dy: 1 },
  arrowleft: { type: "color", dx: -1, dy: 0 },
  arrowright: { type: "color", dx: 1, dy: 0 },
  h: { type: "hex" },
  enter: { type: "done" },
  " ": { type: "done" }
});

// What a key does, or null for any other key.
function getCustomizeAction(key) {
  const k = String(key).toLowerCase();
  return Object.hasOwn(CUSTOMIZE_KEYS, k) ? { ...CUSTOMIZE_KEYS[k] } : null;
}

// What is under the pointer: { type: "part", index }, { type: "swatch", column, row } or null.
function getCustomizeClick(x, y) {
  const tabs = CUSTOMIZE_TABS;
  const step = tabs.h + tabs.gap;
  const index = Math.floor((y - tabs.y) / step);
  if (x >= tabs.x && x < tabs.x + tabs.w && index >= 0 && index < APPEARANCE_PARTS.length
      && y - tabs.y - index * step < tabs.h) {
    return { type: "part", index };
  }
  const column = Math.floor((x - CUSTOMIZE_GRID.x) / CUSTOMIZE_GRID.cellW);
  const row = Math.floor((y - CUSTOMIZE_GRID.y) / CUSTOMIZE_GRID.cellH);
  const colors = NES_PALETTE_GRID[row];
  if (colors === undefined || colors[column] === undefined) {
    return null;
  }
  return { type: "swatch", column, row };
}

// Keys while a hex code is being typed (after H). The hex digits 0-9 and A-F type, Backspace deletes
// one, Enter applies the code and Escape gives up. W, S and the rest do nothing then, since A and D
// are hex digits themselves. Returns { type: "digit", digit }, { type: "backspace" },
// { type: "apply" }, { type: "cancel" }, or null for any other key.
function getHexEntryAction(key) {
  if (key === "Enter") {
    return { type: "apply" };
  }
  if (key === "Escape") {
    return { type: "cancel" };
  }
  if (key === "Backspace") {
    return { type: "backspace" };
  }
  if (typeof key === "string" && key.length === 1 && /[0-9a-fA-F]/.test(key)) {
    return { type: "digit", digit: key.toLowerCase() };
  }
  return null;
}
