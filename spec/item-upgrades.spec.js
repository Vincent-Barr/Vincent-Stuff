// Weapon and gear upgrades: the table, what an item keeps, the station that sells them, what each
// upgrade does and how a save holds them. Helpers here have their own names so they cannot clash with
// other spec files.

function gearPlayer(mageClass = "Fire") {
  return new Player(100, 100, mageClass, "Tall", undefined, new Profile());
}

function gearEnemy(x, y) {
  const enemy = new Enemy(x, y);
  enemy.spawnTimer = 0;
  enemy.wakeTimer = 0;
  return enemy;
}

function gearStation() {
  return new GearStation(0, 0, "Tinkerer", []);
}

// A copy of the player's wand that has no element of its own, for Attuned.
function plainWeapon(player, kind) {
  const weapon = kind === "melee" ? player.getMeleeWeapon() : player.getRangedWeapon();
  weapon.element = null;
  weapon.elementalType = null;
  return weapon;
}

// Puts a piece of armor on the player, with the given upgrades.
function wear(player, piece, upgrades = []) {
  for (const id of upgrades) {
    piece.addUpgrade(id);
  }
  player.inventory.add(piece);
  player.inventory.equip(piece);
  return piece;
}

describe("ITEM_UPGRADES", function () {
  it("applies to something real, with a name, a description and a whole-number cost", function () {
    expect(ITEM_UPGRADE_IDS.length).toBeGreaterThan(0);
    for (const id of ITEM_UPGRADE_IDS) {
      const upgrade = ITEM_UPGRADES[id];
      expect(["weapon", "melee", "projectile", "head", "body", "legs"]).toContain(upgrade.applies);
      expect(upgrade.name).not.toBe("");
      expect(upgrade.description).not.toBe("");
      expect(Number.isInteger(upgrade.cost) && upgrade.cost > 0).toBe(true);
    }
  });
});

describe("item upgrades on an item", function () {
  it("starts with none and adds each once", function () {
    const sword = gearPlayer().getMeleeWeapon();
    expect(sword.upgrades).toEqual([]);
    expect(sword.addUpgrade("attuned")).toBe(true);
    expect(sword.addUpgrade("attuned")).toBe(false);
    expect(sword.hasUpgrade("attuned")).toBe(true);
  });

  it("can go on the items they are for, and nothing else", function () {
    const player = gearPlayer();
    const sword = player.getMeleeWeapon();
    const wand = player.getRangedWeapon();
    expect(canUpgradeItem(sword, "attuned")).toBe(true); // the starting sword has no element
    expect(canUpgradeItem(wand, "attuned")).toBe(false); // the wand has an element of its own
    expect(canUpgradeItem(plainWeapon(gearPlayer(), "projectile"), "attuned")).toBe(true);
    expect(canUpgradeItem(wand, "piercing")).toBe(true);
    expect(canUpgradeItem(sword, "piercing")).toBe(false);
    expect(canUpgradeItem(new Helmet({ id: "h", name: "Hat" }), "brightHat")).toBe(true);
    expect(canUpgradeItem(new Helmet({ id: "h", name: "Hat" }), "thornRobe")).toBe(false);
    expect(canUpgradeItem(new ChestArmor({ id: "c", name: "Robe" }), "thornRobe")).toBe(true);
    expect(canUpgradeItem(new LegArmor({ id: "l", name: "Legs" }), "springLegs")).toBe(true);
    expect(canUpgradeItem(createCatalogItem("HealthPotion"), "attuned")).toBe(false);
    expect(canUpgradeItem(wand, "noSuchUpgrade")).toBe(false);
  });

  it("lists the upgrades that fit an item in table order", function () {
    const wand = gearPlayer().getRangedWeapon();
    expect(getUpgradesForItem(wand)).toEqual(["piercing", "seeking", "boomerang"]);
    expect(getUpgradesForItem(gearPlayer().getMeleeWeapon())).toEqual(["attuned"]);
    expect(getUpgradesForItem(plainWeapon(gearPlayer(), "projectile"))).toEqual(["attuned", "piercing", "seeking", "boomerang"]);
  });
});

describe("GearStation", function () {
  it("offers upgrades for the weapons the player has, and none for gear they do not wear", function () {
    const player = gearPlayer();
    const rows = gearStation().getRows(player);
    expect(rows.map((row) => row.id)).toEqual(["attuned", "piercing", "seeking", "boomerang"]);
    expect(rows[0].where).toBe("Worn");
    expect(rows[0].itemName).toBe(player.getMeleeWeapon().name);
  });

  it("offers upgrades for armor in the bag and armor worn", function () {
    const player = gearPlayer();
    player.inventory.add(new Helmet({ id: "bag-hat", name: "Bag Hat" }));
    wear(player, new LegArmor({ id: "worn-legs", name: "Worn Legs" }));
    const rows = gearStation().getRows(player);
    expect(rows.find((row) => row.id === "springLegs").where).toBe("Worn");
    expect(rows.find((row) => row.id === "brightHat").where).toBe("In bag");
    expect(rows.filter((row) => row.id === "thornRobe").length).toBe(0);
  });

  it("sells an upgrade for Thrills, taking them and adding the upgrade together", function () {
    const player = gearPlayer();
    player.gainXp(ITEM_UPGRADES.piercing.cost + 7);
    const wand = player.getRangedWeapon();
    const result = gearStation().buy(player, wand, "piercing");
    expect(result).toEqual({
      success: true, reason: "ok", id: "piercing", cost: ITEM_UPGRADES.piercing.cost, itemName: wand.name
    });
    expect(player.xp).toBe(7);
    expect(wand.hasUpgrade("piercing")).toBe(true);
    expect(gearStation().getRows(player).find((row) => row.id === "piercing").owned).toBe(true);
  });

  it("charges nothing and sells nothing when the player cannot pay", function () {
    const player = gearPlayer();
    player.gainXp(ITEM_UPGRADES.piercing.cost - 1);
    const wand = player.getRangedWeapon();
    const result = gearStation().buy(player, wand, "piercing");
    expect(result.reason).toBe("xp");
    expect(player.xp).toBe(ITEM_UPGRADES.piercing.cost - 1);
    expect(wand.hasUpgrade("piercing")).toBe(false);
  });

  it("will not sell one twice, or one that does not fit, or for an item the player does not have", function () {
    const player = gearPlayer();
    player.gainXp(1000);
    const station = gearStation();
    const wand = player.getRangedWeapon();
    expect(station.buy(player, wand, "piercing").success).toBe(true);
    expect(station.buy(player, wand, "piercing").reason).toBe("owned");
    expect(station.buy(player, player.getMeleeWeapon(), "piercing").reason).toBe("item");
    expect(station.buy(player, createWeapon("Fireballer"), "piercing").reason).toBe("item");
    expect(station.buy(player, wand, "noSuchUpgrade").reason).toBe("unknown");
    expect(player.xp).toBe(1000 - ITEM_UPGRADES.piercing.cost);
  });

  it("is made from a template line with gearStation: true, and every overworld has one", function () {
    const npc = createNpcFromTemplate({ name: "Tinkerer", col: 1, row: 1, dialogue: [], gearStation: true }, 10, 10);
    expect(npc instanceof GearStation).toBe(true);
    for (const template of [OVERWORLD_FIRST_MEADOW, OVERWORLD_AUTUMN_HOLLOW, OVERWORLD_ASHEN_PEAK]) {
      expect(template.npcs.filter((n) => n.gearStation === true).length).toBe(1, template.name);
    }
  });
});

describe("GearStationMenu", function () {
  it("opens for a gear station only, and closes", function () {
    const menu = new GearStationMenu();
    expect(menu.open(new Npc(0, 0, "Someone", []))).toBe(false);
    expect(menu.open(gearStation())).toBe(true);
    expect(menu.getSpeakerName()).toBe("Tinkerer");
    menu.close();
    expect(menu.isActive()).toBe(false);
  });

  it("moves the highlight round the rows and buys the highlighted upgrade", function () {
    const player = gearPlayer();
    player.gainXp(1000);
    const menu = new GearStationMenu();
    menu.open(gearStation());
    menu.moveCursor(-1, player);
    expect(menu.index).toBe(3); // wrapped to the last of four rows: Boomerang
    expect(menu.buyHighlighted(player).id).toBe("boomerang");
    expect(menu.message).toBe(player.getRangedWeapon().name + " now has Boomerang.");
    menu.buyHighlighted(player);
    expect(menu.message).toBe(player.getRangedWeapon().name + " has Boomerang already.");
  });

  it("says what is missing when the player cannot pay, and reacts to the shop's keys", function () {
    const player = gearPlayer();
    const menu = new GearStationMenu();
    menu.open(gearStation());
    expect(performGearStationAction(menu, player, null)).toBe(false);
    expect(performGearStationAction(menu, player, { type: "buy" })).toBe(true);
    expect(menu.message).toBe("Not enough Thrills. Attuned costs " + ITEM_UPGRADES.attuned.cost + ".");
    expect(performGearStationAction(menu, player, { type: "row", step: 1 })).toBe(true);
    expect(menu.index).toBe(1);
    expect(performGearStationAction(menu, player, { type: "close" })).toBe(true);
    expect(menu.isActive()).toBe(false);
  });
});

describe("weapon upgrades", function () {
  const dir = () => new p5.Vector(1, 0);

  it("Piercing lets a shot pass through one more enemy", function () {
    const player = gearPlayer();
    const wand = player.getRangedWeapon();
    const before = player.makeShot(dir(), wand).pierce;
    wand.addUpgrade("piercing");
    expect(player.makeShot(dir(), wand).pierce).toBe(before + 1);
  });

  it("Seeking makes a shot curve toward enemies", function () {
    const player = gearPlayer();
    const wand = player.getRangedWeapon();
    expect(player.makeShot(dir(), wand).homing).toBe(0);
    wand.addUpgrade("seeking");
    expect(player.makeShot(dir(), wand).homing).toBeCloseTo(SEEKING_HOMING);
  });

  it("Boomerang makes a shot turn back, with a range of its own when the weapon has none", function () {
    const player = gearPlayer();
    const wand = player.getRangedWeapon();
    const plain = player.makeShot(dir(), wand);
    expect(plain.returns).toBe(false);
    wand.addUpgrade("boomerang");
    const shot = player.makeShot(dir(), wand);
    expect(shot.returns).toBe(true);
    expect(shot.range).toBe(wand.range > 0 ? wand.range : BOOMERANG_RANGE);
  });

  it("a weapon's hits carry its own element's effect for any mage, and Attuned changes nothing for it", function () {
    const player = gearPlayer("Ice");
    const fireWand = createWeapon("Fireballer");
    const shot = player.makeShot(dir(), fireWand);
    expect(shot.statusElement).toBe("Fire");
    expect(shot.statusBonus).toBe(1); // not the player's own element, so no longer
    expect(player.makeShot(dir(), createWeapon("Freezer")).statusBonus).toBe(CLASS_DURATION_BONUS);
  });

  it("Attuned gives a weapon with no element of its own the player's element and its longer effect", function () {
    const player = gearPlayer("Ice");
    const plain = plainWeapon(player, "projectile");
    expect(player.makeShot(dir(), plain).statusElement).toBe(null);
    plain.addUpgrade("attuned");
    const shot = player.makeShot(dir(), plain);
    expect(shot.statusElement).toBe("Ice");
    expect(shot.statusBonus).toBe(CLASS_DURATION_BONUS);
  });

  it("Attuned works for a plain melee weapon too", function () {
    const player = gearPlayer("Mind");
    const sword = plainWeapon(player, "melee");
    expect(player.statusElementFor(sword, sword.element)).toBe(null);
    sword.addUpgrade("attuned");
    expect(player.statusElementFor(sword, sword.element)).toBe("Mind");
    expect(player.statusElementFor(createWeapon("Fireballer"), "Fire")).toBe("Fire");
    expect(player.statusElementFor(null, null)).toBe(null);
  });
});

describe("gear upgrades", function () {
  it("a Bright Hat makes every element's effect last longer, and a plain hit nothing", function () {
    const player = gearPlayer("Fire");
    const plainBonus = player.getStatusBonus("Ice");
    const classBonus = player.getStatusBonus("Fire");
    wear(player, new Helmet({ id: "hat", name: "Hat" }), ["brightHat"]);
    expect(player.getStatusBonus("Ice")).toBeCloseTo(plainBonus * BRIGHT_HAT_BONUS);
    expect(player.getStatusBonus("Fire")).toBeCloseTo(classBonus * BRIGHT_HAT_BONUS);
    expect(player.getStatusBonus(null)).toBe(1);
  });

  it("a hat that is only in the bag does nothing", function () {
    const player = gearPlayer("Fire");
    const hat = new Helmet({ id: "hat", name: "Hat" });
    hat.addUpgrade("brightHat");
    player.inventory.add(hat);
    expect(player.getStatusBonus("Ice")).toBe(1);
  });

  it("Thorns burst the player's element onto the enemies around them when they are hit", function () {
    for (const worn of [false, true]) {
      const floor = new NormalRoom(0, 0, 400, 208);
      const player = gearPlayer("Ice");
      player.pos.set(150, 80);
      if (worn) {
        wear(player, new ChestArmor({ id: "robe", name: "Robe" }), ["thornRobe"]);
      }
      const near = gearEnemy(190, 80);
      const far = gearEnemy(150 + ELEMENT_BURST_RADIUS + 60, 80);
      floor.enemies = [near, far];
      player.takeDamage(1, new p5.Vector(1, 0));
      player.update(floor);
      expect(near.statuses.has("Ice")).toBe(worn);
      expect(far.statuses.has("Ice")).toBe(false);
    }
  });

  it("Spring Legs make the player jump higher", function () {
    const plain = gearPlayer();
    expect(plain.jump()).toBe(true);
    const springy = gearPlayer();
    wear(springy, new LegArmor({ id: "legs", name: "Legs" }), ["springLegs"]);
    expect(springy.jump()).toBe(true);
    expect(springy.vz).toBeCloseTo(plain.vz * SPRING_LEGS_JUMP);
  });
});

describe("saving item upgrades", function () {
  it("keeps a weapon's and a piece of armor's upgrades through saving and loading", function () {
    const wand = createWeapon("Fireballer");
    wand.addUpgrade("piercing");
    wand.addUpgrade("seeking");
    const hat = new Helmet({ id: "hat", name: "Hat", defense: 1 });
    hat.addUpgrade("brightHat");
    const wandCopy = itemFromSave(JSON.parse(JSON.stringify(itemToSave(wand))));
    const hatCopy = itemFromSave(JSON.parse(JSON.stringify(itemToSave(hat))));
    expect(wandCopy.upgrades).toEqual(["piercing", "seeking"]);
    expect(hatCopy.upgrades).toEqual(["brightHat"]);
  });

  it("saves nothing extra for an item with no upgrades, and drops ones that no longer fit", function () {
    expect("upgrades" in itemToSave(createWeapon("Fireballer"))).toBe(false);
    const entry = itemToSave(createWeapon("Fireballer"));
    entry.upgrades = ["piercing", "springLegs", "nope", "piercing", 7];
    expect(itemFromSave(entry).upgrades).toEqual(["piercing"]);
  });
});

describe("item information", function () {
  it("names the upgrades an item has", function () {
    const wand = createWeapon("Fireballer");
    expect(inventoryItemInformation(wand).some((line) => line.startsWith("Upgrades"))).toBe(false);
    wand.addUpgrade("seeking");
    wand.addUpgrade("attuned");
    expect(inventoryItemInformation(wand)).toContain("Upgrades: Seeking, Attuned");
  });
});
