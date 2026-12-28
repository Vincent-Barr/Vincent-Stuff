describe("sidescroller rooms", () => {
  const still = { x: 0, y: 0 };
  const settle = (side, player) => {
    for (let i = 0; i < 30; i++) side.update(player, still);
  };

  it("has rows of one width and lands the player on the floor", () => {
    expect(new Set(SIDE_TREASURE_ROWS.map((r) => r.length)).size).toBe(1);
    const side = new SideRoom();
    side.enemies = [];
    const player = new Player(0, 0);
    settle(side, player);
    expect(side.onGround).toBeTrue();
    expect(side.body.y + side.body.h).toBe(18 * 16);
  });

  it("jumps up through a platform and lands on it", () => {
    const side = new SideRoom();
    side.enemies = [];
    const player = new Player(0, 0);
    side.body.x = 17 * 16;
    settle(side, player);
    side.jump();
    settle(side, player);
    settle(side, player);
    expect(side.body.y + side.body.h).toBe(16 * 16);
  });

  it("leaves by climbing the ladder", () => {
    const side = new SideRoom();
    side.enemies = [];
    const player = new Player(0, 0);
    side.body.x = 27 * 16 + 3;
    for (let i = 0; i < 300 && !side.done; i++) side.update(player, { x: 0, y: -1 });
    expect(side.done).toBeTrue();
  });

  it("counts as standing while dashing along the floor", () => {
    const side = new SideRoom();
    side.enemies = [];
    const player = new Player(0, 0);
    settle(side, player);
    side.dash();
    side.update(player, { x: -1, y: 0 });
    expect(side.onGround).toBeTrue();
  });

  it("lets a dash carry the player over spikes", () => {
    const side = new SideRoom();
    side.enemies = [];
    const player = new Player(0, 0);
    side.body.x = 9 * 16 + 6;
    side.body.y = 18 * 16 - side.body.h;
    side.dash();
    side.update(player, { x: 1, y: 0 });
    expect(side.body.x).toBeGreaterThan(9 * 16 + 6);
  });

  it("attacks only left or right, and leaves them in place on spikes", () => {
    const side = new SideRoom();
    const player = new Player(0, 0);
    side.enemies = [];
    settle(side, player);
    for (let i = 0; i < 6; i++) side.update(player, still, new p5.Vector(0, -1), true);
    expect(player.facing).toBe("right");
    for (let i = 0; i < 40; i++) side.update(player, still);
    for (let i = 0; i < 6; i++) side.update(player, still, new p5.Vector(-1, 0), true);
    expect(player.facing).toBe("left");
    side.body.x = 10 * 16;
    side.body.y = 18 * 16 - side.body.h;
    side.update(player, still);
    expect(side.body.x).toBe(10 * 16);
    expect(side.body.vy).toBeLessThan(0);
  });

  it("does not drop the player back in while up is still held", () => {
    const room = new NormalRoom(0, 0, 640, 400);
    room.getPlayerSpawn = () => ({ x: 300, y: 200 });
    room.getOverworldExitAt = () => false;
    room.getOnwardDoorAt = () => false;
    const run = new Run({ start: room, rooms: [room] }, "Fire", "Tall", DEFAULT_APPEARANCE);
    room.enemies = [];
    room.trapdoor = { col: 14, row: 8 };
    run.enterSide();
    run.side.body.x = 27 * 16 + 3;
    for (let i = 0; i < 400; i++) {
      run.update({ move: new p5.Vector(0, -1), fire: new p5.Vector(0, 0) });
    }
    expect(run.side).toBeNull();
  });

  it("puts one trapdoor in a dungeon, in the same place for the same seed", () => {
    for (let index = 0; index < DUNGEON_DEFINITIONS.length; index++) {
      for (let seed = 1; seed <= 20; seed++) {
        const find = () => generateDungeonFor(index, { seed }).rooms
          .flatMap((r) => (r.trapdoor ? [[r.id, r.trapdoor.col, r.trapdoor.row]] : []));
        const first = find();
        expect(first.length).withContext("dungeon " + index + " seed " + seed).toBe(1);
        expect(find()).toEqual(first);
      }
    }
  });

  it("is entered from a trapdoor and returns the player beside it", () => {
    const room = new Room(0, 0, 160, 160);
    room.trapdoor = { col: 4, row: 4 };
    const run = { room, player: new Player(64, 64), side: null };
    Run.prototype.enterSide.call(run);
    expect(run.side).not.toBeNull();
    Run.prototype.leaveSide.call(run);
    expect(run.side).toBeNull();
    expect(run.player.getCenter().y).toBeGreaterThan(5 * 16);
  });
});
