describe("Unlocks", () => {
  const storage = () => {
    const data = {};
    return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
  };

  it("keeps skills after the profile is wiped", () => {
    const profile = new Profile();
    const unlocks = new Unlocks();
    profile.unlockSkill("flash");
    unlocks.recordProfile(profile);
    profile.reset();
    unlocks.recordProfile(profile);
    expect(unlocks.has("skills", "flash")).toBe(true);
  });

  it("saves and loads", () => {
    const store = storage();
    const unlocks = new Unlocks();
    unlocks.add("elements", "Plasma");
    saveUnlocks(unlocks, store);
    expect(loadUnlocks(store).has("elements", "Plasma")).toBe(true);
  });

  it("starts empty when nothing can be read", () => {
    expect(loadUnlocks(null).toJSON()).toEqual(new Unlocks().toJSON());
  });
});
