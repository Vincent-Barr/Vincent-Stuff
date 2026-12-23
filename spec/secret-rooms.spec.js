describe("Secret rooms and bombs", function () {
  const make = (seed) => generateDungeonFor(0, { seed, screenX: 0, screenY: 0 });
  const secretOf = (dungeon) => dungeon.rooms.find((r) => r.role === "secret");

  it("adds one hidden room that only a blast opens, from both sides", function () {
    for (let seed = 1; seed <= 15; seed++) {
      const dungeon = make(seed);
      const secret = secretOf(dungeon);
      expect(secret).toBeDefined();
      expect(secret.exits.length).toBe(0);
      const inside = secret.hiddenDoors[0];
      const neighbor = dungeon.rooms[inside.toId];
      const wall = neighbor.hiddenDoors.find((h) => h.toId === secret.id);
      const tile = wall.door.tiles[0];
      const run = { room: neighbor, dungeon };
      expect(openHiddenDoors(run, -999, -999)).toBeFalse();
      expect(openHiddenDoors(run, neighbor.x + (tile.col + 0.5) * neighbor.tileSize,
        neighbor.y + (tile.row + 0.5) * neighbor.tileSize)).toBeTrue();
      expect(neighbor.exits.some((e) => e.toId === secret.id)).toBeTrue();
      expect(secret.exits.some((e) => e.toId === neighbor.id)).toBeTrue();
    }
  });

  it("leave the rest of a seed's layout as it was", function () {
    const names = (rooms) => rooms.filter((r) => r.role !== "secret" && r.role !== "fountain").map((r) => r.template.name);
    const options = { seed: 7, roomCount: 8 };
    expect(names(generateDungeon({ ...options, secretRooms: 1 }).rooms)).toEqual(names(generateDungeon(options).rooms));
  });

  it("uses up bombs from the slot they are in", function () {
    const inventory = new Inventory(8);
    inventory.add(new Bomb(), 2);
    autoEquipBombs(inventory);
    expect(quickSlots(inventory)).toEqual(["bomb", null, null]);
    const room = {};
    const run = { room, dungeon: {}, inHouse: () => false,
      player: { inventory, isDead: () => false, isAirborne: () => false, getCenter: () => ({ x: 1, y: 2 }) } };
    expect(useQuickSlot(run, 0)).toBeTrue();
    expect(room.bombs.length).toBe(1);
    expect(inventory.quantityOf("bomb")).toBe(1);
    expect(useQuickSlot(run, 1)).toBeFalse();
  });
});
