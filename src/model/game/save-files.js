// The save files picked on the file select screen. Each file has its own saved game, checkpoint, profile,
// unlocks, banked gold and bestiary. Settings and the room editor's rooms are shared by all of them.
// No p5 drawing calls. Load after save-game.js and checkpoint.js.

const FILE_COUNT = 3;
const FILE_NUMBERS = Object.freeze([1, 2, 3]);

// A view of storage that reads and writes one file's keys (index 0 to FILE_COUNT - 1). The first file uses
// the plain key names, so progress from before there were files shows up as File 1.
function fileStorage(storage, index) {
  if (!storage || index === 0) {
    return storage;
  }
  const prefix = "file" + (index + 1) + ".";
  return {
    getItem: (key) => storage.getItem(prefix + key),
    setItem: (key, value) => storage.setItem(prefix + key, value),
    removeItem: (key) => storage.removeItem(prefix + key)
  };
}

// What the file select screen shows: { save, profile }. save is null when there is no game to carry on.
function readFileSummary(storage, index) {
  const file = fileStorage(storage, index);
  return { save: loadSave(file), profile: loadProfile(file) };
}

// Empties one file, unlocks and bestiary included. The other files are left alone.
function eraseFile(storage, index) {
  const file = fileStorage(storage, index);
  const keys = [SAVE_KEY, CHECKPOINT_KEY, PROFILE_STORAGE_KEY, UNLOCKS_STORAGE_KEY, BANK_KEY,
    BESTIARY_STORAGE_KEY];
  for (const key of keys) {
    try {
      file.removeItem(key);
    } catch (error) {
      // blocked storage: nothing could have been saved there
    }
  }
}
