// Which tile art you've drawn for each area and special room. Put the files in
// assets/tiles/<name>/ and list them here (without ".png"). Anything not listed uses the
// dungeon art.
//
// Names: a dungeon's name ("Plant Dungeon", "Ice Dungeon", ...), or "fountain" or "secret".
// Files: Floor, Ceiling, InteriorWall, Walls, Pit, Door, TallWalls, TallDoors.
// TallWalls and TallDoors are laid out like DungeonGiantWalls.png and DungeonGiantDoor.png.
const TILESETS = {
  "Water Dungeon": ["Floor", "Ceiling", "InteriorWall", "Walls", "Pit", "Door", "TallWalls", "TallDoors"],
  // "Ice Dungeon": ["Floor", "Walls"],
  // fountain: ["Floor", "Walls", "Door"],
  // secret: ["Floor"]
};

// Sheets in a folder of their own, named like the usual dungeon art: WaterDungeonFloor.png and so on.
const TILESET_PREFIXES = Object.freeze({ "Water Dungeon": "assets/tiles/waterdungeon/WaterDungeon" });
const PREFIXED_SHEET_NAMES = Object.freeze({ TallWalls: "GiantWalls", TallDoors: "GiantDoor" });

// Tilesets whose pit art has lips on the top and left, not the top and bottom (getPitVariant).
const LEFT_LIP_PITS = Object.freeze(["Water Dungeon"]);

const loadedTilesets = {};

async function loadTilesets() {
  for (const [name, sheets] of Object.entries(TILESETS)) {
    loadedTilesets[name] = LEFT_LIP_PITS.includes(name) ? { pitLeftLips: true } : {};
    for (const sheet of sheets) {
      const key = sheet[0].toLowerCase() + sheet.slice(1); // "InteriorWall" is tileImages.interiorWall
      const prefix = TILESET_PREFIXES[name];
      const path = prefix ? prefix + (PREFIXED_SHEET_NAMES[sheet] || sheet) + ".png" : `assets/tiles/${name}/${sheet}.png`;
      loadedTilesets[name][key] = await loadImageFile(path);
    }
  }
}

// The art for a room. A special room's own tileset wins over its dungeon's. custom says whether
// any of it is your own, which is drawn without the dungeon's tint.
function roomArt(room) {
  const area = loadedTilesets[room.tileset];
  const special = loadedTilesets[room.role];
  return { art: { ...tileImages, ...area, ...special }, custom: Boolean(area || special) };
}
