// The three full-screen menus that open over a run: the shop, the two stations and the skill choice.
// While one is open it takes every key (so the player stays put and Q, I and the like do nothing
// behind it) and ignores the mouse. Add a new modal here and every place that has to stop for one
// (the world halting, the mouse, the debug menu, a death) picks it up.

// Each modal's menu and what a key does in it.
function modalKeyHandlers() {
  return [
    {
      menu: activeShop,
      onKey: (key, keyCode) => performShopAction(activeShop, run.player.inventory, getShopAction(key, keyCode))
    },
    {
      menu: activeSkillStation,
      onKey: (key, keyCode) => performSkillStationAction(activeSkillStation, run.player, getShopAction(key, keyCode))
    },
    {
      menu: activeGearStation,
      onKey: (key, keyCode) => performGearStationAction(activeGearStation, run.player, getShopAction(key, keyCode))
    },
    {
      // the only way out of the skill choice is to pick
      menu: activeSkillChoice,
      onKey: (key, keyCode) => performSkillChoiceAction(
        activeSkillChoice, getSkillChoiceAction(key, keyCode), getSkillKeyNames()
      )
    }
  ];
}

function anyModalActive() {
  return modalKeyHandlers().some((modal) => modal.menu.isActive());
}

function closeModals() {
  for (const modal of modalKeyHandlers()) {
    modal.menu.close();
  }
}

// Gives the key to the modal that is open. Returns false when none is. When the key closes it, keys
// still held (W or S from browsing, a key from choosing) do not walk or attack until released.
function handleModalKey(key, keyCode) {
  const modal = modalKeyHandlers().find((candidate) => candidate.menu.isActive());
  if (modal === undefined) {
    return false;
  }
  const { menu } = modal;
  const before = [menu.index, menu.mode, menu.message];
  modal.onKey(key, keyCode);
  if (!menu.isActive()) {
    resumeInputBlocked = true;
    gameAudio.playSfx(menu === activeSkillChoice ? "learn" : "pause_close");
  } else if (menu.message && menu.message !== before[2]) {
    const refused = /not enough|not learned|already|cannot|no use|full|sold out/i.test(menu.message);
    gameAudio.playSfx(refused ? "error" : "coin");
  } else if (menu.index !== before[0] || menu.mode !== before[1]) {
    gameAudio.playSfx("menu");
  }
  return true;
}
