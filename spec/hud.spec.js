describe("HUD", () => {
  it("shows two health as one heart", () => {
    expect(hudHearts(5, 8)).toEqual(["full", "full", "half", "empty"]);
  });

  it("shows any sliver of health as half a heart", () => {
    expect(hudHearts(0.25, 4)).toEqual(["half", "empty"]);
    expect(hudHearts(0, 4)).toEqual(["empty", "empty"]);
  });

  it("stops max health at ten hearts", () => {
    const player = new Player(0, 0);
    for (let i = 0; i < 9; i++) {
      player.profile.addHeartBerry();
    }
    expect(player.maxHealth).toBe(MAX_HEARTS * HEART_HEALTH);
  });

  it("darkens a used skill icon and lights it back up", () => {
    expect(hudIconBrightness(480, 480)).toBeLessThan(hudIconBrightness(240, 480));
    expect(hudIconBrightness(0, 480)).toBe(255);
  });

  it("sparkles when a skill finishes recharging, but not on a skill switch", () => {
    const player = {};
    const last = { player, id: "dash", cooldown: 1, sparkle: 0 };
    expect(hudSparkleFrames(last, player, "dash", 0)).toBe(HUD_SPARKLE_FRAMES);
    expect(hudSparkleFrames(last, player, "flash", 0)).toBe(0);
  });

  it("pads counters with zeros and stops them at all nines", () => {
    expect(hudDigits(42, 5)).toBe("00042");
    expect(hudDigits(123456, 4)).toBe("9999");
  });
});
