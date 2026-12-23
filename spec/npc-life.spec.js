describe("Townsfolk", function () {
  it("have a look each, and turn to whoever talks to them", function () {
    for (const template of OVERWORLD_TEMPLATES) {
      const houses = template.houses || [];
      for (const { name } of [template, ...houses].flatMap((place) => place.npcs || [])) {
        expect(NPC_LOOKS[name]).withContext(name).toBeDefined();
      }
    }
    const npc = new Npc(100, 100, "Mage");
    faceNpcToward(npc, { x: 60, y: 108 });
    expect(npc.facing).toBe("left");
  });

  it("wander near home and stop for the player", function () {
    const npc = new Npc(100, 100, "Wanderer");
    npc.wander = true;
    const room = { tileSize: 16, npcs: [npc], tileAtPixel: () => TILE.FLOOR };
    const far = { getCenter: () => new p5.Vector(900, 900), getBounds: () => ({ x: 892, y: 892, w: 16, h: 16 }) };
    for (let i = 0; i < 2000; i++) {
      updateNpcs(room, far);
      expect(Math.abs(npc.pos.x - 100)).toBeLessThanOrEqual(NPC_WANDER_RADIUS);
      expect(Math.abs(npc.pos.y - 100)).toBeLessThanOrEqual(NPC_WANDER_RADIUS);
    }
    const near = { getCenter: () => npc.getCenter(), getBounds: () => npc.getBounds() };
    npc.walkFrames = 20;
    updateNpcs(room, near);
    expect(npc.walkFrames).toBe(0);
  });

  it("never walk up against anything but floor, even between the corners they look at", function () {
    // one tile of each kind directly above the NPC, which stands on tile (5, 5)
    for (const blocked of [TILE.WALL, TILE.PIT, TILE.HOUSE_DOOR, TILE.DUNGEON_ENTRANCE]) {
      const npc = new Npc(80, 80, "Wanderer");
      const room = {
        tileSize: 16,
        npcs: [npc],
        tileAtPixel: (x, y) => (Math.floor(x / 16) === 5 && Math.floor(y / 16) === 3 ? blocked : TILE.FLOOR)
      };
      const player = new Player(900, 900);
      expect(npcCanStand(npc, room, player, 80, 80)).withContext(blocked).toBeTrue();
      expect(npcCanStand(npc, room, player, 80, 79)).withContext(blocked).toBeFalse();
    }
  });

  it("can each move from where the overworld puts them, if they wander", function () {
    const player = new Player(-900, -900);
    for (const overworld of createOverworlds()) {
      for (const room of [overworld, ...overworld.houses]) {
        for (const npc of room.npcs.filter((n) => n.wander)) {
          const moves = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) =>
            npcCanStand(npc, room, player, npc.pos.x + dx, npc.pos.y + dy));
          expect(moves.length).withContext(npc.name).toBeGreaterThan(0);
        }
      }
    }
  });

  it("have skin of any color but black", function () {
    for (const [name, look] of Object.entries(NPC_LOOKS)) {
      expect(isValidHex(look.appearance.body)).withContext(name).toBeTrue();
      expect(normalizeHex(look.appearance.body)).withContext(name).not.toBe("#000000");
    }
  });
});
