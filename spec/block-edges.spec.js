describe("Block edges", function () {
  // one short block at pixels 64-80 of an open room
  const block = () => {
    const room = new NormalRoom(0, 0, 160, 160);
    room.template = {};
    room.tileGrid[4][4] = TILE.INTERIOR_WALL;
    return room;
  };
  const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  it("drops a player who walks off any side, clear of the block", function () {
    for (const [dx, dy] of directions) {
      const room = block();
      const player = new Player(64, 64);
      player.z = 8;
      for (let i = 0; i < 40; i++) {
        player.move(new p5.Vector(dx, dy), room);
        player.update(room);
      }
      expect(player.z).withContext(dx + "," + dy).toBe(0);
      const b = player.getBounds();
      const inside = b.x < 80 && b.x + b.w > 64 && b.y < 80 && b.y + b.h > 64;
      expect(inside).withContext(dx + "," + dy).toBeFalse();
    }
  });

  it("can be jumped onto from every side", function () {
    for (const [dx, dy] of directions) {
      const room = block();
      const player = new Player(64 - dx * 20, 64 - dy * 20);
      player.update(room);
      player.jump();
      for (let i = 0; i < 40; i++) {
        const there = dx !== 0 ? (player.pos.x - 64) * dx >= 0 : (player.pos.y - 64) * dy >= 0;
        if (!there) player.move(new p5.Vector(dx, dy), room);
        player.update(room);
      }
      expect(player.z).withContext(dx + "," + dy).toBe(8);
    }
  });
});
