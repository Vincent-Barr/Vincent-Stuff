// What the player can do in the world: talk to NPCs, open chests, use shrines, pick up choice items.

// True when the NPC runs a shop.
function isMerchant(npc) {
  return npc instanceof Shopkeeper;
}

function openShopScreen(merchant) {
  if (!isMerchant(merchant)) {
    return false;
  }
  return activeShop.open(merchant);
}

// Opens the chest within reach, if there is one. An ordinary chest throws out its loot. A locked
// one needs a key of its color from the bag: with one it opens and its skills come up on the choice
// screen, and without one the player is only told (by the prompt over it) what it needs. Returns
// whether there was a chest to try.
function openNearbyChest() {
  const chest = run.room.chests.find((c) => !c.opened && c.isPlayerNear(run.player));
  if (!chest) {
    return false;
  }
  if (!chest.open(run)) {
    gameAudio.playSfx("error"); // locked, and no key for it
    return true;
  }
  gameAudio.playSfx("chest");
  if (chest.isOfferingSkills()) {
    activeSkillChoice.open(chest, run.player.profile);
  }
  return true;
}

// The interact key: talks to the nearest NPC (a shopkeeper's or trainer's shop or lessons open when
// the talk ends, see advanceDialogue), or else opens a chest or stores the item underfoot. A
// key in a dialogue is handled by handleDialogueKey instead. Returns whether it did anything.
function interact() {
  if (run.player.isDead()) {
    return false;
  }
  const npc = findNearestNpc(run.room.npcs, run.player);
  if (npc) {
    faceNpcToward(npc, run.player.getCenter());
    activeDialogue.start(npc);
    gameAudio.playSfx("text");
    return true;
  }
  if (useFountain(run.player, run.room)) {
    gameAudio.playSfx("heal");
    return true;
  }
  if (useShrine(run.player, run.room)) {
    gameAudio.playSfx("chest");
    return true;
  }
  if (openNearbyChest()) {
    return true;
  }
  const drop = findChoiceDrop(run.player, run.room);
  if (drop) {
    if (!storeChoiceDrop(run.player, run.room, drop)) {
      gameAudio.playSfx("error"); // no room in the bag
      return true;
    }
    recordFoundItem(run.stats, drop.item);
    gameAudio.playSfx(pickupSound(drop));
    return true;
  }
  return false;
}

// The names of the skill keys as the player has them, for prompts.
function getSkillKeyNames() {
  return { skill: bindings.getKeyName("skill"), switchSkill: bindings.getKeyName("switchSkill") };
}

// The interact key in a dialogue: shows the whole page, picks the highlighted choice or goes on.
// When it closes, keys still held do not act, and a merchant's shop or trainer's lessons open.
function advanceDialogue() {
  const speaker = activeDialogue.npc;
  const typing = !activeDialogue.isPageRevealed();
  if (activeDialogue.advance()) {
    if (!typing) gameAudio.playSfx("text"); // a new page, not the rest of this one
    return;
  }
  resumeInputBlocked = true;
  gameAudio.playSfx("text_done");
  // What the player chose, or else what this kind of NPC does when a talk ends.
  const action = activeDialogue.takeAction() || (speaker && speaker.talkEndAction);
  if (action) {
    DIALOGUE_ACTION_HANDLERS[action](speaker);
  }
}

// What each action does once the dialogue has closed. A new one goes here, and in DIALOGUE_ACTIONS
// (dialogue.js) if a choice can ask for it.
const DIALOGUE_ACTION_HANDLERS = Object.freeze({
  shop: (speaker) => openShopScreen(speaker),
  skills: (speaker) => activeSkillStation.open(speaker),
  gear: (speaker) => activeGearStation.open(speaker),
  bestiary: () => openBestiary(),
  checkpoint: (speaker) => sellCheckpoint(speaker)
});

// Sells a checkpoint and has the keeper say how it went.
function sellCheckpoint(keeper) {
  const result = buyCheckpoint(getFileStorage(), run, game.profile);
  keeper.reply = {
    bought: "Done. I will keep you as you are when you next walk into a dungeon.",
    owned: "I am already holding one for you.",
    poor: "Not enough Thrills. Come back with " + CHECKPOINT_PRICE + ".",
    failed: "I could not write that down. Keep your Thrills."
  }[result];
  activeDialogue.start(keeper);
}

// A key while a dialogue is open. Interact or Enter moves it on, up and down (W, S or arrows)
// move the choice highlight, and Escape closes it. Every other key is ignored, so nothing else
// (the inventory, switching weapons) happens mid-conversation.
function handleDialogueKey(action, keyCode) {
  if (action === "pause") {
    activeDialogue.cancel();
    resumeInputBlocked = true;
  } else if (action === "interact" || keyCode === ENTER) {
    advanceDialogue();
  } else if (MENU_KEYS.up.includes(keyCode)) {
    activeDialogue.moveChoice(-1);
    gameAudio.playSfx("menu");
  } else if (MENU_KEYS.down.includes(keyCode)) {
    activeDialogue.moveChoice(1);
    gameAudio.playSfx("menu");
  }
}
