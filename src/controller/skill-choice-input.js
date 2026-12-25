// What keys do on the skill choice screen. Logic only (no drawing, see view/skill-choice-view.js),
// so Jasmine can test it. A and D, W and S, the arrow keys or Tab move between the skills, and
// Space, Enter or F learns the highlighted one. There is no key to leave: the key is already spent.
// Which keys these are is set in menu-keys.js.

// What a key does: { type: "move", step } | { type: "pick" }, or null.
function getSkillChoiceAction(key, keyCode) {
  const lower = typeof key === "string" ? key.toLowerCase() : "";
  if (isMenuKey("left", keyCode, lower) || isMenuKey("up", keyCode, lower)) {
    return { type: "move", step: -1 };
  }
  if (isMenuKey("right", keyCode, lower) || isMenuKey("down", keyCode, lower) || isMenuKey("switchMode", keyCode, lower)) {
    return { type: "move", step: 1 };
  }
  if (isMenuKey("buy", keyCode, lower)) {
    return { type: "pick" };
  }
  return null;
}

// Does what a key does on the open screen. Returns true when the key meant something here.
// keyNames are the names of the skill keys, for the "Learned ..." notice (see the menu).
function performSkillChoiceAction(menu, action, keyNames) {
  if (action === null) {
    return false;
  }
  if (action.type === "move") {
    menu.moveCursor(action.step);
  } else {
    menu.confirmHighlighted(keyNames);
  }
  return true;
}
