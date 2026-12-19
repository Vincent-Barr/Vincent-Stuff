describe("HeartBerry", function () {
  it("a regular berry is one new heart, and a small one counts toward the next", function () {
    const profile = new Profile();
    expect(new HeartBerry().giveTo(profile)).toBe(true);
    expect(profile.bonusHearts).toBe(1);
    for (let i = 0; i < BERRIES_PER_HEART; i++) {
      new HeartBerry({ small: true }).giveTo(profile);
    }
    expect(profile.bonusHearts).toBe(2);
    expect(profile.smallBerries).toBe(0);
  });

  it("has its own id and name for each size", function () {
    expect(new HeartBerry().id).toBe("heart-berry");
    expect(new HeartBerry({ small: true }).id).toBe("small-heart-berry");
    expect(new HeartBerry({ small: true }).name).toBe("Small Heart Berry");
  });

  it("from a fixed source counts only once for a profile, and a berry with no source always counts", function () {
    const profile = new Profile();
    expect(new HeartBerry({ sourceKey: "boss:Test" }).giveTo(profile)).toBe(true);
    expect(new HeartBerry({ sourceKey: "boss:Test" }).giveTo(profile)).toBe(false);
    expect(profile.bonusHearts).toBe(1);
    expect(new HeartBerry().giveTo(profile)).toBe(true);
    expect(new HeartBerry().giveTo(profile)).toBe(true);
    expect(profile.bonusHearts).toBe(3);
  });
});

describe("picking a heart berry up", function () {
  it("gives it to the profile at once and leaves the bag alone", function () {
    const profile = new Profile();
    const player = new Player(50, 50, "Fire", "Tall", undefined, profile);
    const room = new NormalRoom(0, 0, 160, 160);
    room.items = [new ItemDrop(52, 52, new HeartBerry())];
    const bagBefore = player.inventory.slots.filter((slot) => slot.inspect() !== null).length;

    expect(pickupItemDrops(player, room).length).toBe(1);

    expect(room.items).toEqual([]);
    expect(profile.bonusHearts).toBe(1);
    expect(player.maxHealth).toBe(BASE_HEALTH + HEART_HEALTH);
    expect(player.inventory.slots.filter((slot) => slot.inspect() !== null).length).toBe(bagBefore);
  });

  it("works with a full bag", function () {
    const profile = new Profile();
    const player = new Player(50, 50, "Fire", "Tall", undefined, profile);
    const room = new NormalRoom(0, 0, 160, 160);
    while (player.inventory.canAdd(createCatalogItem("ApprenticeHood"))) {
      player.inventory.add(createCatalogItem("ApprenticeHood"));
    }
    room.items = [new ItemDrop(52, 52, new HeartBerry({ small: true }))];
    expect(pickupItemDrops(player, room).length).toBe(1);
    expect(profile.smallBerries).toBe(1);
  });

  it("leaves a berry the player is not touching", function () {
    const profile = new Profile();
    const player = new Player(50, 50, "Fire", "Tall", undefined, profile);
    const room = new NormalRoom(0, 0, 160, 160);
    room.items = [new ItemDrop(120, 120, new HeartBerry())];
    expect(pickupItemDrops(player, room)).toEqual([]);
    expect(profile.bonusHearts).toBe(0);
    expect(room.items.length).toBe(1);
  });
});

describe("a boss's heart berry", function () {
  const bossName = Object.keys(ENEMY_TYPES).find((name) => ENEMY_TYPES[name].boss);

  it("is left by a boss, once for each kind of boss in the whole save", function () {
    const profile = new Profile();
    const room = new NormalRoom(0, 0, 160, 160);
    const boss = new Enemy(60, 60, bossName);
    const drops = dropHeartBerryFor(boss, room, profile);
    expect(drops.length).toBe(1);
    expect(drops[0].item instanceof HeartBerry).toBe(true);
    expect(drops[0].item.small).toBe(false);

    drops[0].item.giveTo(profile); // picked up
    expect(dropHeartBerryFor(new Enemy(60, 60, bossName), room, profile)).toEqual([]);
  });

  it("is still there if the player left the room without picking it up", function () {
    const profile = new Profile();
    const room = new NormalRoom(0, 0, 160, 160);
    expect(dropHeartBerryFor(new Enemy(60, 60, bossName), room, profile).length).toBe(1);
    expect(dropHeartBerryFor(new Enemy(60, 60, bossName), room, profile).length).toBe(1);
  });

  it("is not left by an ordinary enemy", function () {
    const room = new NormalRoom(0, 0, 160, 160);
    expect(dropHeartBerryFor(new Enemy(60, 60, "Jelly"), room, new Profile())).toEqual([]);
  });
});

describe("the profile and found berries", function () {
  it("remembers the berries it has found through saving and loading", function () {
    const profile = new Profile();
    profile.claimBerry("boss:Test");
    profile.addSmallBerry();
    const copy = Profile.fromJSON(JSON.parse(JSON.stringify(profile.toJSON())));
    expect(copy.hasFoundBerry("boss:Test")).toBe(true);
    expect(copy.smallBerries).toBe(1);
  });

  it("ignores damaged data about found berries", function () {
    const profile = Profile.fromJSON({ foundBerries: ["a", "a", "", 5, null, "b"] });
    expect(profile.foundBerries).toEqual(["a", "b"]);
  });

  it("forgets them all in a wipe", function () {
    const profile = new Profile();
    profile.claimBerry("boss:Test");
    profile.addHeartBerry();
    profile.reset();
    expect(profile.foundBerries).toEqual([]);
    expect(profile.bonusHearts).toBe(0);
  });

  it("will not claim an empty or repeated source", function () {
    const profile = new Profile();
    expect(profile.claimBerry("")).toBe(false);
    expect(profile.claimBerry("x")).toBe(true);
    expect(profile.claimBerry("x")).toBe(false);
  });
});
