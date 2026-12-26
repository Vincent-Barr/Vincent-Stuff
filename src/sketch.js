// The p5 entry point: setup() once, then draw() and the input callbacks every frame / event. What
// happens on each screen is in the screen table (src/app/screen-table.js); the game-wide state is in
// src/app/state.js.

async function setup() {
  const missingFiles = findMissingFiles();
  if (missingFiles.length > 0) {
    showMissingFilesNotice(missingFiles);
    console.error("Missing or old files:", missingFiles.join(", "));
  }
  await loadPlayerSheets();
  await loadTileImages();
  await loadOverworldImages();
  await loadTilesets();
  await loadEnemySheets();
  await loadMoneySprites();
  await loadItemSprites();
  await loadWeaponSprites();
  await loadChestSprite();
  await loadPrizeBoxSprite();
  await loadHudSheet();
  createCanvas(CANVAS_WIDTH, CANVAS_HEIGHT);
  pixelDensity(1); // one canvas pixel per game pixel, so high density screens do not blur the art
  fitToWindow();
  noSmooth();
  camera = new Camera(CANVAS_WIDTH / WORLD_ZOOM, CANVAS_HEIGHT / WORLD_ZOOM, WORLD_ZOOM);
  buildBackground();
  frameRate(60); // movement is pixels per frame, so keep the frame rate fixed
  game = new Game();
  game.profile = loadProfile(getBrowserStorage()); // what the last visit left: experience, levels, skills
  game.profile.onChange = saveCurrentProfile;
  game.unlocks = loadUnlocks(getBrowserStorage());
  saveCurrentProfile(); // records the skills an older profile already has
  bankedGold = loadBank();
  activeDialogue = new DialogueBox();
  activeShop = new ShopMenu();
  activeSkillStation = new SkillStationMenu();
  activeGearStation = new GearStationMenu();
  activeSkillChoice = new SkillChoiceMenu();
  settings = loadSettings(getBrowserStorage());
  bindings = new KeyBindings(settings.preset);
  gameAudio = new GameAudio(settings);
  showTitleMenu();
  window.addEventListener("blur", pauseGame); // switching away from the window pauses a run
  // The room editor erases with the right mouse button, so the browser's menu stays shut there.
  document.addEventListener("contextmenu", (event) => {
    if (game.isEditor()) {
      event.preventDefault();
    }
  });
  setupDone = true;
}

function draw() {
  // p5 starts calling draw() while the async setup() is still loading images. If draw()
  // throws, p5 stops its loop for good, so nothing is ever drawn.
  // Skip frames until setup() has finished.
  if (!setupDone) {
    return;
  }
  keepLastFrame();
  gameAudio.setMusicPlaying(!game.isRunOnHold());
  background(0);
  updateBackground();
  drawBackground();
  if (debugMenu.open && !game.isPlaying()) {
    debugMenu.close();
  }
  SCREENS[game.state].draw();
  drawTransition();
  updateMusic(); // after the transition, which decides when new music may start
}

function keyPressed() {
  if (!setupDone) {
    return;
  }
  gameAudio.retryMusic();
  if (debugMenu.open && !game.isPlaying()) {
    debugMenu.close();
  }
  return SCREENS[game.state].key(key, keyCode);
}

function mousePressed() {
  if (game.isEditor()) {
    editorMousePressed();
    return false;
  }
  if (debugMenu.open || anyModalActive()) {
    return false; // the menus are keyboard only; keep clicks off the HUD behind them
  }
  const screen = SCREENS[game.state];
  if (screen.mousePressed) {
    return screen.mousePressed(canvasPointer());
  }
}

function mouseDragged() {
  if (game.isEditor()) {
    editorMouseDragged();
    return false;
  }
}

function mouseReleased() {
  if (game.isEditor()) {
    editorMouseReleased();
    return false;
  }
  if (!game.isInventory()) {
    inventoryUi.drag = null;
    return;
  }
  return inventoryMouseReleased(canvasPointer());
}
