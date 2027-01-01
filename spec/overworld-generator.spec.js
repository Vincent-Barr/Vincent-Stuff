describe("generated overworlds", function () {
  const seeds = Array.from({ length: 60 }, (_, i) => i * 104729 + 1);

  // the rules a hand-drawn map follows, except that only some sections have a start or an entrance
  const problemsOf = (section, index) => validateOverworldTemplate(section.template).filter((p) =>
    !(Object.keys(section.links).length > 0 && p.includes("outer ring")) &&
    !(index > 0 && p.includes("exactly one @")) &&
    !(section.entranceIds.length === 0 && p.includes("dungeon entrance")));

  it("draws valid sections for many seeds", function () {
    for (const seed of seeds) {
      OVERWORLD_TEMPLATES.forEach((base, stage) => {
        generateOverworldSections(base, OVERWORLD_PLANS[stage], seed, stage).forEach((section, index) => {
          expect(problemsOf(section, index)).withContext("seed " + seed + " stage " + stage).toEqual([]);
        });
      });
    }
  });

  it("puts every NPC, house and entrance of a level in exactly one section", function () {
    const sorted = (list) => list.slice().sort();
    createOverworlds(0, 0, 5).forEach((start, stage) => {
      const sections = start.sectionGroup.sections;
      const base = OVERWORLD_TEMPLATES[stage];
      expect(sorted(sections.flatMap((s) => s.npcs.map((n) => n.name))))
        .toEqual(sorted(base.npcs.map((n) => n.name)));
      expect(sorted(sections.flatMap((s) => s.houses.map((h) => h.template.id))))
        .toEqual(sorted(base.houses.map((h) => h.id)));
      expect(sorted(sections.flatMap((s) => s.entrances.map((e) => e.id))))
        .toEqual(dungeonsForLevel(stage).map((_, i) => i));
    });
  });

  it("is the same for the same seed and different for another", function () {
    const rows = (seed) => createOverworlds(0, 0, seed)[0].sectionGroup.sections.map((s) => s.tileGrid);
    expect(rows(11)).toEqual(rows(11));
    expect(rows(11)).not.toEqual(rows(12));
  });

  it("walks between sections and back, and saves which one the player is in", function () {
    const overworlds = createOverworlds(0, 0, 9);
    const run = new Run(null, MAGE_CLASSES[0], PLAYER_MODEL_NAMES[0], undefined, overworlds);
    const start = run.overworld;
    const still = new p5.Vector(0, 0);
    run.player.pos.set(start.width / 2 - run.player.length / 2, 2);
    run.update({ move: still, fire: still });
    expect(run.overworld).toBe(start.sectionGroup.sections[start.links.N]);
    expect(run.inOverworld()).toBeTrue();
    const data = runToSave(run);
    const loaded = runFromSave(data, createOverworlds(0, 0, data.overworldSeed));
    expect(loaded.overworld.sectionIndex).toBe(start.links.N);
    run.player.pos.set(run.overworld.width / 2 - run.player.length / 2, run.overworld.height - 12);
    run.update({ move: still, fire: still });
    expect(run.overworld).toBe(start);
  });
});

describe("overworld section shapes", () => {
  it("gives every overworld a circle, a rectangle and no two sections alike", () => {
    for (let seed = 0; seed < 50; seed++) {
      OVERWORLD_TEMPLATES.forEach((template, stage) => {
        const shapes = generateOverworldSections(template, OVERWORLD_PLANS[stage], seed, stage).map((s) => s.shape);
        expect(shapes).withContext("seed " + seed).toContain("circle");
        expect(shapes).withContext("seed " + seed).toContain("rectangle");
        expect(new Set(shapes).size).withContext("seed " + seed).toBe(shapes.length);
      });
    }
  });

  it("leaves the sections unlit, since the sun is up", function () {
    for (const section of createOverworlds(0, 0, 1)[0].sectionGroup.sections) {
      expect(section.area).toBeNull();
    }
  });
});
