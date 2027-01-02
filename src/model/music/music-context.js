// Works out which music belongs to what is happening: musicContextsFor() lists the situations the game is
// in, from the most specific to the most general, and resolveMusicTrack() looks them up in
// MUSIC_ASSIGNMENTS (music-tracks.js). Both are plain functions of their arguments, so Jasmine can test
// them. No p5 drawing calls. Load after music-tracks.js, game.js and dungeon-definitions.js.

// "Brick Dungeon" -> "brick-dungeon"
function musicSlug(name) {
  return String(name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

// The living boss in the room, or null.
function livingBossIn(room) {
  if (!room || !Array.isArray(room.enemies)) {
    return null;
  }
  return room.enemies.find((enemy) => enemy.type && enemy.type.boss && !enemy.isDead()) || null;
}

// The situations in a run, most specific first (see the key list in music-tracks.js).
function runMusicContexts(run) {
  if (run === null || run.room === null || run.room === undefined) {
    return ["overworld"];
  }
  let base;
  if (run.inFinalRoom()) {
    base = ["final"];
  } else if (run.inHouse()) {
    base = ["house", ...overworldMusicContexts(run)];
  } else if (run.inOverworld()) {
    base = overworldMusicContexts(run);
  } else {
    base = dungeonMusicContexts(run);
  }
  const boss = livingBossIn(run.room);
  return boss === null ? base : ["boss:" + boss.typeName, "boss", ...base];
}

function overworldMusicContexts(run) {
  const name = run.overworld && run.overworld.name ? musicSlug(run.overworld.name) : null;
  const day = name === null ? ["overworld"] : ["overworld:" + name, "overworld"];
  if (!run.isNight?.()) { // the specs pass plain objects as runs
    return day;
  }
  const night = name === null ? ["overworld:night"] : ["overworld:" + name + ":night", "overworld:night"];
  return [...night, ...day];
}

function dungeonMusicContexts(run) {
  const definition = DUNGEON_DEFINITIONS[run.dungeon?.index ?? run.stage];
  const slug = definition ? musicSlug(definition.name) : null;
  const kind = run.room.isCave ? "cave" : run.room.role || "normal";
  const contexts = [];
  if (slug !== null) {
    contexts.push("dungeon:" + slug + ":" + kind);
  }
  contexts.push("dungeon:" + kind);
  if (slug !== null) {
    contexts.push("dungeon:" + slug);
  }
  contexts.push("dungeon");
  return contexts;
}

// The situations the game is in right now, most specific first. state is a GAME_STATES value; run is the
// current run (or null before one starts); editorMusic is the editor's music choice (a track id, "none",
// or "editor" for the editor's own theme); settingsFromPause is true in the settings opened from the pause
// menu, where the run's music stays.
function musicContextsFor({ state, run = null, editorMusic = "editor", settingsFromPause = false }) {
  switch (state) {
    case GAME_STATES.EDITOR:
      // Play Test keeps the editor's music going, whatever room it is testing
      return editorMusic === "editor" ? ["editor"] : ["track:" + editorMusic];
    case GAME_STATES.PLAYING:
    case GAME_STATES.INVENTORY:
    case GAME_STATES.PAUSED:
      return runMusicContexts(run);
    case GAME_STATES.SETTINGS:
      return settingsFromPause ? runMusicContexts(run) : ["title"];
    case GAME_STATES.DEAD:
      return ["dead", ...runMusicContexts(run)];
    case GAME_STATES.COMPLETE:
      return ["victory", ...runMusicContexts(run)];
    case GAME_STATES.FILES:
    case GAME_STATES.MODEL:
    case GAME_STATES.MENU:
    case GAME_STATES.CUSTOMIZE:
      return ["file-select", "title"]; // one piece, so it carries on from screen to screen
    default: // the title and credits
      return ["title"];
  }
}

// The track to play for these situations: the id of the first one that has a track whose file is not known
// to be missing (unavailable is a Set of track ids), null for silence, or the fallback track when nothing
// applies. A situation "track:<id>" means that track itself.
function resolveMusicTrack(contexts, unavailable = new Set(), assignments = MUSIC_ASSIGNMENTS, tracks = MUSIC_TRACKS) {
  for (const context of contexts) {
    const id = context.startsWith("track:") ? context.slice(6) : assignments[context];
    if (id === undefined) {
      continue;
    }
    if (id === MUSIC_SILENT) {
      return null;
    }
    if (Object.prototype.hasOwnProperty.call(tracks, id) && !unavailable.has(id)) {
      return id;
    }
  }
  return FALLBACK_MUSIC_TRACK;
}

// ---- the room editor's music button

const EDITOR_MUSIC_KEY = "mageQuest.editorMusic";

// What the editor's music button cycles through: the editor's own theme, every other track, then silence.
function editorMusicChoices(tracks = MUSIC_TRACKS) {
  return ["editor", ...Object.keys(tracks).filter((id) => id !== "editor"), MUSIC_SILENT];
}

function editorMusicName(choice, tracks = MUSIC_TRACKS) {
  if (choice === MUSIC_SILENT) {
    return "Off";
  }
  return Object.prototype.hasOwnProperty.call(tracks, choice) ? tracks[choice].name : tracks.editor.name;
}

// The saved choice, or "editor" when there is none or it names a track that is not there any more.
function loadEditorMusic(storage, tracks = MUSIC_TRACKS) {
  try {
    const saved = storage.getItem(EDITOR_MUSIC_KEY);
    if (saved === MUSIC_SILENT || (typeof saved === "string" && Object.prototype.hasOwnProperty.call(tracks, saved))) {
      return saved;
    }
  } catch (error) {
    // storage missing or blocked
  }
  return "editor";
}

// Returns false when storage refused.
function saveEditorMusic(storage, choice) {
  try {
    storage.setItem(EDITOR_MUSIC_KEY, choice);
  } catch (error) {
    return false;
  }
  return true;
}
