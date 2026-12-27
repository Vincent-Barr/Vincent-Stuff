// Tile types: what each tile IS. Which sprite it gets is decided by the view.
// No p5 drawing calls, so Jasmine can test it without a canvas.

// The grid already uses 0 for floor and 1 for wall, so existing rooms keep working.
const TILE = Object.freeze({
  FLOOR: 0,
  WALL: 1,
  PIT: 2,
  DOOR_CLOSED: 3,
  DOOR_OPEN: 4,
  INTERIOR_WALL: 5,
  DUNGEON_ENTRANCE: 6, // overworld only: walking onto it leads into a dungeon
  HOUSE: 7, // overworld only: the roof and walls of a house
  HOUSE_DOOR: 8, // a house's door, outside or inside: walking onto it goes through
  OVERWORLD_EXIT: 9, // a start room's way out to the overworld: always open
  BARREL: 10, // breaks when hit, and sometimes drops gold (dungeon-hazards.js)
  KEG: 11, // a powder keg: blows up when hit, hurting everything near it
  BRAMBLE: 12, // a thorny thicket: solid until Fire burns it away
  WATER: 13, // too deep to walk in (falls like a pit) until Ice freezes it
  ICE_BRIDGE: 14, // frozen water, walked on like floor
  TALL_BLOCK: 20 // like INTERIOR_WALL (the short block), but twice as high
});

// solid: blocks walking, shots and sight.
// hazard: a pit. Walkers that end up over it fall in, but shots and sight pass over it, and
// enemies keep out of it on their own. Only a shove (or a flier) takes anything over one.
// partOfWall: counts as part of the outer wall when working out edges and corners.
// breakable: a shot or the sword breaks it, and it turns into floor (see dungeon-hazards.js).
// drillable: something drilling underground (see skills.js) passes through. Only the walls inside a
// room are: the outer wall, doors and houses are not.
// To add a tile type, add it to TILE and give it an entry here.
// How high each block is. In a dungeon room the player can jump onto one. CLIMB_SLACK is how far
// below the top still counts, so a normal jump (16) has a short window to make the tall block.
const BLOCK_HEIGHTS = Object.freeze({ [TILE.INTERIOR_WALL]: 8, [TILE.TALL_BLOCK]: 16 });
const CLIMB_SLACK = 2;
const ELEVATION_STEP = 16; // pixels for each level of raised ground; a jump climbs one

const TILE_PROPERTIES = Object.freeze({
  [TILE.BRAMBLE]: { solid: true, partOfWall: false },
  [TILE.WATER]: { solid: false, partOfWall: false, hazard: true },
  [TILE.ICE_BRIDGE]: { solid: false, partOfWall: false },
  [TILE.TALL_BLOCK]: { solid: true, partOfWall: false, drillable: true },
  [TILE.FLOOR]: { solid: false, partOfWall: false },
  [TILE.WALL]: { solid: true, partOfWall: true },
  [TILE.PIT]: { solid: false, partOfWall: false, hazard: true },
  [TILE.DOOR_CLOSED]: { solid: true, partOfWall: true },
  [TILE.DOOR_OPEN]: { solid: false, partOfWall: true },
  [TILE.INTERIOR_WALL]: { solid: true, partOfWall: false, drillable: true },
  [TILE.DUNGEON_ENTRANCE]: { solid: false, partOfWall: false },
  [TILE.HOUSE]: { solid: true, partOfWall: false },
  [TILE.HOUSE_DOOR]: { solid: false, partOfWall: false },
  // set in the outer wall, like an open door
  [TILE.OVERWORLD_EXIT]: { solid: false, partOfWall: true },
  [TILE.BARREL]: { solid: true, partOfWall: false, drillable: true, breakable: true },
  [TILE.KEG]: { solid: true, partOfWall: false, drillable: true, breakable: true }
});