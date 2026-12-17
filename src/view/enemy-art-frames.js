// Which frame of an enemy's art to show, and every frame an entry can show (so the loader can fetch each sheet).
// This file draws nothing, so Jasmine can load it. Load after enemy-art.js.

// Which of count frames to show for an angle in radians (0 is right, y grows down). Frame 0
// looks straight down the screen, and the frames then turn through left, up and right.
function aimFrameIndex(angle, count) {
  const step = (2 * Math.PI) / count;
  const index = Math.round((angle - Math.PI / 2) / step);
  return ((index % count) + count) % count;
}

// Every frame a sprite can show, so the loader can fetch each sheet.
function allSpriteFrames(sprite) {
  let list = sprite.frames.slice();
  for (const stateName of Object.keys(sprite.states || {})) {
    list = list.concat(sprite.states[stateName]);
  }
  for (const dirName of Object.keys(sprite.directions || {})) {
    list = list.concat(sprite.directions[dirName].hop, sprite.directions[dirName].attack);
  }
  for (const dirName of Object.keys(sprite.walk || {})) {
    const set = sprite.walk[dirName];
    list = list.concat(set.still, set.cycle, set.run || [], set.act || [], set.swing || []);
  }
  return list.concat(sprite.aimFrames || [], sprite.walkCycle || [], sprite.spinFrames || [],
    sprite.frozen ? [sprite.frozen] : [], sprite.hypnosisFrames || [], sprite.downed || [],
    sprite.poundFrames ? Object.values(sprite.poundFrames) : []);
}

// For a walk set whose act is a list of frames, a dig: the first frames play across the windup, and
// the last one shows while the shot goes off and the enemy recovers.
function digFrame(enemy, frames) {
  if (enemy.state !== "windup") {
    return frames[frames.length - 1];
  }
  const windup = (enemy.getAttack() || {}).windup || 1;
  const progress = 1 - Math.max(0, enemy.stateTimer) / windup;
  return frames[Math.min(frames.length - 2, Math.floor(progress * (frames.length - 1)))];
}

// True in the states where an enemy is making an attack, so the art shows the attack pose.
function isAttackingState(state) {
  return state === "windup" || state === "attack" || state === "recover";
}

// The frame to draw for this enemy right now. tick is any counter that grows each frame.
function enemySpriteFrame(enemy, sprite, tick) {
  const attack = enemy.getAttack() || {};
  const usesPoundPose = attack.kind === "pound"
    || (attack.slam && enemy.memory.activeAttack === "slam");
  if (sprite.poundFrames && usesPoundPose) {
    const pose = { windup: "hunch", attack: "air", recover: "slam" }[enemy.state];
    if (pose) {
      return sprite.poundFrames[pose];
    }
  }
  if (sprite.hypnosisFrames && enemy.state === "windup") {
    const windup = (enemy.getAttack() || {}).windup || 1;
    const progress = 1 - Math.max(0, enemy.stateTimer) / windup;
    return sprite.hypnosisFrames[Math.min(3, Math.floor(progress * 4))];
  }
  if (sprite.hypnosisFrames && enemy.state === "recover") {
    return enemy.stateTimer > HYPNO_REVERSE_FRAMES
      ? sprite.hypnosisFrames[2 + (Math.floor(enemy.age / 8) % 2)]
      : sprite.hypnosisFrames[enemy.stateTimer > HYPNO_REVERSE_FRAMES / 2 ? 1 : 0];
  }
  if (sprite.frozen && enemy.isFrozen()) {
    return sprite.frozen;
  }
  if (sprite.aimFrames) {
    return sprite.aimFrames[aimFrameIndex(enemy.facingAngle, sprite.aimFrames.length)];
  }
  if (sprite.spinFrames) {
    const turn = enemy.spinAngle / (Math.PI * 2);
    return sprite.spinFrames[Math.round(turn * sprite.spinFrames.length) % sprite.spinFrames.length];
  }
  let frames = sprite.frames;
  if (enemy.type.move === "hop" && enemy.state === "hop" && frames.length > 1) {
    return frames[1];
  }
  if (
    enemy.type.move === "hop" &&
    enemy.state === "idle" &&
    enemy.type.hopRest > 0 &&
    enemy.stateTimer === enemy.type.hopRest
  ) {
    return frames[0];
  }
  if (sprite.walk) {
    const set = sprite.walk[enemy.facingDir];
    if (set.swing && enemy.state === "swing") {
      return set.swing;
    }
    if (set.act && isAttackingState(enemy.state)) {
      return Array.isArray(set.act) ? digFrame(enemy, set.act) : set.act;
    }
    if (enemy.walkFrames === 0) {
      return set.still;
    }
    if (set.run && enemy.state === "run") {
      const runTime = sprite.runFrameTime || sprite.frameTime;
      return set.run[Math.floor(enemy.walkFrames / runTime) % set.run.length];
    }
    return set.cycle[Math.floor(enemy.walkFrames / sprite.frameTime) % set.cycle.length];
  }
  if (sprite.directions) {
    const set = sprite.directions[enemy.facingDir];
    frames = [set.hop[0]]; // still while resting, winding up or recovering
    if (enemy.state === "hop" || (enemy.state === "bounce" && enemy.z > 0)) {
      frames = [set.hop[1]];
    } else if (enemy.state === "attack") {
      frames = set.attack;
    }
  } else if (sprite.states && sprite.states[enemy.state]) {
    frames = sprite.states[enemy.state];
  } else if (sprite.walkCycle) {
    if (enemy.walkFrames === 0) {
      return sprite.frames[0];
    }
    return sprite.walkCycle[Math.floor(enemy.walkFrames / sprite.frameTime) % sprite.walkCycle.length];
  }
  return frames[Math.floor(tick / sprite.frameTime) % frames.length];
}

// Every frame of an art entry: its sprite and its projectile pictures, so the loader can fetch
// each sheet.
function allArtFrames(art) {
  let list = art.sprite ? allSpriteFrames(art.sprite) : [];
  if (art.projectile) {
    list = list.concat(art.projectile.frames, art.projectile.diagonalFrames || []);
  }
  if (art.zap) {
    list = list.concat(art.zap.frames);
  }
  if (art.body) {
    list = list.concat(art.body.segment, art.body.tail);
  }
  if (art.strike) {
    list = list.concat(art.strike.body, art.strike.impact);
  }
  return list;
}
