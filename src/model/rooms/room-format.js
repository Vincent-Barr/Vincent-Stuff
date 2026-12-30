// The compact room format. A room can be given as terrain plus a list of things, in place of rows:
//
//   {
//     name: "moat-bats",
//     role: "normal",
//     terrain: ["7#2+7#", "#14.#", ...],   // only # . o x + = >  (a number repeats the character)
//     things: [ { type: "Bat", col: 5, row: 4 }, { type: "Chest", col: 8, row: 8 } ]
//   }
//
// A thing is named by its enemy type (ENEMY_TYPES) or by one of THING_CHARS, so new enemy types need no
// letter. A flying enemy may be placed over a pit. expandRoomTemplate turns this into the rows form the
// parser and validator read, so both formats work side by side. No p5 drawing calls.
// Load after room-chars.js and before the room-template files.

const TERRAIN_CHARS = "#.ox%t~+=>";
const THING_CHARS = Object.freeze({
  PlayerStart: "@", Chest: "C", Key: "k", LockedChest: "$", SmallBerry: "h", PrizeBox: "*", HeartFountain: "j", FuryFountain: "y", SwiftFountain: "z", Barrel: "b", Keg: "q",
  Spikes: "^", FireTrap: "!", FuryShrine: "F", SwiftnessShrine: "W", RenewalShrine: "N"
});

// Enemy types that have been renamed, so rooms saved under an old name still load.
const RENAMED_ENEMIES = Object.freeze({ Mummy: "WrapArtist", MirrorSprite: "Duplicannon" });

// The character the rows form uses for an enemy type. A type without a letter in ENEMY_CHARS is given
// one from Unicode's private use area, so there is no limit on how many types there can be.
function enemyChar(typeName) {
  const found = Object.keys(ENEMY_CHARS_BY_LETTER).find((ch) => ENEMY_CHARS_BY_LETTER[ch] === typeName);
  if (found !== undefined) {
    return found;
  }
  const ch = String.fromCharCode(0xE000 + ENEMY_TYPE_NAMES.indexOf(typeName));
  ENEMY_CHARS[ch] = typeName;
  return ch;
}

// "3#2." -> "###.."
function decodeTerrainRow(text) {
  return text.replace(/(\d+)(\D)/g, (all, count, ch) => ch.repeat(Number(count)));
}

// "###.." -> "3#2."
function encodeTerrainRow(row) {
  return row.replace(/(\D)\1+/g, (run, ch) => run.length + ch);
}

// Decorations are placed by hand: a template's decor is [{ type, col, row }], apart from the terrain,
// so one can lie under an enemy. A torch hangs on a wall with floor below it; the rest lie on floor.
const DECOR_TYPES = Object.freeze(
  ["torch", "moss", "roots", "crack", "pebbles", "puddle", "bones", "cobweb", "scorch", "ash", "ember"]);

// Whether a decoration may be where it is, in a room drawn as these rows (strings or arrays).
function decorFits(rows, { type, col, row }) {
  const at = (r) => (rows[r] ? rows[r][col] : undefined);
  const floorLike = (ch) => ch !== undefined && !["#", "x", "o", "b", "q"].includes(ch)
    && !["+", "=", ">"].includes(ch);
  if (!DECOR_TYPES.includes(type)) {
    return false;
  }
  return type === "torch" ? at(row) === "#" && floorLike(at(row + 1)) : floorLike(at(row));
}

// A template in the rows form. One already in that form is returned as it is. Anything wrong with the
// compact form is listed in formatProblems, for validateRoomTemplates to report. airborne holds the
// fliers placed over pits, which the rows cannot show: [{ type, col, row }].
function expandRoomTemplate(template) {
  if (!template || !Array.isArray(template.terrain)) {
    return template;
  }
  const { terrain, things = [], ...rest } = template;
  const problems = [];
  const grid = terrain.map((line) => Array.from(decodeTerrainRow(String(line))));
  if (grid.some((row) => row.some((ch) => !TERRAIN_CHARS.includes(ch)))) {
    problems.push("terrain can only use " + TERRAIN_CHARS.split("").join(" "));
  }
  const airborne = [];
  const taken = new Set();
  for (const thing of things) {
    const { type: savedType, col, row } = thing || {};
    const type = RENAMED_ENEMIES[savedType] || savedType;
    const where = type + " at column " + col + ", row " + row;
    const isEnemy = ENEMY_TYPE_NAMES.includes(type);
    if (!isEnemy && !Object.prototype.hasOwnProperty.call(THING_CHARS, type)) {
      problems.push("unknown thing " + where);
    } else if (!grid[row] || grid[row][col] === undefined) {
      problems.push(where + " is outside the room");
    } else if (taken.has(col + "," + row)) {
      problems.push(where + " shares its tile with another thing");
    } else if (grid[row][col] === "o" && isEnemy && ENEMY_TYPES[type].flies) {
      airborne.push({ type, col, row });
    } else if (grid[row][col] !== ".") {
      problems.push(where + " must be on floor (only fliers can be over a pit)");
    } else {
      grid[row][col] = isEnemy ? enemyChar(type) : THING_CHARS[type];
    }
    taken.add(col + "," + row);
  }
  const expanded = { ...rest, rows: grid.map((row) => row.join("")) };
  if (airborne.length > 0) {
    expanded.airborne = airborne;
  }
  if (problems.length > 0) {
    expanded.formatProblems = problems;
  }
  return expanded;
}

// The compact form of a template in the rows form: { terrain, things }.
function compactRoomRows(rows, airborne = []) {
  const things = [];
  const terrain = rows.map((text, row) => encodeTerrainRow(Array.from(text).map((ch, col) => {
    if (TERRAIN_CHARS.includes(ch)) {
      return ch;
    }
    const type = ENEMY_CHARS[ch] || Object.keys(THING_CHARS).find((name) => THING_CHARS[name] === ch);
    if (type === undefined) {
      return ch; // left for the validator to report
    }
    things.push({ type, col, row });
    return ".";
  }).join("")));
  return { terrain, things: things.concat(airborne.map((thing) => ({ ...thing }))) };
}
