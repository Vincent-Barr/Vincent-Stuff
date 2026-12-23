// Fountains and the portable glass. A fountain room's fountain fills the glass, which holds one kind of
// drink, up to three; another kind replaces what is left. The glass sits in an equip slot (bombs.js).
// No p5 drawing calls.

const GLASS_CAPACITY = 3;
const FOUNTAIN_REACH = 44; // pixels from the fountain's middle
const DRINKS = Object.freeze({
  heart: Object.freeze({ label: "Heart Berry Juice", short: "Juice", heal: 2, buff: null }),
  fury: Object.freeze({ label: "Fury", short: "Fury", heal: 0, buff: "fury" }),
  swift: Object.freeze({ label: "Swiftness", short: "Swift", heal: 0, buff: "swiftness" })
});

class Glass extends Consumable {
  constructor({ drink = null, count = 0 } = {}) {
    super({ id: "glass", name: "Glass", value: 0, maxStackSize: 1,
      description: "Holds one kind of drink, up to three. Fill it at a fountain." });
    this.drink = DRINKS[drink] ? drink : null;
    this.count = this.drink ? Math.max(0, Math.min(GLASS_CAPACITY, count)) : 0;
    this.keptWhenUsed = true; // drinking empties it, but the glass stays
  }

  fill(drink) {
    this.drink = drink;
    this.count = GLASS_CAPACITY;
  }

  canUse(target) {
    return this.count > 0 && target !== null && typeof target === "object"
      && (DRINKS[this.drink].heal === 0 || target.health < target.maxHealth);
  }

  applyTo(target) {
    if (!this.canUse(target)) {
      return false;
    }
    const drink = DRINKS[this.drink];
    if (drink.buff === null) {
      target.health = Math.min(target.maxHealth, target.health + drink.heal);
    } else {
      target.shrineBuff = { kind: drink.buff, frames: SHRINES[drink.buff].frames };
    }
    this.count--;
    return true;
  }
}

// The glass the player carries, or null.
function carriedGlass(inventory) {
  const found = inventory.findById("glass")[0];
  return found ? found.item : null;
}

// The room's fountain within reach of the player, or null.
function fountainNear(player, room) {
  const c = player.getCenter();
  return (room.fountains || []).find((f) => Math.hypot(c.x - f.x, c.y - f.y) <= FOUNTAIN_REACH) || null;
}

// Fills the glass at the fountain next to the player, giving them a glass if they have none.
// Returns the fountain used, or null.
function useFountain(player, room) {
  const fountain = fountainNear(player, room);
  if (fountain === null || player.isDead()) {
    return null;
  }
  let glass = carriedGlass(player.inventory);
  if (glass === null) {
    glass = new Glass();
    player.inventory.add(glass);
    glass = carriedGlass(player.inventory);
    if (glass === null) {
      return null; // the bag is full
    }
  }
  glass.fill(fountain.drink);
  return fountain;
}
