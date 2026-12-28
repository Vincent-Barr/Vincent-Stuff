// Bombs and the three equip slots used with the 1, 2 and 3 keys. A dropped bomb lies where the player
// stood, then blows up like a powder keg (self-damage included) and opens any hidden doorway in reach.
// No p5 drawing calls.

const BOMB_FUSE = 90; // frames
const QUICK_SLOTS = 3;
const BOMB_STARTING_COUNT = 3;

class Bomb extends Consumable {
  constructor(options = {}) {
    super({ id: "bomb", name: "Bomb", value: 40, maxStackSize: 9,
      description: "Drops at your feet. Watch out for the blast.", ...options });
  }
}

// The item ids in the three slots, null for an empty one.
function quickSlots(inventory) {
  inventory.quickSlots = inventory.quickSlots || new Array(QUICK_SLOTS).fill(null);
  return inventory.quickSlots;
}

// Puts a consumable in a slot, taking it out of any other. False for anything else.
function equipQuickSlot(inventory, index, item) {
  if (!(item instanceof Consumable) || !(index >= 0 && index < QUICK_SLOTS)) {
    return false;
  }
  const slots = quickSlots(inventory);
  slots.forEach((id, i) => { if (id === item.id) slots[i] = null; });
  slots[index] = item.id;
  return true;
}

// Bombs the player is carrying but has not slotted go into a free slot.
function autoEquipBombs(inventory) {
  const slots = quickSlots(inventory);
  if (!slots.includes("bomb") && slots.includes(null) && inventory.quantityOf("bomb") > 0) {
    slots[slots.indexOf(null)] = "bomb";
  }
}

// Uses what is in a slot. Bombs can only be dropped inside a dungeon.
function useQuickSlot(run, index) {
  const { player, room } = run;
  const id = quickSlots(player.inventory)[index];
  const found = id ? player.inventory.findById(id)[0] : null;
  if (!found || player.isDead()) {
    return false;
  }
  const item = found.item;
  if (item instanceof Bomb) {
    if (run.dungeon === null || run.inHouse() || player.isAirborne()) {
      return false;
    }
    const center = player.getCenter();
    room.bombs = room.bombs || [];
    room.bombs.push({ x: center.x, y: center.y, timer: BOMB_FUSE });
  } else if (!item.applyTo(player)) {
    return false;
  } else if (item.keptWhenUsed) {
    return true;
  }
  player.inventory.remove(id, 1);
  return true;
}

// Opens every hidden doorway of the room with a tile within reach of a blast, from both sides.
function openHiddenDoors(run, x, y) {
  const room = run.room;
  const ts = room.tileSize;
  const reached = (room.hiddenDoors || []).filter((hidden) => hidden.door.tiles.some(({ col, row }) =>
    Math.hypot(room.x + (col + 0.5) * ts - x, room.y + (row + 0.5) * ts - y) <= KEG_RADIUS));
  for (const hidden of reached) {
    const other = run.dungeon.rooms[hidden.toId];
    const back = other.hiddenDoors.find((h) => h.door.index === hidden.toDoor);
    room.openDoor(hidden.door, hidden.toId, hidden.toDoor);
    other.openDoor(back.door, back.toId, back.toDoor);
    room.hiddenDoors = room.hiddenDoors.filter((h) => h !== hidden);
    other.hiddenDoors = other.hiddenDoors.filter((h) => h !== back);
  }
  return reached.length > 0;
}

// Counts the fuses down and sets off the bombs that are due.
function updateBombs(run) {
  autoEquipBombs(run.player.inventory);
  const room = run.room;
  if (!room.bombs || room.bombs.length === 0) {
    return;
  }
  room.bombs.forEach((bomb) => bomb.timer--);
  const due = room.bombs.filter((bomb) => bomb.timer <= 0);
  room.bombs = room.bombs.filter((bomb) => bomb.timer > 0);
  for (const bomb of due) {
    explode(run, bomb.x, bomb.y);
    if (openHiddenDoors(run, bomb.x, bomb.y)) {
      run.sounds.push("secret");
    }
  }
}
