// What enemies leave behind: gold (and experience, straight to the player).

describe("Enemy drops", function () {
  it("gives elites and the boss a loot table with a source", function () {
    expect(LOOT_TABLES[ENEMY_TYPES.Bouncer.lootTable].source).toBe("elite");
    expect(LOOT_TABLES[ENEMY_TYPES.ShadowWizardGreen.lootTable].source).toBe("elite");
    expect(LOOT_TABLES[ENEMY_TYPES.DemonKnight.lootTable].source).toBe("boss");
  });

  it("pulls drops back inside the room when a wall-passing enemy dies outside it", function () {
    const room = new NormalRoom(0, 0, 640, 400);
    const wyrm = createEnemy("MossWyrm", -200, 900);
    const center = wyrm.getCenter();
    expect(center.x).toBeLessThan(0);
    const inset = room.tileSize;
    for (const coin of dropMoneyFor(wyrm, room, createRng(3))) {
      expect(coin.x).toBeGreaterThanOrEqual(room.x);
      expect(coin.y).toBeLessThanOrEqual(room.y + room.height);
    }
  });

  it("leaves no weapon or item when the run removes a dead elite", function () {
    const room = new NormalRoom(0, 0, 640, 400);
    room.getPlayerSpawn = () => ({ x: 300, y: 200 });
    const run = new Run({ start: room }, "Fire");
    const elite = createEnemy("Bouncer", 100, 100);
    elite.health = 0;
    room.enemies = [elite];
    run.update({ move: new p5.Vector(0, 0), fire: new p5.Vector(0, 0) });
    expect(room.items.length).toBeGreaterThan(0);
    expect(room.items.every((d) => d instanceof MoneyDrop)).toBe(true);
  });
});
