// Key codes by name, and which keys do what in the menus. To change a menu control, change it in
// MENU_KEYS. The controls for playing are in key-bindings.js.
const KEY = Object.freeze({
  BACKSPACE: 8, TAB: 9, ENTER: 13, ESCAPE: 27, SPACE: 32, PAGE_UP: 33, PAGE_DOWN: 34,
  LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, DELETE: 46,
  A: 65, D: 68, E: 69, F: 70, Q: 81, S: 83, V: 86, W: 87, X: 88, Y: 89, Z: 90,
  LEFT_META: 91, RIGHT_META: 93, F3: 114, F4: 115, FIREFOX_META: 224
});

const MENU_KEYS = Object.freeze({
  // Moving around any menu (the inventory also follows the movement keys in key-bindings.js)
  up: Object.freeze([KEY.UP, KEY.W]),
  down: Object.freeze([KEY.DOWN, KEY.S]),
  left: Object.freeze([KEY.LEFT, KEY.A]),
  right: Object.freeze([KEY.RIGHT, KEY.D]),
  // Choosing
  confirm: Object.freeze([KEY.ENTER, KEY.SPACE]),
  buy: Object.freeze([KEY.ENTER, KEY.SPACE, KEY.F]), // shop, stations and the skill choice
  // Leaving
  back: Object.freeze([KEY.ESCAPE, KEY.BACKSPACE]), // the title screen's menus
  close: Object.freeze([KEY.ESCAPE, KEY.X]), // shop and stations
  cancel: Object.freeze([KEY.ESCAPE]), // debug menu
  // Tabs and pages
  previousTab: Object.freeze([KEY.Q]),
  nextTab: Object.freeze([KEY.E, KEY.TAB]),
  switchMode: Object.freeze([KEY.TAB]), // buy or sell, and the next skill on the skill choice
  pageUp: Object.freeze([KEY.PAGE_UP]),
  pageDown: Object.freeze([KEY.PAGE_DOWN]),
  // Inventory
  useItem: Object.freeze([KEY.ENTER]),
  dropItem: Object.freeze([KEY.X])
});

// Whether a key press is one of MENU_KEYS[name]. letter is the typed character in lower case, for
// the menus that also go by it.
function isMenuKey(name, keyCode, letter) {
  return MENU_KEYS[name].some((code) => code === keyCode
    || (code >= KEY.A && code <= KEY.Z && letter === String.fromCharCode(code).toLowerCase()));
}
