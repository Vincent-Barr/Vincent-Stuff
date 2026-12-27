describe("save files", function () {
  function memory() {
    const data = new Map();
    return {
      getItem: (key) => (data.has(key) ? data.get(key) : null),
      setItem: (key, value) => data.set(key, String(value)),
      removeItem: (key) => data.delete(key)
    };
  }

  it("keeps each file apart, with File 1 on the old keys", function () {
    const storage = memory();
    fileStorage(storage, 0).setItem("a", "one");
    fileStorage(storage, 1).setItem("a", "two");
    expect(storage.getItem("a")).toBe("one");
    expect(fileStorage(storage, 1).getItem("a")).toBe("two");
    expect(fileStorage(storage, 2).getItem("a")).toBeNull();
  });

  it("erases only the file asked for", function () {
    const storage = memory();
    for (const index of [0, 1]) {
      const profile = new Profile();
      profile.gainXp(5);
      saveProfile(profile, fileStorage(storage, index));
    }
    eraseFile(storage, 1);
    expect(readFileSummary(storage, 0).profile.xp).toBe(5);
    expect(readFileSummary(storage, 1).profile.xp).toBe(0);
  });

  it("opens the file select from the title, and a new game from there", function () {
    const game = new Game();
    expect(game.openFiles(2)).toBe(true);
    expect(game.getHighlightedChoice()).toBe(3);
    expect(game.startNewRun()).toBe(true);
    expect(game.isModelSelect()).toBe(true);
  });
});
