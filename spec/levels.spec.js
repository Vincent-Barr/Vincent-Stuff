describe("Dungeon levels", function () {
  it("put one, three and three dungeons behind the entrances", function () {
    const names = [0, 1, 2].map((level) => dungeonsForLevel(level).map((n) => DUNGEON_DEFINITIONS[n].name));
    expect(names).toEqual([["Brick Dungeon"], ["Plant Dungeon", "Plasma Dungeon", "Water Dungeon"],
      ["Fire Dungeon", "Mind Dungeon", "Ice Dungeon"]]);
  });

  it("make a different dungeon behind each entrance of an overworld, and move on from any of them", function () {
    const overworlds = createOverworlds(0, 0);
    const asked = [];
    const factory = (entrance, from, seed) => {
      asked.push(seed);
      return generateDungeonFor(dungeonsForLevel(from.index)[entrancesLeftToRight(from)
        .findIndex((e) => e.id === entrance.id)], { seed, screenX: 0, screenY: 0 });
    };
    const run = new Run(null, MAGE_CLASSES[0], PLAYER_MODEL_NAMES[0], undefined, overworlds, factory);
    run.stage = 1;
    run.overworld = overworlds[1];
    for (const entrance of entrancesLeftToRight(overworlds[1])) {
      run.enterRoom(run.overworld);
      expect(run.enterDungeon(entrance)).toBeTrue();
    }
    expect(new Set(asked).size).toBe(3);
    run.enterRoom(run.dungeon.boss);
    expect(run.advance()).toBeTrue();
    expect(run.stage).toBe(2);
  });
});
