// Permanent unlocks: everything the player has ever unlocked. It is saved apart from the profile and
// the saved game, so that New Run, winning and a full wipe all leave it alone.
// No p5 drawing calls and no direct use of the browser, so Jasmine can test it.

const UNLOCKS_STORAGE_KEY = "mage-quest-unlocks";
const UNLOCK_KINDS = Object.freeze(["elements", "weapons", "friends", "skills", "consumables"]);

class Unlocks {
  constructor() {
    for (const kind of UNLOCK_KINDS) {
      this[kind] = [];
    }
  }

  has(kind, id) {
    return UNLOCK_KINDS.includes(kind) && this[kind].includes(id);
  }

  // Returns false (and changes nothing) for an unknown kind, a bad id or one already unlocked.
  add(kind, id) {
    if (!UNLOCK_KINDS.includes(kind) || typeof id !== "string" || id === "" || this.has(kind, id)) {
      return false;
    }
    this[kind].push(id);
    return true;
  }

  // Records the skills a profile has. Returns true when any of them was new.
  recordProfile(profile) {
    let changed = false;
    for (const id of profile.unlockedSkills) {
      changed = this.add("skills", id) || changed;
    }
    return changed;
  }

  toJSON() {
    return Object.fromEntries(UNLOCK_KINDS.map((kind) => [kind, [...this[kind]]]));
  }

  static fromJSON(data) {
    const unlocks = new Unlocks();
    for (const kind of UNLOCK_KINDS) {
      if (data && Array.isArray(data[kind])) {
        data[kind].forEach((id) => unlocks.add(kind, id));
      }
    }
    return unlocks;
  }
}

function loadUnlocks(storage) {
  try {
    return Unlocks.fromJSON(JSON.parse(storage.getItem(UNLOCKS_STORAGE_KEY)));
  } catch (error) {
    return new Unlocks(); // no storage, or data that cannot be read
  }
}

function saveUnlocks(unlocks, storage) {
  try {
    storage.setItem(UNLOCKS_STORAGE_KEY, JSON.stringify(unlocks.toJSON()));
    return true;
  } catch (error) {
    return false;
  }
}
