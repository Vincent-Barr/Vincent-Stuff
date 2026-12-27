// What each character in a room template means, and the small questions about characters that the parser
// and the validator ask. No p5 drawing calls. Load after room.js and enemy-types.js.

// What each character in a template means. Enemy letters stand on floor. A + is a door:
// it is a wall until the generator opens it. A = is the way out to the overworld (start rooms
// only): it is open from the start, and never needs another room next to it. A > is the door to
// the next area (boss rooms only): it is shut until the room is cleared, and no other room is
// ever placed against it. A C is a treasure chest standing on floor. A k is a key lying on the floor
// (key rooms only) and a $ a locked chest standing on it (chest rooms only): the dungeon decides
// their color when it is built, and matches every chest to a key, see dungeon-locks.js. b and q are
// barrels and powder kegs. ^ and ! are spike and fire traps; adjacent ones form a trap strip. F, W
// and N are shrines of Fury, Swiftness and Renewal; a room can have only one shrine.
const ROOM_CHARS = Object.freeze({
  "#": TILE.WALL,
  ".": TILE.FLOOR,
  o: TILE.PIT,
  t: TILE.BRAMBLE,
  "~": TILE.WATER,
  x: TILE.INTERIOR_WALL,
  "%": TILE.TALL_BLOCK,
  "+": TILE.WALL,
  "=": TILE.OVERWORLD_EXIT,
  ">": TILE.DOOR_CLOSED,
  C: TILE.FLOOR,
  h: TILE.FLOOR,
  "*": TILE.FLOOR,
  j: TILE.FLOOR,
  y: TILE.FLOOR,
  z: TILE.FLOOR,
  k: TILE.FLOOR,
  $: TILE.FLOOR,
  b: TILE.BARREL,
  q: TILE.KEG,
  "^": TILE.FLOOR,
  "!": TILE.FLOOR,
  F: TILE.FLOOR,
  W: TILE.FLOOR,
  N: TILE.FLOOR
});
const TRAP_CHARS = Object.freeze({ "^": "spikes", "!": "fire" });
const SHRINE_CHARS = Object.freeze({ F: "fury", W: "swiftness", N: "renewal" });
const ENEMY_CHARS_BY_LETTER = Object.freeze({
  J: "Jelly",
  M: "BigJelly",
  Z: "Ghoul",
  S: "Skeleton",
  B: "Bat",
  E: "PeeperJr",
  K: "Bouncer",
  T: "SparkBark",
  D: "DemonKnight",
  g: "MossWyrm",
  U: "BrassWidow",
  L: "Blockette",
  P: "ShadowWizardPurple",
  Y: "ShadowWizardYellow",
  G: "ShadowWizardGreen",
  R: "Ballrog",
  A: "Rackette",
  O: "BombBat",
  H: "Digger",
  Q: "SplashJelly",
  V: "Guardener",
  I: "Radish",
  X: "HypnoJelly",
  m: "MetalJelly",
  r: "Riley",
  s: "Duplicannon",
  u: "WrapArtist"
});
// Every character that means an enemy: the letters above, plus any that room-format.js gives out.
const ENEMY_CHARS = { ...ENEMY_CHARS_BY_LETTER };
// The enemy letters that may turn up on their own (not the editor-only ones). Random pools use these.
const NATURAL_ENEMY_CHARS = Object.freeze(
  Object.keys(ENEMY_CHARS).filter((ch) => naturalEnemyTypeNames().includes(ENEMY_CHARS[ch])).join("")
);
const DOOR_CHAR = "+";
const OVERWORLD_EXIT_CHAR = "=";
const ONWARD_DOOR_CHAR = ">";
const PLAYER_START_CHAR = "@";
const CHEST_CHAR = "C";
const SMALL_BERRY_CHAR = "h";
const PRIZE_BOX_CHAR = "*"; // hovers over floor
const FOUNTAIN_CHARS = Object.freeze({ j: "heart", y: "fury", z: "swift" });
const KEY_CHAR = "k"; // a key room has exactly one
const LOCKED_CHEST_CHAR = "$"; // a chest room has exactly one
// start: where a dungeon begins. normal: any ordinary room. boss: the last room. key: holds a key.
// chest: holds a locked chest. A key room and a chest room are ordinary rooms in every other way.
const ROOM_ROLES = Object.freeze(["start", "normal", "boss", "key", "chest", "secret", "fountain"]);
const SIDE_LABELS = Object.freeze({ N: "north", E: "east", S: "south", W: "west" });
// The biggest a room or house may be, in tiles: two screens each way. The camera follows the player
// around anything bigger than the view.
const ROOM_MAX_COLS = 80;
const ROOM_MAX_ROWS = 50;
const DOOR_WIDTH = 2; // tiles. Every door is this wide so any two doors can meet.

function isWalkableChar(ch) {
  return ch === "." || ch === CHEST_CHAR || ch === SMALL_BERRY_CHAR || ch === PRIZE_BOX_CHAR || Object.prototype.hasOwnProperty.call(FOUNTAIN_CHARS, ch) || ch === KEY_CHAR || ch === LOCKED_CHEST_CHAR
    || ch === PLAYER_START_CHAR
    || ch === OVERWORLD_EXIT_CHAR || ENEMY_CHARS[ch] !== undefined
    || TRAP_CHARS[ch] !== undefined || SHRINE_CHARS[ch] !== undefined;
}

function isPathingEnemyChar(ch) {
  const type = ENEMY_TYPES[ENEMY_CHARS[ch]];
  return type !== undefined && type.move === "patrol";
}
