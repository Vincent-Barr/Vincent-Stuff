// The game-wide state: the constants and the globals that every screen shares. Loaded before the other
// src/app files and sketch.js. Other files read these names (game, run, camera, settings, bindings, ...).

// The game screen is always 1280x720. fitToWindow() scales the whole page to fit the browser
// window, so zooming or resizing never changes how much of the game you can see.
// The room stays 640x400 (a multiple of 16 for the wall tiles) in the middle of it.
const CANVAS_WIDTH = 1280;
const CANVAS_HEIGHT = 720;
const WORLD_ZOOM = 2; // the world is drawn this many times bigger than its pixels; the HUD is not
let game;
let completionFrame = 0; // frames since the completion screen started
let run; // the run in progress: run.player, run.room, run.dungeon and the shots (model/game/run.js)
let overworlds; // the three big outdoor areas of the run, in order (model/world/overworld.js)
let camera; // which part of the overworld the screen shows (model/world/camera.js)
let roomGraphics = new Map(); // room -> { graphic, version }, the room's picture and the room.tileVersion it shows
let bankedGold = 0; // gold a death cannot take, kept between runs (see Run.goldAfterDeath)
let usedCheckpoint = false; // whether the last death had a checkpoint to go back to
let settings; // the saved settings (model/core/settings.js)
let bindings; // the keys of the chosen controls preset (controller/key-bindings.js)
let gameAudio; // sound effects and music (view/audio.js)
let titleMenu;
let pauseMenu;
let activeFile = 0; // the save file in use, 0 to FILE_COUNT - 1
let fileSummaries = []; // what the file select screen shows (model/game/save-files.js)
let eraseArmed = false; // X was pressed once on the file select screen
let settingsMenu;
let pauseMessage = ""; // how the last Save Game went, or why it cannot be chosen
let worldFrame = 0; // frames the world has moved, so animations stop with it
// The inventory screen: the slot the keyboard is on, the drag and selection from the mouse, and the lines in the
// info box. (inventory-ui.js)
const inventoryUi = { cursor: 0, drag: null, selection: null, infoLines: [] };
let resumeInputBlocked = false;
let activeDialogue;
let activeShop; // the shop screen, open while the player is buying from a shopkeeper (model/menus/shop-menu.js)
let activeGearStation; // the weapon and gear station screen, open while the player is buying upgrades for their items (model/menus/gear-station-menu.js)
let activeSkillStation; // the skill station screen, open while the player is buying skill upgrades (model/menus/skill-station-menu.js)
let activeSkillChoice; // the skill choice screen, open while the player picks a skill from a locked chest (model/menus/skill-choice-menu.js)
const debugMenu = new DebugMenu(); // F4 or ` (controller/debug-menu.js)
let setupDone = false; // draw() waits for this, because setup() loads art with await
//temp
const ROOM_WIDTH = 640;
const ROOM_HEIGHT = 400;
const ROOM_X = (CANVAS_WIDTH - ROOM_WIDTH) / 2;
const ROOM_Y = (CANVAS_HEIGHT - ROOM_HEIGHT) / 2;
let pageScale = 1; // set by fitToWindow(), also used to line up the page background
let pageLeft = 0;
let pageTop = 0;
