describe("Checkpoint", () => {
  const storage = () => {
    const data = {};
    return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = String(v); }, removeItem: (k) => { delete data[k]; } };
  };

  it("wipes the profile on a death without one", () => {
    const profile = new Profile();
    profile.gainXp(50);
    expect(applyDeath(storage(), profile)).toBe(false);
    expect(profile.xp).toBe(0);
  });

  it("does not sell one to a player who cannot pay", () => {
    expect(buyCheckpoint(storage(), null, new Profile())).toBe("poor");
  });

  it("keeps permanent finds when it rolls the profile back", () => {
    const profile = new Profile();
    profile.gainXp(30);
    const saved = profile.toJSON();
    profile.gainXp(40);
    profile.unlockSkill("flash");
    profile.addHeartBerry();
    profile.restore(saved);
    expect(profile.xp).toBe(30);
    expect(profile.hasSkill("flash")).toBe(true);
    expect(profile.bonusHearts).toBe(1);
  });

  it("sells one, and a death brings back what was carried into the dungeon", () => {
    const store = storage();
    const profile = new Profile();
    profile.gainXp(100);
    const overworlds = createOverworlds(320, 160);
    const run = new Run(null, "Fire", PLAYER_MODEL_NAMES[0], makeAppearance(), overworlds, null, null, profile);

    expect(buyCheckpoint(store, run, profile)).toBe("bought");
    profile.spendXp(10); // an upgrade bought afterwards
    writeCheckpoint(store, run, profile, { x: run.player.pos.x, y: run.player.pos.y }); // entering a dungeon
    profile.gainXp(500); // earned inside

    expect(applyDeath(store, profile)).toBe(true);
    expect(profile.xp).toBe(100 - CHECKPOINT_PRICE - 10);
    expect(loadSave(store)).not.toBe(null);
    expect(loadCheckpoint(store)).toBe(null); // one use only
  });
});

describe("Thrills and saving", () => {
  it("are recorded by a save, so anything earned after it can be taken back", () => {
    const profile = new Profile();
    profile.gainXp(30);
    const run = new Run(null, "Fire", PLAYER_MODEL_NAMES[0], makeAppearance(), createOverworlds()[0], null, null, profile);
    const data = runToSave(run);
    profile.gainXp(50);
    profile.restore(data.progress);
    expect(profile.xp).toBe(30);
  });
});
