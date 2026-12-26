describe("Bestiary", function () {
  it("has a page for every enemy", function () {
    for (const name of Object.keys(ENEMY_TYPES)) {
      expect(BESTIARY_PAGES[name]).withContext(name).toBeDefined();
    }
  });

  it("remembers who was met", function () {
    const saved = {};
    const storage = { getItem: (k) => saved[k], setItem: (k, v) => { saved[k] = v; } };
    noteEnemies([{ typeName: "Bat" }], new Set(), storage);
    expect(bestiaryNames(storage)).toEqual(["Bat"]);
    expect(bestiaryEntry("Bat").weaknesses).toBe("None known");
  });

  it("is offered by the Elder inside a house", function () {
    const hut = OVERWORLD_FIRST_MEADOW.houses.find((h) => h.name === "Elder's Hut");
    const elder = hut.npcs.find((n) => n.name === "Elder");
    const menu = elder.dialogue.repeat.find((page) => page.id === "ask");
    expect(menu.choices.map((c) => c.action)).toContain("bestiary");
  });

  it("is offered inside a house in every overworld", function () {
    for (const world of OVERWORLD_TEMPLATES) {
      const offers = world.houses.flatMap((h) => h.npcs).some((n) => JSON.stringify(n.dialogue).includes('"bestiary"'));
      expect(offers).withContext(world.name).toBeTrue();
    }
  });
});
