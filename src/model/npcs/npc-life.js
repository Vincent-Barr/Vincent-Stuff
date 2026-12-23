// How townsfolk look and move. Looks are character creator choices (see appearance.js), drawn with the
// player's sheets. No p5 drawing calls, so Jasmine can test it.

const NPC_WANDER_RADIUS = 32; // pixels from where the NPC started, each way
const NPC_WALK_SPEED = 0.4;
const NPC_WALK_FRAMES = 40; // how long one stroll lasts
const NPC_STEPS = Object.freeze({ down: [0, 1], up: [0, -1], right: [1, 0], left: [-1, 0] });

function npcLook(body, shirt, pants, eyes = "#000000", model = "Tall") {
  return Object.freeze({ model, appearance: Object.freeze({ body, shirt, pants, eyes }) });
}

// Skin, shirt, pants, eyes. Any hex color works, NES palette or not; skin just cannot be black,
// which would swallow the outlines.
const NPC_LOOKS = Object.freeze({
  Mentor: npcLook("#b58cff", "#2000b2", "#000000"),
  Keeper: npcLook("#7ed957", "#306141", "#503000"),
  Tinkerer: npcLook("#5fc9d8", "#c37100", "#794100", "#000000", "Short"),
  Wanderer: npcLook("#6fa8ff", "#386d00", "#794100"),
  Gardener: npcLook("#9be36b", "#ebebeb", "#794100", "#4161fb", "Short"),
  Scout: npcLook("#ffb347", "#49aa10", "#503000", "#000000", "Short"),
  Mage: npcLook("#f3a6e0", "#4161fb", "#2000b2", "#4161fb"),
  Trader: npcLook("#c68642", "#b21030", "#503000"),
  Customer: npcLook("#ffe566", "#db4161", "#797979", "#000000", "Short"),
  Elder: npcLook("#a9c4b5", "#b2b2b2", "#797979"),
  Harvester: npcLook("#ff8a70", "#ebd320", "#794100"),
  Herbalist: npcLook("#d9b3ff", "#49a269", "#306141"),
  Pilgrim: npcLook("#4fd1a5", "#ebebeb", "#c37100", "#000000", "Short"),
  Healer: npcLook("#8fd3ff", "#ffffff", "#db4161"),
  Smith: npcLook("#e0554f", "#797979", "#000000"),
  Apprentice: npcLook("#ffdba2", "#61a2ff", "#794100", "#000000", "Short"),
  Hermit: npcLook("#b8d44a", "#503000", "#503000"),
  Veteran: npcLook("#8d5524", "#a23000", "#000000"),
  Traveler: npcLook("#40c4c4", "#e35100", "#503000"),
  Lookout: npcLook("#f2c9a0", "#4161fb", "#000000", "#4161fb", "Short"),
  Innkeeper: npcLook("#ff7fa8", "#c37100", "#503000"),
  Patron: npcLook("#9aa5f0", "#9a2079", "#000000", "#000000", "Short"),
  Quartermaster: npcLook("#d8a878", "#386d00", "#000000")
});

// Turns the NPC toward a point, along whichever axis is farther off.
function faceNpcToward(npc, point) {
  const from = npc.getCenter();
  const dx = point.x - from.x;
  const dy = point.y - from.y;
  if (Math.abs(dx) > Math.abs(dy)) {
    npc.facing = dx > 0 ? "right" : "left";
  } else {
    npc.facing = dy > 0 ? "down" : "up";
  }
  npc.walkFrames = 0;
}

// True when every tile the box touches is plain floor: no walls, trees, houses, pits, doors or
// dungeon entrances.
function isAllFloor(room, box) {
  const ts = room.tileSize;
  const lastX = box.x + box.w - 1;
  const lastY = box.y + box.h - 1;
  // Sample a tile apart, and always the far edge, so no tile in between is skipped.
  for (let y = box.y; ; y = Math.min(y + ts, lastY)) {
    for (let x = box.x; ; x = Math.min(x + ts, lastX)) {
      if (room.tileAtPixel(x, y) !== TILE.FLOOR) {
        return false;
      }
      if (x === lastX) {
        break;
      }
    }
    if (y === lastY) {
      return true;
    }
  }
}

// Whether a wandering NPC may stand at x, y: near home, a tile of clear floor around it (so it
// never blocks a doorway or a narrow way), and on nobody.
function npcCanStand(npc, room, player, x, y) {
  if (Math.abs(x - npc.home.x) > NPC_WANDER_RADIUS || Math.abs(y - npc.home.y) > NPC_WANDER_RADIUS) {
    return false;
  }
  const margin = room.tileSize;
  const around = { x: x - margin, y: y - margin, w: npc.length + margin * 2, h: npc.width + margin * 2 };
  if (!isAllFloor(room, around)) {
    return false;
  }
  const box = { x, y, w: npc.length, h: npc.width };
  return !rectsOverlap(box, player.getBounds())
    && room.npcs.every((other) => other === npc || !rectsOverlap(box, other.getBounds()));
}

// One frame: wanderers stroll and rest, and stop when the player comes to talk.
function updateNpcs(room, player, rng = Math.random) {
  for (const npc of room.npcs || []) {
    const near = npc.isPlayerNear(player);
    if (!npc.wander) {
      if (!near) {
        npc.facing = "down";
      }
      continue;
    }
    if (near) {
      npc.walkFrames = 0;
      continue;
    }
    if (npc.walkFrames > 0) {
      const [dx, dy] = NPC_STEPS[npc.facing];
      const x = npc.pos.x + dx * NPC_WALK_SPEED;
      const y = npc.pos.y + dy * NPC_WALK_SPEED;
      if (npcCanStand(npc, room, player, x, y)) {
        npc.pos.x = x;
        npc.pos.y = y;
        npc.walkFrames--;
      } else {
        npc.walkFrames = 0;
      }
    } else if (rng() < 0.012) {
      npc.facing = Object.keys(NPC_STEPS)[Math.floor(rng() * 4)];
      npc.walkFrames = NPC_WALK_FRAMES;
    }
  }
}
