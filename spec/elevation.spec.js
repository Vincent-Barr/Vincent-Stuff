describe("raised ground", () => {
  const template = parseRoomTemplate(DEBUG_MOUNTAIN);
  const room = new TemplateRoom(0, 0, template);
  const at = (col, row) => [col * 16 + 8, row * 16 + 8];

  it("gives each tile the height its digit says", () => {
    expect(room.elevationAt(...at(1, 1))).toBe(0);
    expect(room.elevationAt(...at(3, 2))).toBe(16);
    expect(room.elevationAt(...at(8, 6))).toBe(64);
  });

  it("is a wall from below and open to a body high enough", () => {
    expect(room.isWallAt(...at(20, 4))).toBeTrue();
    expect(room.isWallAt(...at(20, 4), false, 0)).toBeTrue();
    expect(room.isWallAt(...at(20, 4), false, 32)).toBeFalse();
  });

  it("lets a jump climb one level but not two", () => {
    expect(JUMP_PEAK).toBeGreaterThanOrEqual(ELEVATION_STEP - CLIMB_SLACK);
    expect(JUMP_PEAK).toBeLessThan(2 * ELEVATION_STEP - CLIMB_SLACK);
  });

  it("lets the player walk all the way up the stairs and back down", () => {
    const player = new Player(8 * 16, 17 * 16);
    const walk = (dy, frames) => {
      for (let i = 0; i < frames; i++) {
        player.move(new p5.Vector(0, dy), room);
        player.update(room);
      }
    };
    walk(-1, 90); // as far as the summit
    expect(player.z).toBe(64);
    walk(1, 200);
    expect(player.z).toBe(0);
    expect(player.isAirborne()).toBeFalse();
  });
});
