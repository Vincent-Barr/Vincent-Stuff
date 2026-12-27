// The screens of the game, one per game state (GAME_STATES in model/game/game.js). p5 calls draw(),
// keyPressed() and mousePressed() in sketch.js, which pass them to the entry for the current state:
//   draw()                   draws the screen (the background is already drawn)
//   key(key, keyCode)        a keyPressed() handler, see screen-keys.js
//   mousePressed(pointer)    a click, with the pointer in page coordinates; leave it out when a
//                            screen ignores the mouse
// The functions are looked up when they are used, so the files they live in can load in any order.

const SCREENS = {
  [GAME_STATES.TITLE]: {
    draw: () => {
      drawTitleScreen(titleMenu);
      drawRadio();
    },
    key: (key, keyCode) => menuScreenKey(key, keyCode)
  },
  [GAME_STATES.FILES]: {
    draw: () => drawFileSelect(game, fileSummaries, eraseArmed),
    key: (key) => fileSelectKey(key)
  },
  [GAME_STATES.CREDITS]: {
    draw: () => {
      drawCreditsScreen(game.creditsScroll);
      drawRadio();
    },
    key: (key, keyCode) => creditsKey(key, keyCode)
  },
  [GAME_STATES.EDITOR]: {
    draw: () => drawEditorFrame(),
    key: (key, keyCode) => (editorKeyPressed(key, keyCode) ? false : undefined)
  },
  [GAME_STATES.PAUSED]: {
    draw: () => {
      drawRunScene(run);
      drawPauseScreen(pauseMenu, pauseMessage);
    },
    key: (key, keyCode) => menuScreenKey(key, keyCode)
  },
  [GAME_STATES.SETTINGS]: {
    draw: () => {
      if (game.settingsReturn === GAME_STATES.PAUSED) {
        drawRunScene(run);
      }
      drawSettingsScreen(settingsMenu);
    },
    key: (key, keyCode) => menuScreenKey(key, keyCode)
  },
  [GAME_STATES.MODEL]: {
    draw: () => drawModelMenu(game),
    key: (key) => pickKey(key)
  },
  [GAME_STATES.MENU]: {
    draw: () => drawClassMenu(game),
    key: (key) => pickKey(key)
  },
  [GAME_STATES.CUSTOMIZE]: {
    draw: () => drawCustomizeMenu(game),
    key: (key) => customizeKey(key),
    mousePressed: (pointer) => customizeMousePressed(pointer)
  },
  [GAME_STATES.PLAYING]: {
    draw: () => drawRunFrame(),
    key: (key, keyCode) => playingKey(key, keyCode),
    mousePressed: (pointer) => runMousePressed(pointer)
  },
  [GAME_STATES.INVENTORY]: {
    draw: () => drawInventoryScreen(),
    key: (key, keyCode) => inventoryKey(key, keyCode),
    mousePressed: (pointer) => runMousePressed(pointer)
  },
  [GAME_STATES.DEAD]: {
    draw: () => drawRunFrame(), // the run keeps drawing behind the death screen
    key: (key, keyCode) => deadKey(key, keyCode)
  },
  [GAME_STATES.COMPLETE]: {
    draw: () => drawCompletionFrame(),
    key: (key, keyCode) => completeKey(key, keyCode)
  }
};
