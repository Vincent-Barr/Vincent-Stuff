// The item catalog: the one place named items are defined.
// Shared helpers live in helpers.js.

describe("ITEM_CATALOG", function () {
  const names = Object.keys(ITEM_CATALOG);

  it("defines a large juice distinct from the regular heart berry juice", function () {
    const small = createCatalogItem("HealthPotion");
    const normal = createCatalogItem("NormalPotion");
    expect(normal.id).toBe("normal-potion");
    expect(normal.name).toBe("Large Heart Berry Juice");
    expect(small.name).toBe("Heart Berry Juice");
    expect(normal.healthRestore).toBeGreaterThan(small.healthRestore);
    expect(ITEM_CATALOG.NormalPotion.price).toBeGreaterThan(ITEM_CATALOG.HealthPotion.price);
  });

  it("gives every item a whole-number price above 0", function () {
    for (const name of names) {
      expect(Number.isInteger(ITEM_CATALOG[name].price)).toBe(true);
      expect(ITEM_CATALOG[name].price).toBeGreaterThan(0);
    }
  });

  it("makes an Item for every row, with a name, and a brand new one each time", function () {
    for (const name of names) {
      const first = createCatalogItem(name);
      expect(first instanceof Item).toBe(true);
      expect(first.name.length).toBeGreaterThan(0);
      expect(createCatalogItem(name)).not.toBe(first);
    }
  });

  it("gives every row its own item id, so an id finds one price", function () {
    const ids = names.map((name) => createCatalogItem(name).id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("finds a price by item id", function () {
    for (const name of names) {
      expect(catalogPriceOf(createCatalogItem(name))).toBe(ITEM_CATALOG[name].price);
    }
  });

  it("knows no price for an item that is not in it, or for gold", function () {
    expect(catalogPriceOf(new Item({ id: "rock", name: "Rock" }))).toBe(null);
    expect(catalogPriceOf(new Gold())).toBe(null);
  });

  it("refuses an unknown name, including names every object has", function () {
    expect(function () { createCatalogItem("Nonsense"); }).toThrowError(RangeError);
    expect(function () { createCatalogItem("toString"); }).toThrowError(RangeError);
  });

  it("has a row for every weapon in weapons.js, so each one can be bought", function () {
    for (const weaponName of Object.keys(WEAPON_DEFS)) {
      expect(names).toContain(weaponName);
    }
  });

  it("is what the debug menu hands out", function () {
    const catalogIds = names.map((name) => createCatalogItem(name).id);
    for (const entry of DEBUG_ITEMS) {
      expect(catalogIds).toContain(entry.make().id);
    }
  });
});

describe("street clothes", function () {
  it("every new player starts with nothing worn, whatever the class", function () {
    for (const mageClass of ELEMENTS) {
      const player = new Player(0, 0, mageClass);
      for (const slot of ["head", "body", "legs"]) {
        expect(player.inventory.getEquipped(slot)).toBeNull();
      }
      expect(player.getDefense()).toBe(0);
    }
  });
});
