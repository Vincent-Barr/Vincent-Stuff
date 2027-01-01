describe("Plant, Water and Plasma starting weapons", function () {
  const open = { collidesWithWall: () => false, isPitAt: () => false };
  const right = () => new p5.Vector(1, 0);

  it("gives each new class its weapon", function () {
    const names = { Plant: "Pollinator", Water: "Dropper", Plasma: "Needler" };
    for (const mageClass of Object.keys(names)) {
      const player = new Player(0, 0, mageClass);
      expect(player.getActiveWeapon() && player.inventory.getEquipped(WEAPON_SLOT_NAMES[1]).name).toBe(names[mageClass]);
    }
  });

  it("streams needles while the key is held", function () {
    const player = new Player(0, 0, "Plasma");
    let shots = 0;
    for (let i = 0; i < 70; i++) {
      if (player.fire(right())) shots++;
      player.update({ ...open, getPitAt: () => null });
      player.fireCooldown = Math.max(0, player.fireCooldown);
    }
    expect(shots).toBeGreaterThan(5);
  });

  it("bounces a drop, then breaks it", function () {
    const drop = new DropProjectile(0, 0, right(), 2, 3.5);
    let frames = 0;
    while (drop.alive && frames < 200) { drop.update(open); frames++; }
    expect(drop.bounces).toBe(DROP_BOUNCES);
  });

  it("turns a charged drop into a puddle after one bounce", function () {
    const drop = new DropProjectile(0, 0, right(), 2, 3.5);
    applyChargeEffect(drop, "splash");
    while (!drop.puddle) drop.update(open);
    expect(drop.bounces).toBe(2);
    for (let i = 0; i < PUDDLE_FRAMES; i++) drop.update(open);
    expect(drop.alive).toBeFalse();
  });

  it("throws four petals at a time from a charged flower", function () {
    const flower = new Projectile(0, 0, right(), 2, 4);
    applyChargeEffect(flower, "bloom");
    for (let i = 0; i < BLOOM_INTERVAL; i++) flower.update(open);
    expect(flower.spawned.length).toBe(4);
  });

  it("keeps the flower flying until it hits a wall, with full-range petals", function () {
    const flower = new Projectile(0, 0, right(), 2, 4);
    flower.range = 120;
    applyChargeEffect(flower, "bloom");
    for (let i = 0; i < 200; i++) flower.update(open);
    expect(flower.alive).toBeTrue();
    expect(flower.spawned[0].range).toBe(120);
    flower.update({ collidesWithWall: () => true });
    expect(flower.alive).toBeFalse();
  });

  it("sprays short-range needles inside a cone", function () {
    const player = new Player(0, 0, "Plasma");
    for (let i = 0; i < 50; i++) {
      const needle = player.makeShot(right(), createWeapon("Needler"));
      expect(needle.range).toBe(72);
      expect(Math.abs(Math.atan2(needle.vel.y, needle.vel.x))).toBeLessThanOrEqual(Math.PI / 12);
    }
  });
});
