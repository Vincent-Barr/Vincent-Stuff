// Draws a run: the world seen through the camera, then the HUD on top. It reads the game-wide state in
// src/app/state.js (game, camera, settings, bindings, activeDialogue, ...). Load after the other views.

// Draws the whole run: the world, then the HUD on top of it.
function drawRunScene(run, advanceDeathFades = game.isPlaying() || game.isDead()) {
  drawRunWorld(run, advanceDeathFades);
  transitionWorld(run);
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
  drawBombs(room);
  drawPrizeBoxShadows(room);
  drawRoomFeatures(room, false); // flat traps only: the shrine and torches stand, so drawActors has them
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
  for (const p of run.enemyProjectiles) {
    if (isEnemyGroundEffect(p)) {
      drawEnemyProjectile(p); // flat on the floor, so under everything that stands
    }
  }
  // The player, NPCs and their shadows are shifted by the camera's gap so they stay aligned with
  // the rest of the world.
  const followGap = () => translate(camera.gapX, camera.gapY);
  if (player.isAirborne()) {
    push();
    followGap();
    drawShadow(player.pos.x + player.length / 2, player.pos.y + player.width - (player.floorZ || 0), player.length, player.z - (player.floorZ || 0));
    pop();
  }
  drawActors(run, followGap);
  if (run.inOverworld()) {
    drawEntranceNames(room);
  }
  push();
  followGap();
  if (!player.isAirborne()) {
    drawChargeBar(player); // over everyone, so a nearby enemy never hides it
  }
  drawHypnoMark(player);
  pop();
  advanceDyingEnemies(advanceDeathFades); // they hold still on any menu
  if (debugTools.overlay) {
    for (const e of room.enemies) {
      drawEnemyDebug(e, room, player);
    }
  }
  push();
  followGap();
  drawSkillEffects(player); // the flash's ring and the drill's dirt, over what is on the ground
  pop();
  if (settings.particles) {
    drawEffects(run.effects.list);
  }
  drawLighting(run);
  for (const chest of room.chests) {
    drawChestPrompt(chest, player, interactKey);
  }
  drawShrinePrompt(room, player, interactKey);
  for (const npc of room.npcs) {
    const verb = isMerchant(npc) ? "Shop" : "Talk";
    drawNpcLabel(npc, player, activeDialogue.isActive(), "[" + interactKey + "] " + verb);
  }
  for (const e of room.enemies) if (e.typeName === "BrassWidow") drawBrassWidowTransition(e);
  drawDamageNumbers(run.feel.getNumbers(settings));
  pop();
}

// Draws everything that stands in or flies over the room, from the back of the screen to the front.
// Whatever stands lower down covers what is behind it. Something entirely above another thing on
// the same spot, such as a jumping player over a short enemy, covers it too.
function drawActors(run, followGap) {
  const { player, room } = run;
  const ts = room.tileSize;
  const actors = [];
  // x, y, w, d: the patch of floor it occupies. z, h: how far off the floor it is and how tall.
  const add = (x, y, w, d, z, h, draw) => actors.push({ x, y, w, d, z, h, draw, depth: y + d });
  const addBody = (body, draw) =>
    add(body.pos.x, body.pos.y, body.length, body.width, body.z || 0, body.height ?? body.width, draw);
  const followed = (draw) => () => {
    push();
    followGap();
    draw();
    pop();
  };

  if (room.area) {
    for (const torch of room.torches) {
      add(room.x + torch.col * ts, room.y + torch.row * ts, ts, ts, 0, ts, () => {
        push();
        noStroke();
        drawTorch(room.x + torch.col * ts, room.y + torch.row * ts, room.area.light, frameCount + torch.col * 13);
        pop();
      });
    }
  }
  for (let row = 0; row < room.height / ts; row++) {
    for (let col = 0; col < room.width / ts; col++) {
      const x = room.x + col * ts;
      const y = room.y + row * ts;
      const height = room.blockHeightAt ? room.blockHeightAt(x, y) : 0;
      if (height > 0) {
        add(x, y, ts, ts, 0, height, () => drawBlockTile(window, room.getTile(col, row), x, y));
      }
    }
  }
  const { shrine } = room;
  if (shrine) {
    add(shrine.x - 7, shrine.y - 3, 14, 9, 0, ts, () => {
      push();
      noStroke();
      drawShrine(shrine, frameCount);
      pop();
    });
  }
  for (const tip of getCaveTips(room)) {
    // The tip is drawn one tile above the floor its stalagmite stands on.
    const x = room.x + tip.col * ts;
    add(x, room.y + (tip.row + 1) * ts, ts, ts, 0, 2 * ts, () => drawCaveStalagmiteTip(room, tip));
  }
  for (const chest of room.chests) {
    add(chest.x, chest.y, chest.size, chest.size, 0, chest.size, () => drawChest(chest));
  }
  for (const box of room.prizeBoxes || []) {
    const lift = box.z + player.height;
    add(box.x, box.y, box.size, box.size, lift, PRIZE_BOX_FRAME.h, () => drawPrizeBox(box, lift));
  }
  for (const drop of room.items) {
    add(drop.x, drop.y, drop.size, drop.size, drop.z, drop.height, () => drawItemDrop(drop));
  }
  for (const npc of room.npcs) {
    addBody(npc, followed(() => drawNpcBody(npc)));
  }
  for (const e of room.enemies) {
    addBody(e, () => drawEnemy(e));
  }
  for (const ghost of dyingEnemies) {
    addBody(ghost.enemy, () => drawDyingEnemy(ghost));
  }
  for (const p of run.projectiles) {
    addBody(p, () => drawProjectile(p));
  }
  for (const p of run.enemyProjectiles) {
    if (!isEnemyGroundEffect(p)) {
      addBody(p, () => drawEnemyProjectile(p));
    }
  }
  addBody(player, followed(() => drawPlayerWithWeapon(player)));

  for (const above of actors) {
    if (above.z <= 0) {
      continue;
    }
    for (const below of actors) {
      const sameSpot = above.x < below.x + below.w && below.x < above.x + above.w &&
        above.y < below.y + below.d && below.y < above.y + above.d;
      if (sameSpot && above.z >= below.z + below.h) {
        above.depth = Math.max(above.depth, below.depth);
      }
    }
  }
  // On a tie the higher one is in front, then whichever was added last (the player).
  actors.sort((a, b) => a.depth - b.depth || a.z - b.z);
  for (const actor of actors) {
    actor.draw();
  }
}

// Each dungeon entrance's name, over the top of it.
function drawEntranceNames(room) {
  push();
  textAlign(CENTER, BOTTOM);
  textSize(8);
  stroke(0);
  strokeWeight(2);
  fill(255);
  entrancesLeftToRight(room).forEach((entrance, i) => {
    const definition = DUNGEON_DEFINITIONS[dungeonsForLevel(room.index)[i]];
    if (definition) {
      const cols = entrance.tiles.map((t) => t.col);
      const top = Math.min(...entrance.tiles.map((t) => t.row));
      text(definition.name, room.x + (Math.min(...cols) + Math.max(...cols) + 1) / 2 * room.tileSize,
        room.y + top * room.tileSize - 2);
    }
  });
  pop();
}

// The bombs on the floor, blinking faster as the fuse runs out.
function drawBombs(room) {
  push();
  noStroke();
  for (const bomb of room.bombs || []) {
    const lit = Math.floor(bomb.timer / (bomb.timer < 30 ? 4 : 10)) % 2 === 0;
    fill(lit ? "#f97316" : "#111827");
    ellipse(bomb.x, bomb.y, 12, 12);
    fill("#fde047");
    rect(bomb.x + 2, bomb.y - 9, 3, 3);
  }
  pop();
}

// The three equip slots along the bottom of the screen: key, item and how many are left.
function drawQuickSlots(inventory) {
  const slots = quickSlots(inventory);
  push();
  textSize(14);
  textAlign(CENTER, CENTER);
  slots.forEach((id, i) => {
    const x = CANVAS_WIDTH / 2 + (i - 1) * 70 - 32;
    const y = CANVAS_HEIGHT - 44;
    const found = id ? inventory.findById(id)[0] : null;
    fill(0, 170);
    stroke(255, 120);
    rect(x, y, 64, 36);
    noStroke();
    fill(255);
    const name = found ? found.item.name.split(" ").pop() : "";
    text((i + 1) + " " + name, x + 32, y + 12);
    const glass = found && found.item instanceof Glass ? found.item : null;
    let amount = found ? "x" + inventory.quantityOf(id) : "-";
    if (glass) {
      amount = glass.count > 0 ? DRINKS[glass.drink].short + " x" + glass.count : "empty";
    }
    text(amount, x + 32, y + 27);
  });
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
  drawQuickSlots(player.inventory);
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
