describe("Compact room format", function () {
  const room = (things, terrain = ["3#2+3#", "#6.#", "#6.#", "+2.2o2.#", "+2.2o2.#", "#6.#", "#6.#", "8#"]) =>
    ({ name: "compact", role: "normal", terrain, things });

  it("unpacks into the rows form", function () {
    const open = expandRoomTemplate(room([{ type: "Jelly", col: 2, row: 2 }]));
    expect(open.rows[0]).toBe("###++###");
    expect(open.rows[2]).toBe("#.J....#");
    expect(validateRoomTemplates([open])).toEqual([]);
  });

  it("lets a flier sit over a pit, which stays a pit", function () {
    const parsed = parseRoomTemplate(room([{ type: "Bat", col: 3, row: 3 }]));
    expect(parsed.grid[3][3]).toBe(TILE.PIT);
    expect(parsed.spawns).toEqual([{ type: "Bat", col: 3, row: 3 }]);
  });

  it("reports a walker over a pit and an unknown thing", function () {
    const found = validateRoomTemplates([room([{ type: "Jelly", col: 3, row: 3 }, { type: "Nope", col: 1, row: 1 }])]);
    expect(found.join(" ")).toContain("only fliers");
    expect(found.join(" ")).toContain("unknown thing");
  });

  it("names every enemy type, with or without a letter", function () {
    for (const type of ENEMY_TYPE_NAMES) {
      expect(ENEMY_CHARS[enemyChar(type)]).toBe(type);
    }
  });

  it("packs every built-in room and unpacks it unchanged", function () {
    for (const template of ROOM_TEMPLATES) {
      const packed = compactRoomRows(template.rows, template.airborne);
      expect(expandRoomTemplate(packed).rows).toEqual(template.rows);
    }
  });
});

describe("Large rooms", function () {
  const rows = (cols, tall) => Array.from({ length: tall }, (_, r) => {
    if (r === 0 || r === tall - 1) {
      return "#".repeat(cols);
    }
    const inside = ".".repeat(cols - 2);
    return r === 4 || r === 5 ? "+" + inside + "#" : "#" + inside + "#";
  });
  const found = (cols, tall) => validateRoomTemplates([{ name: "big", role: "normal", rows: rows(cols, tall) }]);

  it("may be two screens each way and no bigger", function () {
    expect(found(ROOM_MAX_COLS, ROOM_MAX_ROWS)).toEqual([]);
    expect(found(ROOM_MAX_COLS + 1, ROOM_MAX_ROWS).length).toBe(1);
    expect(found(ROOM_MAX_COLS, ROOM_MAX_ROWS + 1).length).toBe(1);
  });
});

describe("Hand-placed decorations", function () {
  const torch = String.fromCharCode(0xE100 + DECOR_TYPES.indexOf("torch"));
  const moss = String.fromCharCode(0xE100 + DECOR_TYPES.indexOf("moss"));

  it("are painted, undone and kept through export", function () {
    const editor = new RoomEditor();
    expect(editor.paint(5, 0, torch)).toBeTrue();
    expect(editor.paint(5, 5, torch)).toBeFalse(); // not a wall
    expect(editor.edit(() => editor.paint(5, 5, moss))).toBeTrue();
    expect(editor.toTemplate().decor.length).toBe(2);
    editor.undo();
    expect(editor.toTemplate().decor.length).toBe(1);
    const back = eval("(" + roomExportText(editor.toTemplate()).replace(/,$/, "") + ")");
    expect(expandRoomTemplate(back).decor).toEqual(editor.toTemplate().decor);
  });

  it("go when a wall is painted over them, and can be erased", function () {
    const editor = new RoomEditor();
    editor.paint(5, 5, moss);
    editor.edit(() => editor.paint(5, 5, "#"));
    expect(editor.toTemplate().decor).toBeUndefined();
    editor.paint(6, 6, moss);
    editor.erase(6, 6);
    expect(editor.toTemplate().decor).toBeUndefined();
  });

  it("are exactly what a room shows", function () {
    const template = ROOM_TEMPLATES.find((t) => t.name === "secret-berry-nook");
    const room = new TemplateRoom(0, 0, parseRoomTemplate(template));
    expect(room.decals.length + room.torches.length).toBe(template.decor.length);
    const bare = new TemplateRoom(0, 0, parseRoomTemplate({ ...template, decor: undefined }));
    expect(bare.decals.length + bare.torches.length).toBe(0);
  });
});

describe("Small heart berries in rooms", function () {
  const make = () => new TemplateRoom(0, 0, parseRoomTemplate(ROOM_TEMPLATES.find((t) => t.name === "secret-berry-nook")));

  it("are laid out once, and not again after being found", function () {
    const profile = new Profile();
    const room = make();
    room.placeBerries(profile);
    room.placeBerries(profile);
    expect(room.items.length).toBe(1);
    expect(room.items[0].item.giveTo(profile)).toBeTrue();
    const again = make();
    again.placeBerries(profile);
    expect(again.items.length).toBe(0);
  });

  it("make one heart from the four secret rooms", function () {
    const rooms = ROOM_TEMPLATES.filter((t) => t.rows.some((row) => row.includes("h")));
    expect(rooms.length).toBe(4);
  });
});
