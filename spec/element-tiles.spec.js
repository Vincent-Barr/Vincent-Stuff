describe("element tiles", () => {
  function makeRun() {
    const room = new Room(0, 0, 80, 80);
    room.tileGrid = Array.from({ length: 5 }, () => Array(5).fill(TILE.FLOOR));
    return { room, sounds: [], effects: { add() {} } };
  }
  const box = { x: 17, y: 17, w: 4, h: 4 };

  it("burns a whole bramble patch with Fire only", () => {
    const run = makeRun();
    run.room.setTile(1, 1, TILE.BRAMBLE);
    run.room.setTile(2, 1, TILE.BRAMBLE);
    reactTilesIn(run, box, "Ice");
    expect(run.room.getTile(1, 1)).toBe(TILE.BRAMBLE);
    reactTilesIn(run, box, "Fire");
    expect(run.room.getTile(1, 1)).toBe(TILE.FLOOR);
    expect(run.room.getTile(2, 1)).toBe(TILE.FLOOR);
  });

  it("floats the player in water instead of dropping them", () => {
    const player = new Player(17, 17);
    const room = new Room(0, 0, 80, 80);
    room.tileGrid = Array.from({ length: 5 }, () => Array(5).fill(TILE.WATER));
    player.fallIntoPit(room);
    expect(player.swimming).toBeTrue();
    expect(player.isFalling()).toBeFalse();
    expect(player.splash).not.toBeNull();
    player.splash = null;
    expect(player.jump()).toBeTrue();
    expect(player.swimming).toBeFalse();
    expect(player.splash).not.toBeNull();
    player.z = 0;
    player.vz = 0;
    player.fallIntoPit(room);
    room.setTile(Math.floor(player.getCenter().x / 16), Math.floor(player.getCenter().y / 16), TILE.ICE_BRIDGE);
    player.fallIntoPit(room);
    expect(player.swimming).toBeFalse();
  });

  it("does not swim from the edge of the floor or from a block, and never falls there", () => {
    const room = new Room(0, 0, 80, 80);
    room.tileGrid = Array.from({ length: 5 }, () => [TILE.FLOOR, TILE.FLOOR, TILE.WATER, TILE.WATER, TILE.WATER]);
    const player = new Player(26, 17); // middle just over the water, feet partly on the floor
    player.fallIntoPit(room);
    expect(player.swimming).toBeFalse();
    expect(player.isFalling()).toBeFalse();
    player.pos.x = 40;
    player.floorZ = player.z = 8;
    player.fallIntoPit(room);
    expect(player.swimming).toBeFalse();
    player.floorZ = player.z = 0;
    player.fallIntoPit(room);
    expect(player.swimming).toBeTrue();
  });

  it("thaws frozen water after a while", () => {
    const run = makeRun();
    run.room.setTile(1, 1, TILE.WATER);
    reactTilesIn(run, box, "Ice");
    for (let i = 0; i < ICE_FRAMES - 1; i++) thawIce(run.room);
    expect(run.room.getTile(1, 1)).toBe(TILE.ICE_BRIDGE);
    thawIce(run.room);
    expect(run.room.getTile(1, 1)).toBe(TILE.WATER);
  });

  it("slides on ice, and keeps a burst of speed after a dash", () => {
    const room = new Room(0, 0, 800, 80);
    room.tileGrid = Array.from({ length: 5 }, () => Array(50).fill(TILE.ICE_BRIDGE));
    const player = new Player(20, 30);
    const step = (x) => {
      player.move(new p5.Vector(x, 0), room);
      player.update(room);
    };
    step(1);
    expect(player.vel.x).toBeLessThan(player.speed); // slow to get going
    player.dash(new p5.Vector(1, 0));
    for (let i = 0; i < DASH_FRAMES; i++) step(1);
    step(1);
    expect(player.vel.x).toBeGreaterThan(player.speed);
    const before = player.pos.x;
    step(0);
    expect(player.pos.x).toBeGreaterThan(before); // still sliding with no key held
  });

  it("treats water as a hazard until Ice freezes it", () => {
    const run = makeRun();
    run.room.setTile(1, 1, TILE.WATER);
    expect(run.room.isPitAt(20, 20)).toBeTrue();
    reactTilesIn(run, box, "Ice");
    expect(run.room.getTile(1, 1)).toBe(TILE.ICE_BRIDGE);
    expect(run.room.isPitAt(20, 20)).toBeFalse();
  });
});
