describe("dungeon rooms", () => {
  it("never belong to two dungeons, apart from the borrowing placeholders", () => {
    const [brick, water, fire] = DUNGEON_DEFINITIONS;
    const all = [...brick.rooms, ...water.rooms, ...fire.rooms];
    expect(new Set(all).size).toBe(all.length);
  });
});

describe("waterfalls", () => {
  it("are in the Water Dungeon's rooms, on the north wall above floor", () => {
    const dungeon = generateDungeonFor(1, { rng: createRng(5), seed: 5 });
    const withFalls = dungeon.rooms.filter((room) => room.waterfalls.length > 0);
    expect(withFalls.length).toBeGreaterThan(0);
    for (const room of withFalls) {
      for (const { col, row } of room.waterfalls) {
        expect(room.getTile(col, row)).toBe(TILE.WALL);
        expect([TILE.FLOOR, TILE.WATER]).toContain(room.getTile(col, row + 1));
      }
    }
  });
});
