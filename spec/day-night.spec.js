describe("Day and night", function () {
  const newRun = () => new Run(null, MAGE_CLASSES[0], PLAYER_MODEL_NAMES[0], undefined, createOverworlds(0, 0, 1));

  it("turns to night after half a day, then back", function () {
    const run = newRun();
    expect(run.isNight()).toBeFalse();
    run.dayClock = HALF_DAY_FRAMES;
    expect(run.isNight()).toBeTrue();
    run.dayClock = HALF_DAY_FRAMES * 2;
    expect(run.isNight()).toBeFalse();
  });

  it("asks for the night music first after dark", function () {
    const run = newRun();
    run.dayClock = HALF_DAY_FRAMES;
    const contexts = musicContextsFor({ state: GAME_STATES.PLAYING, run });
    expect(contexts[0]).toMatch(/:night$/);
    expect(contexts).toContain("overworld");
  });
});
