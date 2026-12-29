// One frame of a run (while playing, and behind the death screen): read the keys, step the model,
// draw, then check whether the run has ended.

// Points the camera at the player. An area smaller than the zoomed view is centered instead.
function updateCamera() {
  const center = run.player.getCenter();
  camera.follow(center.x, center.y, viewBounds(run.room));
}

// What the keys may do this frame. Input is blocked right after a menu closes until the keys held
// then are let go, and while the debug menu is open. The world is halted (the room stops, the
// player stands still) during a dialogue and in the shop, lessons and skill choice screens.
function readRunInput() {
  const heldInputBlocked = resumeInputBlocked && isGameplayInputHeld(keyIsDown, bindings);
  if (resumeInputBlocked && !heldInputBlocked) {
    resumeInputBlocked = false;
  }
  // With the debug menu open the player stands still, but the room keeps running.
  const inputBlocked = heldInputBlocked || debugMenu.open || bestiaryBook !== null;
  const halted = activeDialogue.isActive() || anyModalActive() || transitionHoldsWorld();
  return { inputBlocked, halted };
}

// Moves the run on one frame: the model, the sounds it made, the effects and the freeze frames.
function stepRun({ inputBlocked, halted }) {
  noteEnemies(run.room.enemies, bestiaryMet(), getFileStorage());
  const none = new p5.Vector(0, 0);
  const facing = run.player.facingVector();
  const idle = inputBlocked || halted;
  let dead = [];
  // A melee hit freezes the world for a few frames.
  if (halted || !run.feel.consumeHitstop()) {
    dead = run.update({
      move: idle ? none : getMoveDirection(keyIsDown, bindings),
      fire: idle ? none : getFireDirection(keyIsDown, bindings, facing),
      melee: !idle && isAnyKeyDown(keyIsDown, bindings.keys.melee),
      strafe: !idle && isAnyKeyDown(keyIsDown, bindings.keys.strafe),
      skillHeld: !idle && isAnyKeyDown(keyIsDown, bindings.keys.skill),
      frozen: debugMenu.open,
      halted
    });
    // each sound once a frame, however many things made it
    for (const name of new Set(run.sounds)) {
      gameAudio.playSfx(name);
    }
    // a warning beep once a second while health is a quarter or less
    const { health, maxHealth } = run.player;
    if (!halted && health > 0 && health <= maxHealth / 4 && worldFrame % 60 === 0) {
      gameAudio.playSfx("low_health");
    }
    if (!halted) {
      worldFrame++;
      if (!debugMenu.open) {
        updateNpcs(run.room, run.player);
      }
      run.effects.update();
      activeSkillChoice.update(); // the "Learned ..." notice counts down with the world
    }
  }
  if (!halted) {
    run.feel.update(); // the shake and the numbers carry on through a freeze
  }
  if (debugTools.invincible && !run.player.isDead()) {
    run.player.health = run.player.maxHealth;
  }
  for (const enemy of dead) {
    startEnemyDeath(enemy); // the model has already removed it from the room
  }
}

// Entering the victory portal ends the run.
function checkForVictory() {
  if (game.isPlaying() && run.hasWon() && !run.player.isDead()) {
    activeDialogue.close();
    debugMenu.close();
    if (game.completeRun()) {
      deleteSave(getFileStorage()); // a won game cannot be continued
      deleteCheckpoint(getFileStorage());
      gameAudio.playSfx("victory");
      game.profile.resetAfterWin(); // the next game starts without these skills and levels
      saveBank(0);
      completionFrame = 0;
      resetCompletionParticles();
    }
  }
}

// A death sends the game to the death screen and banks what the player keeps; otherwise the bank
// follows the run.
function checkForDeath() {
  if (run.player.showDeathScreen()) {
    activeDialogue.close();
    closeModals();
    if (game.playerDied()) {
      usedCheckpoint = applyDeath(getFileStorage(), game.profile);
      const save = usedCheckpoint ? loadSave(getFileStorage()) : null;
      saveBank(save === null ? 0 : save.gold);
    }
  } else if (game.isPlaying() && run.bankedGold !== bankedGold) {
    saveBank(run.bankedGold);
  }
}

function drawRunFrame() {
  const input = readRunInput();
  activeDialogue.update(); // the typewriter runs while the world is halted
  stepRun(input);
  updateCamera();
  drawRunScene(run);
  if (debugMenu.open) {
    drawDebugMenu(debugMenu);
  }
  checkForVictory();
  checkForDeath();
  if (game.isDead()) {
    drawDeathScreen(run.stats, usedCheckpoint);
  }
}

function drawCompletionFrame() {
  drawRunScene(run); // the final room holds still behind the screen
  drawCompletionScreen(completionFrame, run.stats, run.player.mageClass,
    run.player.inventory.gold);
  completionFrame++;
}
