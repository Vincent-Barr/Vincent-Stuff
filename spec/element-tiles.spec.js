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

  it("treats water as a hazard until Ice freezes it", () => {
    const run = makeRun();
    run.room.setTile(1, 1, TILE.WATER);
    expect(run.room.isPitAt(20, 20)).toBeTrue();
    reactTilesIn(run, box, "Ice");
    expect(run.room.getTile(1, 1)).toBe(TILE.ICE_BRIDGE);
    expect(run.room.isPitAt(20, 20)).toBeFalse();
  });
});
