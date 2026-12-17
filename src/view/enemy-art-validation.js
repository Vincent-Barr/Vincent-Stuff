// Checks an enemy art table, so a mistake in an entry is reported by name. Load after enemy-art-frames.js.

// Adds a problem through bad() for each thing wrong with a list of sprite frames.
function checkSpriteFrames(frames, label, bad) {
  if (!Array.isArray(frames) || frames.length === 0) {
    bad(label + " must be a non-empty list");
    return;
  }
  for (const frame of frames) {
    if (!frame.sheet || !isNumberAtLeast(frame.x, 0) || !isNumberAtLeast(frame.y, 0)) {
      bad("each sprite frame needs sheet, x and y");
    }
    for (const key of ["w", "h"]) {
      if (frame[key] !== undefined && !isNumberAtLeast(frame[key], 1)) {
        bad("sprite frame " + key + " must be at least 1");
      }
    }
    for (const key of ["ax", "ay"]) {
      if (frame[key] !== undefined && !isNumberAtLeast(frame[key], 0)) {
        bad("sprite frame " + key + " must be at least 0");
      }
    }
  }
}

// Returns a list of problems with the enemy art. An empty list means it is valid. types is
// the table the art belongs to, since a type with no sprite needs a color to be drawn as.
function validateEnemyArt(art = ENEMY_ART, types = ENEMY_TYPES) {
  const problems = [];
  for (const name of Object.keys(art)) {
    if (!types[name]) {
      problems.push(name + ": art for an enemy type that does not exist");
    }
  }
  for (const name of Object.keys(types)) {
    const bad = (message) => problems.push(name + ": " + message);
    const entry = art[name] || {};
    const sprite = entry.sprite;
    if (sprite === undefined || sprite === null) {
      if (!isColor(types[name].color)) {
        bad("needs a sprite or a color");
      }
    } else {
      if (!isNumberAtLeast(sprite.frameTime, 1)) {
        bad("sprite.frameTime must be a number of at least 1");
      }
      if (sprite.scale !== undefined && !isNumberAtLeast(sprite.scale, 0.01)) {
        bad("sprite.scale must be a number above 0");
      }
      checkSpriteFrames(sprite.frames, "sprite.frames", bad);
      if (sprite.frozen !== undefined) {
        checkSpriteFrames([sprite.frozen], "sprite.frozen", bad);
      }
      if (sprite.downed !== undefined) {
        checkSpriteFrames(sprite.downed, "sprite.downed", bad);
        if (!types[name].revives) {
          bad("sprite.downed is only for a type with revives");
        }
      }
      if (sprite.aimFrames !== undefined) {
        checkSpriteFrames(sprite.aimFrames, "sprite.aimFrames", bad);
      }
      if (sprite.hypnosisFrames !== undefined) {
        checkSpriteFrames(sprite.hypnosisFrames, "sprite.hypnosisFrames", bad);
        if (sprite.hypnosisFrames.length !== 4) {
          bad("sprite.hypnosisFrames needs four frames");
        }
      }
      if (sprite.poundFrames !== undefined) {
        checkSpriteFrames(Object.values(sprite.poundFrames), "sprite.poundFrames", bad);
      }
      if (sprite.directions !== undefined) {
        for (const dirName of ["down", "up", "left", "right"]) {
          const set = sprite.directions[dirName] || {};
          checkSpriteFrames(set.hop, "sprite.directions." + dirName + ".hop", bad);
          checkSpriteFrames(set.attack, "sprite.directions." + dirName + ".attack", bad);
        }
      }
      if (sprite.walk !== undefined) {
        for (const dirName of ["down", "up", "left", "right"]) {
          const set = sprite.walk[dirName] || {};
          checkSpriteFrames(set.still ? [set.still] : undefined, "sprite.walk." + dirName + ".still", bad);
          checkSpriteFrames(set.cycle, "sprite.walk." + dirName + ".cycle", bad);
          if (set.run !== undefined) {
            checkSpriteFrames(set.run, "sprite.walk." + dirName + ".run", bad);
          }
          if (set.act !== undefined) {
            checkSpriteFrames(Array.isArray(set.act) ? set.act : [set.act], "sprite.walk." + dirName + ".act", bad);
          }
        }
        if (sprite.runFrameTime !== undefined && !isNumberAtLeast(sprite.runFrameTime, 1)) {
          bad("sprite.runFrameTime must be a number of at least 1");
        }
      }
      if (sprite.walkCycle !== undefined) {
        checkSpriteFrames(sprite.walkCycle, "sprite.walkCycle", bad);
      }
      if (sprite.states !== undefined) {
        for (const stateName of Object.keys(sprite.states)) {
          checkSpriteFrames(sprite.states[stateName], "sprite.states." + stateName, bad);
        }
      }
    }
    if (entry.body !== undefined) {
      if (!types[name].segments) {
        bad("body art is only for a type with segments");
      }
      if (!isNumberAtLeast(entry.body.frameTime, 1)) {
        bad("body.frameTime must be a number of at least 1");
      }
      checkSpriteFrames(entry.body.segment, "body.segment", bad);
      checkSpriteFrames(entry.body.tail, "body.tail", bad);
    }
    if (entry.zap !== undefined) {
      if (!isNumberAtLeast(entry.zap.frameTime, 1)) {
        bad("zap.frameTime must be a number of at least 1");
      }
      checkSpriteFrames(entry.zap.frames, "zap.frames", bad);
    }
    if (entry.strike !== undefined) {
      if (!isNumberAtLeast(entry.strike.frameTime, 1)) {
        bad("strike.frameTime must be a number of at least 1");
      }
      checkSpriteFrames(entry.strike.body, "strike.body", bad);
      checkSpriteFrames(entry.strike.impact, "strike.impact", bad);
    }
    const projectile = entry.projectile;
    if (projectile !== undefined) {
      if (!isNumberAtLeast(projectile.frameTime, 1)) {
        bad("projectile.frameTime must be a number of at least 1");
      }
      checkSpriteFrames(projectile.frames, "projectile.frames", bad);
      if (projectile.symbolNames !== undefined
          && !(Array.isArray(projectile.symbolNames)
            && projectile.symbolNames.length === projectile.frames.length)) {
        bad("projectile.symbolNames needs one name for each frame");
      }
      if (projectile.rotate) {
        checkSpriteFrames(projectile.diagonalFrames, "projectile.diagonalFrames", bad);
      }
    }
  }
  return problems;
}
