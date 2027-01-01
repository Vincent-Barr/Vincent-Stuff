// The item catalog: every named item the game can hand out outside of loot tables, written once.
// Shops sell from it (model/npcs/shop.js), the debug menu gives from it, and the first dungeon's
// starting pickups are made from it. Weapons are defined in weapons.js (createWeapon); this table
// holds a row for each one that can be bought, so its price lives here too.
// No p5 drawing calls, so Jasmine can test it without a canvas.
// Load after items.js, inventory.js and weapons.js, and before player.js (which gives the starting
// armor).
//
// To add an item: add a row. make() must build a NEW item each time it is called, because things
// that do not stack (weapons, armor) are one object each. price is the gold a shop charges (a
// shop's stock entry can set its own); it must be a whole number above 0.
const ITEM_CATALOG = Object.freeze({
  Bomb: { price: 40, make: () => new Bomb() },
  HealthPotion: {
    price: 150,
    make: () => new Consumable({
      id: "health-potion",
      name: "Heart Berry Juice",
      maxStackSize: 5,
      healthRestore: 2,
      description: "Heals a full heart."
    })
  },
  NormalPotion: {
    price: 250,
    make: () => new Consumable({
      id: "normal-potion",
      name: "Large Heart Berry Juice",
      maxStackSize: 5,
      healthRestore: 4,
      description: "Heals two full hearts."
    })
  },
  ApprenticeHood: {
    price: 200,
    make: () => new Helmet({ id: "apprentice-hood", name: "Apprentice Hood" })
  },
  ApprenticeRobe: {
    price: 300,
    make: () => new ChestArmor({
      id: "apprentice-robe",
      name: "Apprentice Robe",
      description: "A light robe with a plain cut."
    })
  },
  ApprenticeTrousers: {
    price: 250,
    make: () => new LegArmor({ id: "apprentice-trousers", name: "Apprentice Trousers" })
  },
  IronHelm: {
    price: 600,
    make: () => new Helmet({ id: "iron-helm", name: "Iron Helm" })
  },
  IronChestplate: {
    price: 1000,
    make: () => new ChestArmor({ id: "iron-chestplate", name: "Iron Chestplate" })
  },
  IronGreaves: {
    price: 750,
    make: () => new LegArmor({ id: "iron-greaves", name: "Iron Greaves" })
  },
  EmberHat: {
    price: 250,
    make: () => new Helmet({
      id: "ember-hat",
      name: "Ember Hat",
      description: "The Fire mage's hat."
    })
  },
  EmberRobe: {
    price: 350,
    make: () => new ChestArmor({
      id: "ember-robe",
      name: "Ember Robe",
      description: "The Fire mage's robe."
    })
  },
  EmberLeggings: {
    price: 300,
    make: () => new LegArmor({
      id: "ember-leggings",
      name: "Ember Leggings",
      description: "The Fire mage's leggings."
    })
  },
  FrostHat: {
    price: 250,
    make: () => new Helmet({
      id: "frost-hat",
      name: "Frost Hat",
      description: "The Ice mage's hat."
    })
  },
  FrostRobe: {
    price: 350,
    make: () => new ChestArmor({
      id: "frost-robe",
      name: "Frost Robe",
      description: "The Ice mage's robe."
    })
  },
  FrostLeggings: {
    price: 300,
    make: () => new LegArmor({
      id: "frost-leggings",
      name: "Frost Leggings",
      description: "The Ice mage's leggings."
    })
  },
  DreamHat: {
    price: 250,
    make: () => new Helmet({
      id: "dream-hat",
      name: "Dream Hat",
      description: "The Mind mage's hat."
    })
  },
  DreamRobe: {
    price: 350,
    make: () => new ChestArmor({
      id: "dream-robe",
      name: "Dream Robe",
      description: "The Mind mage's robe."
    })
  },
  DreamLeggings: {
    price: 300,
    make: () => new LegArmor({
      id: "dream-leggings",
      name: "Dream Leggings",
      description: "The Mind mage's leggings."
    })
  },
  DefaultSword: { price: 300, make: () => createWeapon("DefaultSword") },
  IceSpike: { price: 900, make: () => createWeapon("IceSpike") },
  BurnBall: { price: 900, make: () => createWeapon("BurnBall") },
  BrainstormFist: { price: 900, make: () => createWeapon("BrainstormFist") },
  Fireballer: { price: 750, make: () => createWeapon("Fireballer") },
  Freezer: { price: 750, make: () => createWeapon("Freezer") },
  Dreamcatcher: { price: 750, make: () => createWeapon("Dreamcatcher") },
  Pollinator: { price: 750, make: () => createWeapon("Pollinator") },
  Dropper: { price: 750, make: () => createWeapon("Dropper") },
  Needler: { price: 750, make: () => createWeapon("Needler") }
});

// A new copy of a catalog item, by its name in ITEM_CATALOG.
function createCatalogItem(name) {
  const def = Object.prototype.hasOwnProperty.call(ITEM_CATALOG, name) ? ITEM_CATALOG[name] : undefined;
  if (def === undefined) {
    throw new RangeError("unknown catalog item: " + name);
  }
  return def.make();
}

let catalogPricesById = null; // built the first time it is needed

// The catalog price of an item, found by its id (the catalog is keyed by name). null for an item
// that is not in the catalog.
function catalogPriceOf(item) {
  if (catalogPricesById === null) {
    catalogPricesById = new Map();
    for (const def of Object.values(ITEM_CATALOG)) {
      catalogPricesById.set(def.make().id, def.price);
    }
  }
  return catalogPricesById.has(item.id) ? catalogPricesById.get(item.id) : null;
}
