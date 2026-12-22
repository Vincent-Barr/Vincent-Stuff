// Starting, continuing, pausing and ending runs, and the title, pause and settings menus that lead to
// them. Plain functions over the game-wide state in state.js.

// The dungeon for a stage, built with the rooms saved from the room editor that are switched on for
// it (see custom-rooms.js). If anything goes wrong with those rooms the dungeon is built without
// them, so a room made in the editor can never stop a run.
function generateDungeonWithCustomRooms(stage, seed) {
  const options = { screenX: ROOM_X, screenY: ROOM_Y, seed };
  try {
    const extraTemplates = usableCustomTemplates(loadCustomRooms(getBrowserStorage()), stage);
    return generateDungeonFor(stage, { ...options, extraTemplates });
  } catch (error) {
    console.warn("The rooms from the room editor were left out of the dungeon:", error.message);
    return generateDungeonFor(stage, options);
  }
}

// Makes the dungeon for the overworld the player is entering it from (the first overworld has the
// first dungeon, and so on). The run calls this the first time the
// player walks onto the dungeon entrance in an overworld.
function makeDungeon(entrance, fromOverworld, seed) {
  releaseRoomGraphics(overworlds); // the last dungeon's pictures go, the overworlds' stay
  const dungeon = generateDungeonWithCustomRooms(fromOverworld.index, seed);
  console.log(dungeon.name + " seed:", dungeon.seed); // pass this as seed to replay a dungeon
  dungeon.start.items = []; // nothing lies in the starting room
  clearDyingEnemies();
  return dungeon;
}

// Saves the profile. It runs after every change to it (see Profile.onChange).
function saveCurrentProfile() {
  saveProfile(game.profile, getBrowserStorage());
  if (game.unlocks.recordProfile(game.profile)) {
    saveUnlocks(game.unlocks, getBrowserStorage());
  }
}

// Starts a new run with the class, model and look picked on the menus. It begins in the first
// overworld; each dungeon is made when the player first walks into it.
function startRun() {
  releaseRoomGraphics(null); // free the old run's pictures
  overworlds = createOverworlds(ROOM_X, ROOM_Y); // houses sit where a dungeon room would
  run = new Run(
    null, game.selectedClass, game.selectedModel, game.appearance, overworlds, makeDungeon, makeFinalRoom(),
    game.profile, bankedGold
  );
  resetRunScreens();
}

// Continue on the title screen: carries on from the saved game (model/game/save-game.js). A save that
// cannot be loaded leaves the title screen up, with Continue greyed out.
function continueGame() {
  const save = loadSave(getBrowserStorage());
  releaseRoomGraphics(null);
  overworlds = createOverworlds(ROOM_X, ROOM_Y);
  const loaded = save === null ? null : runFromSave(save, overworlds, makeDungeon, makeFinalRoom(), game.profile);
  if (loaded === null || !game.continueRun(save)) {
    showTitleMenu();
    return;
  }
  run = loaded;
  saveBank(run.bankedGold); // the save's gold is the gold now
  resetRunScreens();
}

// The room after the last dungeon's boss.
function makeFinalRoom() {
  const finalRoom = new FinalRoom(ROOM_X, ROOM_Y);
  finalRoom.tileTint = DUNGEON_DEFINITIONS[DUNGEON_DEFINITIONS.length - 1].tileTint;
  return finalRoom;
}

// Clears what the last run left on screen, for a run that has just started or been loaded.
function resetRunScreens() {
  run.onEnterDungeon = (landing) => writeCheckpointIfOwned(landing);
  updateCamera();
  debugMenu.close();
  clearDyingEnemies();
  clearInventoryUiState();
  inventoryUi.cursor = 0;
  resumeInputBlocked = true; // a key held to start the run does not attack
  activeDialogue.close();
  closeModals();
}

// A checkpoint the player holds is brought up to date on the way into a dungeon.
function writeCheckpointIfOwned(landing) {
  if (loadCheckpoint(getBrowserStorage()) !== null) {
    writeCheckpoint(getBrowserStorage(), run, game.profile, landing);
  }
}

// After a death that used a checkpoint: loads what applyDeath put in the save slot.
function returnToCheckpoint() {
  const save = loadSave(getBrowserStorage());
  releaseRoomGraphics(null);
  overworlds = createOverworlds(ROOM_X, ROOM_Y);
  run = runFromSave(save, overworlds, makeDungeon, makeFinalRoom(), game.profile);
  saveBank(run.bankedGold);
  resetRunScreens();
}

// Makes the title menu. Continue is greyed out unless there is a save to load, so this runs each
// time the title screen comes up.
function showTitleMenu() {
  titleMenu = buildTitleMenu({
    continueRun: continueGame,
    canContinue: hasSave(getBrowserStorage()),
    newRun: () => game.startNewRun(),
    settings: openSettingsScreen,
    editor: openRoomEditor,
    credits: () => game.openCredits()
  });
}

// Ends the character creator and starts the run.
function finishCustomizing() {
  if (game.finishCustomization()) {
    // A New Run starts over. Done here, so backing out of the character creator loses nothing.
    game.profile.reset();
    deleteSave(getBrowserStorage());
    deleteCheckpoint(getBrowserStorage());
    saveBank(0); // no gold carries over either
    startRun();
  }
}

// Puts a run on hold and shows the pause menu. Does nothing outside a run.
function pauseGame() {
  if (!game || !game.pause()) {
    return;
  }
  gameAudio.pauseMusic(); // now, because draw() stops in a hidden tab
  debugMenu.close();
  const canSave = canSaveRun(run);
  pauseMessage = canSave ? "" : "You can save in the overworld or in a house.";
  pauseMenu = buildPauseMenu({
    resume: resumeGame,
    save: () => {
      pauseMessage = saveGame(getBrowserStorage(), run) ? "Game saved." : "Could not save.";
    },
    canSave,
    settings: openSettingsScreen,
    restart: () => {
      if (game.restartRun()) {
        startRun();
      }
    },
    quit: () => {
      activeDialogue.close();
      if (game.quitToTitle()) {
        showTitleMenu();
      }
    }
  });
}

function resumeGame() {
  if (game.resume()) {
    resumeInputBlocked = true; // keys still held from the menu do not move the player
  }
}

function openSettingsScreen() {
  if (game.openSettings()) {
    settingsMenu = buildSettingsMenu(settings, applySettings, () => game.closeSettings());
  }
}

// Saves the settings and puts them to use at once.
function applySettings() {
  saveSettings(getBrowserStorage(), settings);
  bindings = new KeyBindings(settings.preset);
  gameAudio.applyVolume();
}
