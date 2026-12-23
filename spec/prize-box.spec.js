describe("Prize boxes", function () {
  const player = (z) => ({ z, vz: 1, height: 16, getCenter: () => ({ x: 8, y: 8 }) });

  it("are out of reach of a normal jump but not a Spring Legs one", function () {
    expect(JUMP_PEAK).toBeLessThan(PRIZE_BOX_REACH);
    const body = { z: 0, vz: JUMP_VELOCITY * SPRING_LEGS_JUMP };
    let peak = 0;
    while (!stepHeight(body)) peak = Math.max(peak, body.z);
    expect(peak).toBeGreaterThanOrEqual(PRIZE_BOX_REACH);
  });

  it("pay out once", function () {
    const room = { items: [] };
    const box = new PrizeBox(0, 0);
    expect(box.bump(player(JUMP_PEAK), room)).toBeFalse();
    expect(box.bump(player(PRIZE_BOX_REACH), room)).toBeTrue();
    expect(room.items.length).toBeGreaterThan(0);
    expect(box.bump(player(PRIZE_BOX_REACH), room)).toBeFalse();
  });

  it("hang in one room of a dungeon", function () {
    const dungeon = generateDungeonFor(0, { seed: 5, screenX: 0, screenY: 0 });
    expect(dungeon.rooms.filter((r) => r.prizeBoxes).length).toBe(1);
  });
});
