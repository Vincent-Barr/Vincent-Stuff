// Drawing code for NPCs. Reads the model, never changes it. NPCs are drawn with the character
// creator sheets, dressed as NPC_LOOKS (npc-life.js) says.

const NPC_COLOR = [240, 220, 60]; // a yellow square for a name with no look yet

// The y of an NPC's top edge as drawn, so the name and prompt sit above a tall picture.
function npcDrawTop(npc) {
  const look = NPC_LOOKS[npc.name];
  const height = look ? PLAYER_ART[look.model].spriteH : npc.width;
  return npc.pos.y + npc.width - height;
}

// The NPC, standing on its tile.
function drawNpcBody(npc) {
  const look = NPC_LOOKS[npc.name];
  push();
  if (look) {
    const model = PLAYER_ART[look.model];
    const cycle = model.walkCycles[npc.facing];
    // Counted from the start of the stroll, so it always begins on a step.
    const step = Math.floor((NPC_WALK_FRAMES - npc.walkFrames) / 10);
    const col = npc.walkFrames > 0 ? cycle[step % cycle.length] : 0;
    drawPlayerSprite(look.model, look.appearance, col, FACING_ROW[npc.facing],
      Math.round(npc.pos.x), Math.round(npcDrawTop(npc)), model.spriteW, model.spriteH);
  } else {
    noStroke();
    fill(NPC_COLOR[0], NPC_COLOR[1], NPC_COLOR[2]);
    rect(npc.pos.x, npc.pos.y, npc.length, npc.width);
  }
  pop();
}

// The name above the NPC, and the prompt when the player is near and no dialogue is open.
// Drawn after everything else in the world, so nothing covers it.
function drawNpcLabel(npc, player = null, isDialogueActive = false, prompt = "") {
  const centerX = npc.pos.x + npc.length / 2;
  const top = npcDrawTop(npc);
  push();
  noStroke();
  fill(...PALETTE.white);
  textSize(8);
  textAlign(CENTER, BOTTOM);
  text(npc.name, centerX, top - 2);
  if (player && !isDialogueActive && npc.isPlayerNear(player)) {
    fill(...PALETTE.prompt);
    text(prompt, centerX, top - 12);
  }
  pop();
}

// True when the NPC stands further up the screen than the player, so it is drawn behind them.
function isNpcBehindPlayer(npc, player) {
  return npc.pos.y + npc.width <= player.pos.y + player.width;
}
