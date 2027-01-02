describe("music", function () {
  // A stand-in for a Run: just what musicContextsFor asks of one.
  function fakeRun({ where = "dungeon", role = "normal", isCave = false, stage = 0, overworldName = "overworld-1", enemies = [] } = {}) {
    return {
      room: { role, isCave, enemies },
      stage,
      overworld: { name: overworldName },
      inFinalRoom: () => where === "final",
      inHouse: () => where === "house",
      inOverworld: () => where === "overworld"
    };
  }
  const boss = (typeName, dead = false) => ({ typeName, type: { boss: true }, isDead: () => dead });
  const minion = () => ({ typeName: "Jelly", type: { boss: false }, isDead: () => false });
  const contexts = (state, extra = {}) => musicContextsFor({ state, ...extra });

  describe("which situation the game is in", function () {
    it("plays the title music on the title and the screens before a run", function () {
      for (const state of [GAME_STATES.TITLE, GAME_STATES.CREDITS]) {
        expect(contexts(state)).toEqual(["title"]);
      }
    });

    it("plays one piece on the file select and the character creator", function () {
      for (const state of [GAME_STATES.FILES, GAME_STATES.MODEL, GAME_STATES.MENU, GAME_STATES.CUSTOMIZE]) {
        expect(contexts(state)).toEqual(["file-select", "title"]);
      }
    });

    it("names the overworld, from the most specific to the most general", function () {
      const run = fakeRun({ where: "overworld", overworldName: "overworld-2" });
      expect(contexts(GAME_STATES.PLAYING, { run })).toEqual(["overworld:overworld-2", "overworld"]);
    });

    it("names a house, with the overworld's music behind it", function () {
      const run = fakeRun({ where: "house", overworldName: "overworld-3" });
      expect(contexts(GAME_STATES.PLAYING, { run })).toEqual(["house", "overworld:overworld-3", "overworld"]);
    });

    it("names a dungeon room by its dungeon and its kind", function () {
      const run = fakeRun({ stage: 1, role: "key" });
      expect(contexts(GAME_STATES.PLAYING, { run })).toEqual([
        "dungeon:water-dungeon:key", "dungeon:key", "dungeon:water-dungeon", "dungeon"
      ]);
    });

    it("calls a cave a cave whatever its role", function () {
      const run = fakeRun({ stage: 0, role: "normal", isCave: true });
      expect(contexts(GAME_STATES.PLAYING, { run })[0]).toBe("dungeon:brick-dungeon:cave");
      expect(contexts(GAME_STATES.PLAYING, { run })).toContain("dungeon:cave");
    });

    it("puts a living boss first, and only a living boss", function () {
      const run = fakeRun({ role: "boss", enemies: [minion(), boss("BrassWidow")] });
      expect(contexts(GAME_STATES.PLAYING, { run }).slice(0, 2)).toEqual(["boss:BrassWidow", "boss"]);
      expect(contexts(GAME_STATES.PLAYING, { run })).toContain("dungeon:boss");

      const after = fakeRun({ role: "boss", enemies: [boss("BrassWidow", true)] });
      expect(contexts(GAME_STATES.PLAYING, { run: after })).not.toContain("boss");
      const plain = fakeRun({ enemies: [minion()] });
      expect(contexts(GAME_STATES.PLAYING, { run: plain })).not.toContain("boss");
    });

    it("names the final room, and its boss while it lives", function () {
      expect(contexts(GAME_STATES.PLAYING, { run: fakeRun({ where: "final" }) })).toEqual(["final"]);
      const fight = fakeRun({ where: "final", enemies: [boss("Archmage")] });
      expect(contexts(GAME_STATES.PLAYING, { run: fight })).toEqual(["boss:Archmage", "boss", "final"]);
    });

    it("keeps the room's music behind the pause menu, the inventory and the death screen", function () {
      const run = fakeRun({ where: "overworld" });
      const room = ["overworld:overworld-1", "overworld"];
      expect(contexts(GAME_STATES.PAUSED, { run })).toEqual(room);
      expect(contexts(GAME_STATES.INVENTORY, { run })).toEqual(room);
      expect(contexts(GAME_STATES.DEAD, { run })).toEqual(["dead", ...room]);
      expect(contexts(GAME_STATES.COMPLETE, { run })).toEqual(["victory", ...room]);
    });

    it("treats the settings like the pause menu when they were opened from it", function () {
      const run = fakeRun({ where: "overworld" });
      expect(contexts(GAME_STATES.SETTINGS, { run, settingsFromPause: true })).toEqual(["overworld:overworld-1", "overworld"]);
      expect(contexts(GAME_STATES.SETTINGS, { run })).toEqual(["title"]);
    });

    it("plays the editor's music in the editor, and keeps it going in Play Test", function () {
      expect(contexts(GAME_STATES.EDITOR)).toEqual(["editor"]);
      expect(contexts(GAME_STATES.EDITOR, { editorMusic: "dungeon-cave" })).toEqual(["track:dungeon-cave"]);
      const run = fakeRun({ role: "chest" });
      expect(contexts(GAME_STATES.EDITOR, { run })).toEqual(["editor"]);
      expect(contexts(GAME_STATES.EDITOR, { run, editorMusic: "dungeon-cave" })).toEqual(["track:dungeon-cave"]);
    });

    it("plays boss music in the boss room of every real dungeon once the player is in, and the final room's boss", function () {
      for (let stage = 0; stage < DUNGEON_DEFINITIONS.length; stage++) {
        const dungeon = generateDungeonFor(stage, { screenX: 320, screenY: 160, seed: 21 + stage });
        const run = new Run(dungeon, "Fire", "Tall", DEFAULT_APPEARANCE);
        run.stage = stage;
        const room = dungeon.rooms.find((candidate) => candidate.role === "boss");
        expect(contexts(GAME_STATES.PLAYING, { run: Object.assign(run, { room })})).not.toContain("boss"); // not spawned yet
        run.enterRoom(room); // the boss appears as the player walks in
        const found = contexts(GAME_STATES.PLAYING, { run });
        expect(found[0]).toMatch(/^boss:[A-Za-z]+$/);
        expect(found[1]).toBe("boss");
        expect(found).toContain("dungeon:boss");
      }
      const room = new FinalRoom(0, 0);
      const run = new Run({ start: room }, "Fire", "Tall", DEFAULT_APPEARANCE, null, null, room);
      run.enterRoom(room);
      expect(contexts(GAME_STATES.PLAYING, { run })).toEqual(["boss:Archmage", "boss", "final"]);
    });

    it("works with a real run in a real dungeon", function () {
      const dungeon = generateDungeon({ seed: 3, roomCount: 4 });
      const run = new Run(dungeon, "Fire", "Tall", DEFAULT_APPEARANCE);
      const found = contexts(GAME_STATES.PLAYING, { run });
      expect(found[found.length - 1]).toBe("dungeon");
      expect(found.some((context) => context.startsWith("dungeon:brick-dungeon"))).toBe(true);
    });
  });

  describe("choosing the track", function () {
    const tracks = { a: { file: "a.mp3" }, b: { file: "b.mp3" }, c: { file: "c.mp3" } };
    const pick = (list, unavailable = new Set(), assignments = {}) => resolveMusicTrack(list, unavailable, assignments, tracks);

    it("uses the most specific situation that has a track", function () {
      expect(pick(["x:1", "x"], new Set(), { x: "a", "x:1": "b" })).toBe("b");
      expect(pick(["x:1", "x"], new Set(), { x: "a" })).toBe("a");
    });

    it("skips a track whose file would not load, and one that is not in the table", function () {
      expect(pick(["x:1", "x"], new Set(["b"]), { x: "a", "x:1": "b" })).toBe("a");
      expect(pick(["x:1", "x"], new Set(), { x: "a", "x:1": "ghost" })).toBe("a");
    });

    it("falls back to the default loop when nothing applies", function () {
      expect(pick(["x"], new Set(), {})).toBe(FALLBACK_MUSIC_TRACK);
      expect(pick(["x"], new Set(["a"]), { x: "a" })).toBe(FALLBACK_MUSIC_TRACK);
    });

    it("plays silence where the assignment says none, even if a more general one has music", function () {
      expect(pick(["dead", "room"], new Set(), { dead: MUSIC_SILENT, room: "a" })).toBe(null);
    });

    it("plays a track the editor asked for by name, and silence for none", function () {
      expect(pick(["track:c"])).toBe("c");
      expect(pick(["track:none", "x"], new Set(), { x: "a" })).toBe(null);
      expect(pick(["track:c", "x"], new Set(["c"]), { x: "a" })).toBe("a");
    });
  });

  describe("the game's own table", function () {
    it("only assigns tracks that exist, to situations that are written the way the game asks", function () {
      const shapes = /^(title|file-select|editor|house|dead|victory|final|boss|overworld|overworld:night|overworld:[a-z0-9-]+(:night)?|dungeon|dungeon:[a-z0-9-]+|dungeon:[a-z0-9-]+:[a-z]+|boss:[A-Za-z]+)$/;
      for (const [context, id] of Object.entries(MUSIC_ASSIGNMENTS)) {
        expect(context).toMatch(shapes);
        expect(id === MUSIC_SILENT || Object.prototype.hasOwnProperty.call(MUSIC_TRACKS, id)).withContext(context).toBe(true);
      }
    });

    it("gives every track a name and a file under assets", function () {
      for (const [id, track] of Object.entries(MUSIC_TRACKS)) {
        expect(track.name.length).withContext(id).toBeGreaterThan(0);
        expect(track.file).withContext(id).toMatch(/^assets\/[\w\-./ ]+\.(mp3|ogg|wav|m4a|flac)$/i);
        if (track.gain !== undefined) {
          expect(track.gain).withContext(id).toBeGreaterThan(0);
          expect(track.gain).withContext(id).toBeLessThanOrEqual(1);
        }
      }
      expect(MUSIC_TRACKS[FALLBACK_MUSIC_TRACK]).toBeDefined();
    });

    it("keeps the default loop that ships with the game as the fallback", function () {
      expect(MUSIC_TRACKS[FALLBACK_MUSIC_TRACK].file).toBe("assets/audio/music.wav");
    });

    it("names an assigned overworld, dungeon and boss that really exist", function () {
      const overworlds = OVERWORLD_TEMPLATES.map((template) => musicSlug(template.name));
      const dungeons = DUNGEON_DEFINITIONS.map((definition) => musicSlug(definition.name));
      for (const context of Object.keys(MUSIC_ASSIGNMENTS)) {
        const [kind, name] = context.split(":");
        if (kind === "overworld" && name !== undefined) expect(overworlds).toContain(name);
        if (kind === "boss" && name !== undefined) expect(ENEMY_TYPES[name] && ENEMY_TYPES[name].boss).withContext(context).toBe(true);
        if (kind === "dungeon" && name !== undefined && !ROOM_ROLES.includes(name) && name !== "cave") expect(dungeons).toContain(name);
      }
    });

    it("resolves every kind of dungeon room to a track", function () {
      for (const role of ROOM_ROLES) {
        const run = fakeRun({ role });
        const id = resolveMusicTrack(contexts(GAME_STATES.PLAYING, { run }));
        expect(MUSIC_TRACKS[id]).withContext(role).toBeDefined();
      }
    });

    it("gives every boss a line of its own, falling back to the plain boss piece", function () {
      for (const name of Object.keys(ENEMY_TYPES).filter((key) => ENEMY_TYPES[key].boss)) {
        const id = MUSIC_ASSIGNMENTS["boss:" + name];
        expect(id).withContext(name).toBeDefined();
        const missing = new Set(id === "boss" ? [] : [id]);
        expect(resolveMusicTrack(["boss:" + name, "boss"], missing)).withContext(name).toBe("boss");
      }
    });

    it("gives each overworld its own music", function () {
      const ids = OVERWORLD_TEMPLATES.map((template) => {
        const run = fakeRun({ where: "overworld", overworldName: template.name });
        return resolveMusicTrack(contexts(GAME_STATES.PLAYING, { run }));
      });
      expect(new Set(ids).size).toBe(OVERWORLD_TEMPLATES.length);
    });
  });

  describe("the editor's music choice", function () {
    function storageOf(initial = {}) {
      const data = { ...initial };
      return { getItem: (key) => (key in data ? data[key] : null), setItem: (key, value) => { data[key] = String(value); }, data };
    }

    it("offers the editor theme first, then every other track, then off", function () {
      const choices = editorMusicChoices();
      expect(choices[0]).toBe("editor");
      expect(choices[choices.length - 1]).toBe(MUSIC_SILENT);
      expect(new Set(choices).size).toBe(choices.length);
      for (const id of Object.keys(MUSIC_TRACKS)) {
        expect(choices).toContain(id);
      }
      expect(editorMusicName(MUSIC_SILENT)).toBe("Off");
      expect(editorMusicName("boss")).toBe(MUSIC_TRACKS.boss.name);
    });

    it("keeps the choice in storage and reads it back", function () {
      const storage = storageOf();
      expect(loadEditorMusic(storage)).toBe("editor");
      expect(saveEditorMusic(storage, "boss")).toBe(true);
      expect(loadEditorMusic(storage)).toBe("boss");
      saveEditorMusic(storage, MUSIC_SILENT);
      expect(loadEditorMusic(storage)).toBe(MUSIC_SILENT);
    });

    it("forgets a choice that names a track that is gone, and copes with no storage", function () {
      expect(loadEditorMusic(storageOf({ [EDITOR_MUSIC_KEY]: "retired-track" }))).toBe("editor");
      expect(loadEditorMusic(null)).toBe("editor");
      expect(saveEditorMusic(null, "boss")).toBe(false);
    });

    it("cycles through the choices from the editor's buttons, both ways, and keeps the choice", function () {
      const storage = storageOf();
      const session = new EditorSession(storage);
      const choices = editorMusicChoices();
      expect(session.musicId).toBe("editor");
      session.handleWidget("music-next");
      expect(session.musicId).toBe(choices[1]);
      session.handleWidget("music");
      expect(session.musicId).toBe(choices[2]);
      session.handleWidget("music-prev");
      session.handleWidget("music-prev");
      session.handleWidget("music-prev");
      expect(session.musicId).toBe(choices[choices.length - 1]); // wrapped round to off
      expect(new EditorSession(storage).musicId).toBe(MUSIC_SILENT);
    });

    it("shows the music buttons with the name of the choice", function () {
      const session = new EditorSession(storageOf());
      session.musicId = "boss";
      const widgets = editorLayout(session).widgets;
      expect(widgets.find((w) => w.id === "music").label).toBe(MUSIC_TRACKS.boss.name);
      expect(widgets.some((w) => w.id === "music-prev")).toBe(true);
      expect(widgets.some((w) => w.id === "music-next")).toBe(true);
    });
  });
});
