// Draws a run: the world seen through the camera, then the HUD on top. It reads the game-wide state in
// src/app/state.js (game, camera, settings, bindings, activeDialogue, ...). Load after the other views.

// Draws the whole run: the world, then the HUD on top of it.
function drawRunScene(run, advanceDeathFades = game.isPlaying() || game.isDead()) {
  drawRunWorld(run, advanceDeathFades);
  drawRunHud(run);
}

// Draws the room and everything standing in it: items, shots, the player, enemies and NPCs.
// Everything here sits at world positions, so it is drawn shifted by the camera.
function drawRunWorld(run, advanceDeathFades) {
  const { player, room } = run;
  push();
  const shake = run.feel.getOffset(settings);
  scale(WORLD_ZOOM);
  translate(shake.x - camera.x, shake.y - camera.y);
  drawRoom(room, getRoomGraphic(room));
  drawRoomFeatures(room); // traps, the shrine and torches
  if (room.area) drawEmbers(room); // animated floor decals, beneath all actors
  if (run.isVictoryPortalActive()) {
    const { x, y, w, h } = room.getVictoryPortalBounds();
    push();
    rectMode(CORNER);
    fill("#9333ea");
    stroke("#c084fc");
    strokeWeight(2);
    // p5 centers the stroke, so inset it to keep the outer edge on the collision bounds.
    rect(x + 1, y + 1, w - 2, h - 2);
    pop();
  }
  const interactKey = bindings.getKeyName("interact");
  for (const chest of room.chests) {
    drawChest(chest, player, interactKey);
  }
  for (const drop of room.items) {
    drawItemDrop(drop);
  }
  for (const p of run.projectiles) {
    drawProjectile(p);
  }
  for (const p of run.enemyProjectiles) {
    if (isEnemyGroundEffect(p)) {
      drawEnemyProjectile(p); // flat on the floor, so under the enemies
    }
  }
  // The player, NPCs and their shadows are shifted by the camera's gap so they stay aligned with
  // the rest of the world.
  const followGap = () => translate(camera.gapX, camera.gapY);
  push();
  followGap();
  for (const npc of room.npcs) {
    if (isNpcBehindPlayer(npc, player)) {
      drawNpcBody(npc);
    }
  }
  if (player.isAirborne()) {
    drawShadow(player.pos.x + player.length / 2, player.pos.y + player.width, player.length, player.z);
  } else {
    drawPlayerWithWeapon(player);
    drawChargeBar(player);
  }
  drawHypnoMark(player);
  for (const npc of room.npcs) {
    if (!isNpcBehindPlayer(npc, player)) {
      drawNpcBody(npc);
    }
  }
  pop();
  for (const e of room.enemies) {
    drawEnemy(e);
    if (debugTools.overlay) {
      drawEnemyDebug(e, room, player);
    }
  }
  drawDyingEnemies(advanceDeathFades); // they hold still on any menu
  for (const p of run.enemyProjectiles) {
    if (!isEnemyGroundEffect(p)) {
      drawEnemyProjectile(p); // in front of the enemies, so a shot is never hidden behind its shooter
    }
  }
  drawCaveStalagmiteTips(room); // over the player and enemies, so they can walk behind a stalagmite
  push();
  followGap();
  drawSkillEffects(player); // the flash's ring and the drill's dirt, over what is on the ground
  if (player.isAirborne()) {
    drawPlayerWithWeapon(player); // in the air they are over everything, enemies they jump over too
  }
  pop();
  if (settings.particles) {
    drawEffects(run.effects.list);
  }
  drawLighting(run);
  drawShrinePrompt(room, player, interactKey);
  for (const npc of room.npcs) {
    const verb = isMerchant(npc) ? "Shop" : "Talk";
    drawNpcLabel(npc, player, activeDialogue.isActive(), "[" + interactKey + "] " + verb);
  }
  for (const e of room.enemies) if (e.typeName === "BrassWidow") drawBrassWidowTransition(e);
  drawDamageNumbers(run.feel.getNumbers(settings));
  pop();
}

// Draws the HUD, which stays fixed on the screen however the camera moves.
function drawRunHud(run) {
  const { player, room } = run;
  drawHealthBar(player);
  drawShrineBuff(player);
  drawGoldHud(player.inventory);
  drawXpHud(player);
  drawSkillHud(player, getSkillKeyNames());
  drawWeaponHud(player);
  drawFirstBossBar(room);
  drawClassLabel(player.mageClass);
  if (run.dungeon) {
    drawMinimap(run.dungeon, room); // there is no dungeon map out in the overworld
  }
  if (game.isPlaying() || game.isInventory()) {
    drawInventoryHudButton(game.isInventory());
  }
  const choice = findChoiceDrop(player, room);
  if (choice && game.isPlaying() && !player.isDead() && !activeDialogue.isActive()) {
    const slot = equipSlotName(choice.item);
    drawCompareCard(choice.item, choice.item instanceof Weapon ? player.getActiveWeapon() : player.inventory.getEquipped(slot),
      bindings.getKeyName("interact"), player);
  }
  // zoomed like the world, so the text is big enough to read
  push();
  scale(WORLD_ZOOM);
  drawDialogueBox(activeDialogue, 0, 0, CANVAS_WIDTH / WORLD_ZOOM, CANVAS_HEIGHT / WORLD_ZOOM,
    bindings.getKeyName("interact"));
  pop();
  drawShopMenu(activeShop, player.inventory, player); // over everything else, like the inventory screen
  drawSkillStationMenu(activeSkillStation, player);
  drawGearStationMenu(activeGearStation, player);
  drawSkillChoiceMenu(activeSkillChoice);
}

// Only one boss bar shows, even if several bosses are alive.
function drawFirstBossBar(room) {
  const boss = room.enemies.find((e) => e.type.boss && !e.isDead());
  if (boss) {
    drawBossBar(boss);
  }
}
