// A check that runs at startup (see setup in sketch.js): if a game file from an update was not copied
// in, the page says which, instead of the game breaking in confusing ways.

// If a file from an update was not copied in (or index.html was not updated to load it), the game
// breaks in confusing ways: the player stuck, or nothing drawn. Each line here is something an
// update added and the file it lives in. Any that are missing mean some files are out of date,
// and the page says which.
const FILES_ADDED_BY_UPDATES = [
  { file: "src/model/npcs/shop.js", exists: () => typeof Shopkeeper !== "undefined" },
  { file: "src/model/menus/shop-menu.js", exists: () => typeof ShopMenu !== "undefined" },
  { file: "src/controller/shop-input.js", exists: () => typeof getShopAction !== "undefined" },
  { file: "src/view/shop-view.js", exists: () => typeof drawShopMenu !== "undefined" },
  { file: "src/model/items/item-catalog.js", exists: () => typeof createCatalogItem !== "undefined" },
  { file: "src/model/core/height.js", exists: () => typeof stepHeight !== "undefined" },
  { file: "src/view/height-view.js", exists: () => typeof drawShadow !== "undefined" },
  { file: "src/model/game/experience.js", exists: () => typeof xpForEnemy !== "undefined" },
  { file: "src/view/player-view.js (the newest one)", exists: () => typeof drawXpHud !== "undefined" },
  { file: "src/model/game/profile.js", exists: () => typeof Profile !== "undefined" },
  { file: "src/model/player/skills.js", exists: () => typeof SKILL_DEFS !== "undefined" },
  { file: "src/view/skill-view.js", exists: () => typeof drawSkillHud !== "undefined" },
  { file: "src/model/items/locks.js", exists: () => typeof createKey !== "undefined" },
  { file: "src/model/world/dungeon-locks.js", exists: () => typeof stockDungeonLocks !== "undefined" },
  { file: "src/model/menus/skill-choice-menu.js", exists: () => typeof SkillChoiceMenu !== "undefined" },
  { file: "src/controller/skill-choice-input.js", exists: () => typeof getSkillChoiceAction !== "undefined" },
  { file: "src/view/skill-choice-view.js", exists: () => typeof drawSkillChoiceMenu !== "undefined" },
  { file: "src/model/items/item-upgrades.js", exists: () => typeof ITEM_UPGRADES !== "undefined" },
  { file: "src/model/npcs/gear-station.js", exists: () => typeof GearStation !== "undefined" },
  { file: "src/model/menus/gear-station-menu.js", exists: () => typeof GearStationMenu !== "undefined" },
  { file: "src/view/gear-station-view.js", exists: () => typeof drawGearStationMenu !== "undefined" },
  { file: "src/model/player/skill-upgrades.js", exists: () => typeof SKILL_UPGRADES !== "undefined" },
  { file: "src/model/npcs/skill-station.js", exists: () => typeof SkillStation !== "undefined" },
  { file: "src/model/menus/skill-station-menu.js", exists: () => typeof SkillStationMenu !== "undefined" },
  { file: "src/view/skill-station-view.js", exists: () => typeof drawSkillStationMenu !== "undefined" },
  { file: "src/model/player/player-stats.js (the newest one)", exists: () => typeof BERRIES_PER_HEART !== "undefined" },
  { file: "src/model/editor/custom-rooms.js", exists: () => typeof loadCustomRooms !== "undefined" },
  { file: "src/model/editor/room-editor.js", exists: () => typeof RoomEditor !== "undefined" },
  { file: "src/model/editor/editor-help.js", exists: () => typeof editorItemHelp !== "undefined" },
  { file: "src/controller/editor-input.js", exists: () => typeof EditorSession !== "undefined" },
  { file: "src/view/editor-view.js", exists: () => typeof drawEditorScreen !== "undefined" },
  { file: "src/editor-screen.js", exists: () => typeof openRoomEditor !== "undefined" }
];

// The files that look missing or old, as a list (empty when all is well).
function findMissingFiles() {
  return FILES_ADDED_BY_UPDATES.filter((entry) => !entry.exists()).map((entry) => entry.file);
}

// Puts a red notice at the top of the page naming the files that look missing.
function showMissingFilesNotice(files) {
  const notice = document.createElement("div");
  notice.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:99999;padding:12px 16px;"
    + "background:#a00;color:#fff;font:16px sans-serif;";
  notice.textContent = "Some game files are missing or out of date, so the game will not work "
    + "properly. Copy these over from the updates, and use the newest index.html: " + files.join(", ");
  document.body.appendChild(notice);
}
