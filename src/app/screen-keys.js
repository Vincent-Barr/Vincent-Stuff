// What a key does on each screen. Each handler is a p5 keyPressed() handler: it returns false when
// the browser should not act on the key (Space and the arrows would scroll the page) and nothing
// otherwise. screen-table.js says which screen uses which.

// Space and the arrows are the game's keys, so the page must not scroll with them.
function swallowScrollKeys(keyCode) {
  if (
    keyCode === LEFT_ARROW || keyCode === RIGHT_ARROW ||
    keyCode === UP_ARROW || keyCode === DOWN_ARROW ||
    keyCode === KEY.SPACE
  ) {
    return false;
  }
}

// The title, pause and settings screens: a list the highlight moves down.
function menuScreenKey(key, keyCode) {
  const menu = getScreenMenu();
  const selected = menu.selected;
  if (handleWidgetMenuKey(menu, keyCode)) {
    gameAudio.playSfx(menu.selected !== selected ? "menu" : "menu_pick");
    return false;
  }
}

function creditsKey(key, keyCode) {
  if (MENU_KEYS.up.includes(keyCode)) {
    game.scrollCredits(-1);
  } else if (MENU_KEYS.down.includes(keyCode)) {
    game.scrollCredits(1);
  } else if (keyCode === ESCAPE || keyCode === BACKSPACE) {
    game.closeCredits();
  }
  return false;
}

// The file select screen. Erasing takes X twice; any other key calls it off.
function fileSelectKey(key) {
  const action = getFileAction(key);
  if (action === null) {
    eraseArmed = false;
    return;
  }
  const index = game.menuIndex;
  const armed = eraseArmed;
  eraseArmed = false;
  if (action.type === "erase") {
    const { save, profile } = fileSummaries[index];
    const empty = save === null && profile.wins === 0 && profile.xp === 0;
    if (armed) {
      eraseSaveFile(index);
    } else {
      eraseArmed = !empty;
    }
  } else if (action.type === "move") {
    game.moveMenuCursor(action.step);
  } else if (action.type === "back") {
    if (!armed) {
      game.menuBack();
    }
  } else if (!armed) {
    chooseFile(index);
  }
  gameAudio.playSfx("menu");
  return false; // Space would scroll the page
}

// The playermodel and class screens.
function pickKey(key) {
  if (handleMenuKey(key)) {
    return false; // Space would scroll the page
  }
}

// The character creator.
function customizeKey(key) {
  if (game.isEnteringHex()) {
    // Typing a hex code: the digits, Backspace, Enter and Escape. Space and Backspace would
    // scroll the page or go back, so those are swallowed; other keys are left alone.
    const typed = getHexEntryAction(key);
    if (typed === null) {
      return key === " " ? false : undefined;
    }
    if (typed.type === "digit") {
      game.typeHexDigit(typed.digit);
    } else if (typed.type === "backspace") {
      game.deleteHexDigit();
    } else if (typed.type === "apply") {
      game.confirmHexEntry();
    } else {
      game.cancelHexEntry();
    }
    return false;
  }
  const action = getCustomizeAction(key);
  if (action === null) {
    return; // leave every other key alone (Tab, F5, ...)
  }
  if (action.type === "part") {
    game.moveMenuCursor(action.step);
    gameAudio.playSfx("menu");
  } else if (action.type === "color") {
    game.cycleHighlightedColor(action.dx, action.dy);
    gameAudio.playSfx("menu");
  } else if (action.type === "hex") {
    game.startHexEntry();
  } else {
    finishCustomizing();
  }
  return false; // Space would scroll the page
}

// A click in the character creator: a part's tab or a swatch of the grid.
function customizeMousePressed(pointer) {
  const click = getCustomizeClick(pointer.x, pointer.y);
  if (click === null || game.isEnteringHex()) {
    return;
  }
  if (click.type === "part") {
    game.moveMenuCursor(click.index - game.menuIndex);
  } else {
    game.pickSwatch(click.column, click.row);
  }
  gameAudio.playSfx("menu");
  return false;
}

// A key while the debug menu is open: pick an entry or category, do the entry, or close.
function handleDebugMenuKey(key, keyCode) {
  const action = getDebugMenuAction(key, keyCode);
  if (action === null) {
    return;
  }
  if (action.type === "row") {
    debugMenu.moveRow(action.step);
  } else if (action.type === "tab") {
    debugMenu.moveTab(action.step);
  } else if (action.type === "activate") {
    debugMenu.activate({ run, dialogue: activeDialogue });
  } else {
    debugMenu.close();
    resumeInputBlocked = true;
  }
}

// Playing a run. The debug menu and the modal screens come first and take every key they get.
function playingKey(key, keyCode) {
  if (!anyModalActive() && isDebugMenuToggleKey(key, keyCode)) {
    debugMenu.toggle();
    resumeInputBlocked = !debugMenu.open; // keys still held when it closes do not move the player
    return false;
  }
  if (debugMenu.open) {
    handleDebugMenuKey(key, keyCode);
    return false; // the game ignores every key while the menu is open
  }
  if (handleModalKey(key, keyCode)) {
    return false;
  }
  const action = bindings.getAction(keyCode);
  if (activeDialogue.isActive() && !run.player.isDead()) {
    handleDialogueKey(action, keyCode);
    return false; // Space and the arrows would scroll the page
  }
  if (action === "inventory") {
    toggleInventoryMenu();
    return false;
  }
  if (action === "pause") {
    pauseGame();
    return false;
  }
  if (isWeaponSwitchKey(key, bindings)) {
    if (run.player.switchWeapon()) gameAudio.playSfx("switch_weapon");
    return false;
  }
  // In a sidescroller room, of these only jumping and Dash work so far.
  if (run.side && ["interact", "skill", "item1", "item2", "item3", "jump"].includes(action)) {
    if (action === "jump") {
      if (run.side.onGround || run.side.climbing) gameAudio.playSfx("jump");
      run.side.jump();
    }
    if (action === "skill" && run.player.getEquippedSkill() === "dash" && run.side.dash()) {
      run.player.slashFrames = 0; // a dash breaks off a swing
      gameAudio.playSfx("dash");
    }
    return false;
  }
  if (action === "interact" && interact()) {
    return false;
  }
  // Skills: one key uses the equipped one (or, for the drill, brings the player back up), another
  // moves on to the next one the player knows. Not while talking: the world is halted then.
  if (action === "skill") {
    if (!activeDialogue.isActive()) {
      if (run.player.useSkill(run.room)) {
        gameAudio.playSfx(run.player.getEquippedSkill() === "dash" ? "dash" : "skill");
      }
    }
    return false;
  }
  if (action === "item1" || action === "item2" || action === "item3") {
    const index = Number(action.slice(4)) - 1;
    const id = quickSlots(run.player.inventory)[index]; // read first: using the last one empties it
    if (useQuickSlot(run, index)) {
      gameAudio.playSfx(id === "bomb" ? "bomb_place" : "heal");
    } else {
      gameAudio.playSfx("error");
    }
  }
  if (action === "switchSkill") {
    if (run.player.switchSkill()) gameAudio.playSfx("menu");
    return false;
  }
  // Jump. Not while talking: the world is halted then, so the jump would hang in the air. (The
  // shop, lessons and skill choice screens take every key before this point.)
  if (action === "jump") {
    if (!activeDialogue.isActive()) {
      // while buried, the jump key bursts out of the drill
      if (run.player.leapFromDrill(run.room) || run.player.jump()) gameAudio.playSfx("jump");
    }
    return false;
  }
  return swallowScrollKeys(keyCode);
}

function inventoryKey(key, keyCode) {
  if (bindings.getAction(keyCode) === "inventory") {
    toggleInventoryMenu();
    return false;
  }
  handleInventoryKey(keyCode);
  return false;
}

function deadKey(key, keyCode) {
  if (keyCode === ENTER && game.restartAfterDeath()) {
    if (usedCheckpoint) {
      returnToCheckpoint();
    } else {
      startRun(); // the same character, from nothing
      saveGame(getFileStorage(), run); // so the file is there after leaving the page
    }
    return false;
  }
  if (keyCode === ESCAPE && game.newRun()) {
    showTitleMenu(); // back to the title
    return false;
  }
  return swallowScrollKeys(keyCode);
}

function completeKey(key, keyCode) {
  if (keyCode === ENTER) {
    if (isCompletionIntroDone(completionFrame)) {
      game.closeCompletion(); // back to the title
      showTitleMenu();
    } else {
      completionFrame = COMPLETION_TIMING.end; // skip the intro
    }
    return false;
  }
  return swallowScrollKeys(keyCode);
}

// Clicking on the HUD button, or in the inventory.
function runMousePressed(pointer) {
  if (inventoryHudButtonAt(pointer.x, pointer.y, !game.isInventory())) {
    toggleInventoryMenu();
    return false;
  }
  if (!game.isInventory()) {
    return;
  }
  return inventoryMousePressed(pointer);
}

// A key on the playermodel or class screen: move the highlight, pick it, or go back.
// Returns true when the key was one of those, so the page does not scroll on Space.
function handleMenuKey(key) {
  const action = getMenuAction(key);
  if (action === null) {
    return false;
  }
  if (action.type === "move") {
    game.moveMenuCursor(action.step);
    gameAudio.playSfx("menu");
  } else if (action.type === "back") {
    game.menuBack();
    if (game.isFileSelect()) {
      game.menuIndex = activeFile;
      refreshFileSummaries();
    }
  } else if (game.confirmMenuChoice()) {
    gameAudio.playSfx("menu_pick");
  }
  return true;
}

// The menu of the screen being shown, or null on a screen without one.
function getScreenMenu() {
  if (game.isTitle()) {
    return titleMenu;
  }
  if (game.isPaused()) {
    return pauseMenu;
  }
  if (game.isSettings()) {
    return settingsMenu;
  }
  return null;
}
