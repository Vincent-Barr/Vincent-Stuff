describe("radio", function () {
  it("describes the playing track, and nothing for silence", function () {
    expect(radioInfo("water-dungeon")).toEqual(
      { title: "Dire, Dire Docks", artist: "Koji Kondo", source: "Super Mario 64" });
    expect(radioInfo(null)).toBeNull();
    expect(radioInfo("a", { a: { name: "A" } })).toEqual(
      { title: "A", artist: "Unknown artist", source: "Unknown source" });
  });

  it("holds a long line, scrolls it, then starts over", function () {
    expect(radioScrollOffset(RADIO_SCROLL_WAIT, 100)).toBe(0);
    expect(radioScrollOffset(RADIO_SCROLL_WAIT + 100, 100)).toBe(50);
    expect(radioScrollOffset(RADIO_SCROLL_WAIT + 200, 100)).toBe(0);
  });
});
