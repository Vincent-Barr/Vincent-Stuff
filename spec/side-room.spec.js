describe("sidescroller rooms", () => {
  const still = { x: 0, y: 0 };
  const settle = (side, player) => {
    for (let i = 0; i < 30; i++) side.update(player, still, false);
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
    for (let i = 0; i < 300 && !side.done; i++) side.update(player, { x: 0, y: -1 }, false);
    expect(side.done).toBeTrue();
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
