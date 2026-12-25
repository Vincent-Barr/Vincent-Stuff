// Which tile art you've drawn for each area and special room. Put the files in
// assets/tiles/<name>/ and list them here (without ".png"). Anything not listed uses the
// dungeon art.
//
// Names: a dungeon's name ("Plant Dungeon", "Ice Dungeon", ...), or "fountain" or "secret".
// Files: Floor, Ceiling, InteriorWall, Walls, Pit, Door, TallWalls, TallDoors.
// TallWalls and TallDoors are laid out like DungeonGiantWalls.png and DungeonGiantDoor.png.
const TILESETS = {
  // "Ice Dungeon": ["Floor", "Walls"],
  // fountain: ["Floor", "Walls", "Door"],
  // secret: ["Floor"]
};

const loadedTilesets = {};

async function loadTilesets() {
  for (const [name, sheets] of Object.entries(TILESETS)) {
    loadedTilesets[name] = {};
    for (const sheet of sheets) {
      const key = sheet[0].toLowerCase() + sheet.slice(1); // "InteriorWall" is tileImages.interiorWall
      loadedTilesets[name][key] = await loadImageFile(`assets/tiles/${name}/${sheet}.png`);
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
