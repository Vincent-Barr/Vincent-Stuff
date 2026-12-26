describe("Meadow plants", function () {
  const room = (rows) => ({
    tileGrid: rows,
    entrances: [],
    getTile: (col, row) => ({ "#": TILE.WALL, "x": TILE.INTERIOR_WALL, ".": TILE.FLOOR })[rows[row][col]]
  });
  const walled = ["########", "########", "########", "##....##", "##.xx.##", "##....##", "########", "########",
    "########"];

  it("puts a tree or shrub over every wall tile", function () {
    const { trees, shrubs } = planMeadowPlants(room(walled));
    walled.forEach((line, row) => [...line].forEach((ch, col) => {
      if (ch !== "#") return;
      const covered = trees.some((t) => col >= t.col && col <= t.col + 1 && row <= t.row && row >= t.row - 3)
        || shrubs.some((s) => s.col === col && s.row === row);
      expect(covered).withContext(col + "," + row).toBeTrue();
    }));
  });

  it("never stands a trunk on grass, and returns the trees from back to front", function () {
    const { trees } = planMeadowPlants(room(walled));
    let last = 0;
    for (const tree of trees) {
      for (const col of [tree.col, tree.col + 1]) {
        if (col >= 0 && col < 8) expect(walled[tree.row][col]).not.toBe(".");
      }
      expect(tree.row).toBeGreaterThanOrEqual(last);
      last = tree.row;
    }
  });
});
