// The one-use checkpoint: bought with Thrills, refreshed every time the player enters a dungeon,
// and used up by dying. Without one, a death wipes the run and the profile (unlocks.js survives).
// No p5 drawing calls. Load after save-game.js.

const CHECKPOINT_KEY = "mageQuest.checkpoint";
const CHECKPOINT_PRICE = 20; // Thrills. Change this one number to change the price

function loadCheckpoint(storage) {
  try {
    const data = JSON.parse(storage.getItem(CHECKPOINT_KEY));
    return data !== null && validateSave(data.run) ? data : null;
  } catch (error) {
    return null;
  }
}

// Records the run and profile as they are now. position, when given, is where the player comes back.
function writeCheckpoint(storage, run, profile, position = null) {
  const data = runToSave(run);
  if (!storage || data === null) {
    return false;
  }
  if (position !== null) {
    Object.assign(data.player, { x: position.x, y: position.y });
    data.entrySpot = { x: position.x, y: position.y };
  }
  try {
    storage.setItem(CHECKPOINT_KEY, JSON.stringify({ run: data, profile: profile.toJSON() }));
    return true;
  } catch (error) {
    return false;
  }
}

// Returns "bought", "owned", "poor" or "failed". Thrills are only spent on "bought".
function buyCheckpoint(storage, run, profile) {
  if (loadCheckpoint(storage) !== null) {
    return "owned";
  }
  if (!profile.spendXp(CHECKPOINT_PRICE)) {
    return "poor";
  }
  if (!writeCheckpoint(storage, run, profile)) {
    profile.gainXp(CHECKPOINT_PRICE);
    return "failed";
  }
  saveGame(storage, run); // or leaving without saving would give the price back and keep the checkpoint
  return "bought";
}

function deleteCheckpoint(storage) {
  try {
    storage.removeItem(CHECKPOINT_KEY);
  } catch (error) {
    // blocked storage: nothing could have been saved there
  }
}

// What a death does. With a checkpoint, it becomes the saved game and is used up: returns true.
// Without one, the saved game and the profile are wiped: returns false.
function applyDeath(storage, profile) {
  const checkpoint = loadCheckpoint(storage);
  deleteCheckpoint(storage);
  deleteSave(storage);
  if (checkpoint === null) {
    profile.reset();
    return false;
  }
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(checkpoint.run));
  } catch (error) {
    profile.reset();
    return false;
  }
  profile.restore(checkpoint.profile);
  return true;
}
