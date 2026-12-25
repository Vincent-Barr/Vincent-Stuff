// What keys do on the shop screen. Logic only (no drawing, see view/shop-view.js), so Jasmine can
// test it. W and S or Up and Down pick an item, A and D or Left and Right or Tab switch between
// buying and selling, Space, Enter or F buys (or sells) it, Escape or X leaves.
// Which keys these are is set in menu-keys.js.

// What a key does: { type: "row", step } | { type: "mode" } | { type: "buy" } | { type: "close" },
// or null.
function getShopAction(key, keyCode) {
  const lower = typeof key === "string" ? key.toLowerCase() : "";
  if (isMenuKey("up", keyCode, lower)) {
    return { type: "row", step: -1 };
  }
  if (isMenuKey("down", keyCode, lower)) {
    return { type: "row", step: 1 };
  }
  if (isMenuKey("switchMode", keyCode, lower) || isMenuKey("left", keyCode, lower) || isMenuKey("right", keyCode, lower)) {
    return { type: "mode" };
  }
  if (isMenuKey("buy", keyCode, lower)) {
    return { type: "buy" };
  }
  if (isMenuKey("close", keyCode, lower)) {
    return { type: "close" };
  }
  return null;
}

// Does what a key does on the open shop screen. buyer is the player's inventory. Returns true when
// the key meant something here.
function performShopAction(menu, buyer, action) {
  if (action === null) {
    return false;
  }
  if (action.type === "row") {
    menu.moveCursor(action.step, buyer);
  } else if (action.type === "mode") {
    menu.toggleMode();
  } else if (action.type === "buy") {
    menu.confirmHighlighted(buyer);
  } else {
    menu.close();
  }
  return true;
}

// Does what a key does on the open skill station screen. Same keys as the shop (see getShopAction),
// except that there is no buying and selling to switch between. player is who is buying. Returns
// true when the key meant something here.
function performSkillStationAction(menu, player, action) {
  if (action === null) {
    return false;
  }
  if (action.type === "row") {
    menu.moveCursor(action.step, player);
  } else if (action.type === "buy") {
    menu.buyHighlighted(player);
  } else if (action.type === "close") {
    menu.close();
  }
  return true;
}

// Does what a key does on the open weapon and gear station screen. Same keys as the skill station.
// Returns true when the key meant something here.
function performGearStationAction(menu, player, action) {
  if (action === null) {
    return false;
  }
  if (action.type === "row") {
    menu.moveCursor(action.step, player);
  } else if (action.type === "buy") {
    menu.buyHighlighted(player);
  } else if (action.type === "close") {
    menu.close();
  }
  return true;
}
