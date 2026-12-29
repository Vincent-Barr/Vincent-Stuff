// Skills: abilities the player uses with the E key (Shift picks which one E uses).
// What the player has learned lives in the Profile, so it carries over between runs; the cooldown
// and anything in progress live on the Player (see Player.useSkill and updateSkill).
// No p5 drawing calls, so Jasmine can test it without a canvas.
// Load after player.js and enemy.js.
//
// To add a skill, add a row to SKILL_DEFS:
//   name, description   what the player is told
//   cooldown            frames before it can be used again, counted from when it was used
//   duration            frames it lasts once used, 0 for something that happens at once, or
//                       Infinity for one that lasts until it is ended (see reuse)
//   canUse(player)      optional: false stops it being used right now
//   interruptsSwing     optional: true lets it be used in the middle of a sword swing
//   start(player, room) what happens when it is used
//   update(player, room) optional: runs every frame while it lasts
//   reuse(player, room) optional: what pressing E again while it lasts does. Return true if that
//                       did something.
//   end(player, room)   optional: what happens when it ends. Return false to hold it a little
//                       longer because it cannot end yet.
//   cooldownFromEnd     optional: true counts the cooldown from when it ends, not when it began
//   speedFactor         optional: how much of their walking speed the player has while it lasts

const FLASH_EFFECT_FRAMES = 20; // how long the ring of light is drawn
const ELEMENT_BURST_RADIUS = 80; // pixels from the player's middle that the Element Drill reaches
// Twice the height of a normal jump (about 32 pixels to its 16). Shared by the cape jump and the
// leap out of the drill.
const HIGH_JUMP_VELOCITY = 3.5;
const BALL_CATCH_REACH = 32; // pixels between middles at which the ball can be caught
const SKILL_CHOICE_COUNT = 3; // how many skills a locked chest offers to pick from (see rollSkillChoices)

// The way the player faces during a frame of the drill's spin: two full turns over the frames.
function drillSpinFacing(frame, totalFrames) {
  const quarterTurns = Math.floor((Math.min(frame, totalFrames) / totalFrames) * 8);
  return SPIN_ORDER[quarterTurns % 4];
}

// How long a skill's ring or burst stays on screen is the view's business; the numbers that change
// how the game plays are here.
const SKILL_DEFS = Object.freeze({
  dash: Object.freeze({
    name: "Dash",
    description: "A quick burst the way you are walking (the way you face when standing still). "
      + "Nothing can hit you while it lasts, and it breaks off a sword swing.",
    cooldown: DASH_COOLDOWN,
    duration: 0,
    interruptsSwing: true,
    // Not in the air, unless the player has bought the Air Dash upgrade.
    canUse: (player) => !player.isAirborne() || player.hasSkillUpgrade("airDash"),
    start(player) {
      player.dash(player.moveIntent);
    }
  }),
  flash: Object.freeze({
    name: "Flash",
    description: "A burst of light that stuns every enemy close to you.",
    cooldown: 480,
    duration: 0,
    radius: 140, // pixels from the player's middle
    stunFrames: 150,
    // Not in the air, unless the player has bought the Air Flash upgrade.
    canUse: (player) => !player.isAirborne() || player.hasSkillUpgrade("airFlash"),
    start(player, room) {
      const center = player.getCenter();
      let stunned = 0;
      for (const enemy of room.enemies) {
        if (enemy.isDead() || enemy.isSpawning()) {
          continue;
        }
        if (enemy.getCenter().dist(center) <= this.radius) {
          enemy.stun(this.stunFrames);
          if (player.hasSkillUpgrade("elementFlash")) {
            player.applyElementTo(enemy, this.stunFrames); // the Element Flash upgrade
          }
          stunned++;
        }
      }
      player.skillEffectKind = "flash";
      player.skillEffectTimer = FLASH_EFFECT_FRAMES;
      player.skillEffectRadius = this.radius;
      return stunned;
    }
  }),
  drill: Object.freeze({
    name: "Drill",
    description: "Spin down into the ground and tunnel through the walls inside a room, slower than "
      + "you walk. Nothing can hit you, but you cannot attack either. Press the key again to dig "
      + "back up, or jump to burst out high into the air.",
    cooldown: 480, // counted from when the player comes back up
    cooldownFromEnd: true,
    duration: Infinity, // until the player digs up, or leaves the room
    speedFactor: 0.55, // of the walking speed, while underground
    buryFrames: 36, // the spin down into the ground, with no walking
    surfaceFrames: 24, // the spin back up
    reuseLabel: "Unearth", // what the HUD calls pressing it again
    // Not in the air, unless the player has bought the Air Drill upgrade.
    canUse: (player) => !player.isAirborne() || player.hasSkillUpgrade("airDrill"),
    start(player) {
      if (player.isAirborne()) {
        player.z = 0; // the Air Drill upgrade: land and burrow at once
        player.vz = 0;
      }
      player.drillPhase = "burying";
      player.drillFrames = 0;
    },
    // Pressing it again, once fully buried: come up. Coming up inside a wall is not allowed, so the
    // player is moved to the nearest open floor first. With none in reach they stay down.
    reuse(player, room) {
      if (player.drillPhase !== "under") {
        return false;
      }
      if (room.collidesWithWall(player.getBounds())) {
        const spot = findOpenSpot(room, player);
        if (spot === null) {
          return false;
        }
        player.pos.set(spot.x, spot.y);
      }
      player.drillPhase = "surfacing";
      player.drillFrames = 0;
      return true;
    },
    // The spins: down into the ground, and back up out of it.
    update(player, room) {
      if (player.drillPhase === "under") {
        return;
      }
      player.drillFrames++;
      const total = player.drillPhase === "burying" ? this.buryFrames : this.surfaceFrames;
      player.facing = drillSpinFacing(player.drillFrames, total);
      if (player.drillFrames < total) {
        return;
      }
      if (player.drillPhase === "burying") {
        player.drillPhase = "under";
        player.drillFrames = 0;
      } else {
        if (player.hasSkillUpgrade("elementDrill")) {
          player.applyElementAround(room, ELEMENT_BURST_RADIUS); // the Element Drill upgrade
        }
        player.endSkill(room);
      }
    },
    // Whatever ends the drill (digging up, leaving the room, dying) leaves the player on open floor.
    end(player, room) {
      if (room.collidesWithWall(player.getBounds())) {
        const spot = findOpenSpot(room, player);
        if (spot === null) {
          return false;
        }
        player.pos.set(spot.x, spot.y);
      }
      player.drillPhase = null;
      player.drillFrames = 0;
      return true;
    }
  }),
  capeJump: Object.freeze({
    name: "Cape Jump",
    description: "Leap twice as high as usual, then open your cape and float down like a feather.",
    cooldown: 60, // counted from landing
    cooldownFromEnd: true,
    duration: Infinity, // until the player lands
    fallSpeed: 0.35, // pixels per frame once the cape is open
    // From the ground, or on the way out of the drill.
    canUse: (player) => !player.isAirborne() || player.drillLeap,
    start(player) {
      player.leaveWater();
      player.vz = HIGH_JUMP_VELOCITY * player.jumpBoost();
      player.airFrames = 1;
      player.drillLeap = false;
    },
    update(player, room) {
      if (!player.isAirborne()) {
        player.endSkill(room);
      }
    }
  }),
  spinJump: Object.freeze({
    name: "Spin Jump",
    description: "Twirl just above the ground for a moment, carrying yourself over wide gaps.",
    cooldown: 90, // counted from when the twirl ends
    cooldownFromEnd: true,
    duration: 55, // frames of twirling
    hoverHeight: 8, // pixels above where it began
    riseSpeed: 2,
    speedFactor: 1.3,
    canUse: (player) => !player.isAirborne(),
    start(player) {
      player.leaveWater();
      player.hoverZ = (player.floorZ || 0) + this.hoverHeight;
      player.z += this.riseSpeed; // off the ground at once, so a pit cannot take them
      player.vz = 0;
      player.airFrames = 1;
    },
    update(player) {
      player.facing = SPIN_ORDER[Math.floor(player.airFrames / 3) % 4];
    }
  }),
  basketball: Object.freeze({
    name: "Basketball",
    description: "Hold the key to hold a basketball and let go to throw it. It bounces around the "
      + "room and hurts enemies; press and hold the key beside it to catch it again. It is lost "
      + "down a pit or when you leave the room.",
    cooldown: 1200, // counted from when the ball is lost
    duration: 0, // the ball looks after itself (see updateBall), so other skills can be used
    cooldownFromEnd: true,
    start(player, room) {
      player.ballRoom = room;
      player.holdNewBall();
    }
  })
});

// The ids of every skill, in the order they are listed.
const SKILL_IDS = Object.freeze(Object.keys(SKILL_DEFS));

// The nearest spot to this entity where its box is clear of walls and pits, found by looking in a
// ring around it that grows a little at a time, up to ten tiles out. Returns a p5.Vector, or null
// when there is none. Leaves the entity where it was.
function findOpenSpot(room, entity) {
  const start = entity.pos.copy();
  const reach = room.tileSize * 10;
  for (let radius = 2; radius <= reach; radius += 2) {
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      entity.pos.set(start.x + Math.cos(angle) * radius, start.y + Math.sin(angle) * radius);
      const bounds = entity.getBounds();
      if (!room.collidesWithWall(bounds) && room.pitTilesUnder(bounds).length === 0) {
        const spot = entity.pos.copy();
        entity.pos.set(start.x, start.y);
        return spot;
      }
    }
  }
  entity.pos.set(start.x, start.y);
  return null;
}

// The skills a treasure chest offers the player to pick one from: up to `count` of the ones the
// profile does not know yet, in the order they are listed in SKILL_DEFS. When there are more than
// that to choose from, which ones are offered is random (from rng). Returns a list of ids, empty
// when the player already knows every skill.
function rollSkillChoices(profile, rng = Math.random, count = SKILL_CHOICE_COUNT) {
  const unknown = SKILL_IDS.filter((id) => !profile.hasSkill(id));
  if (unknown.length <= count) {
    return unknown;
  }
  return shuffled(unknown, rng).slice(0, count)
    .sort((a, b) => SKILL_IDS.indexOf(a) - SKILL_IDS.indexOf(b));
}

// Teaches the profile a skill: unlocks it, and puts it on the E key if nothing is there yet.
// Returns false for something that is not a skill, or one the player already knows. (Treasure
// chests use this.)
function learnSkill(profile, skillId) {
  if (!Object.prototype.hasOwnProperty.call(SKILL_DEFS, skillId) || !profile.unlockSkill(skillId)) {
    return false;
  }
  if (profile.equippedSkill === null) {
    profile.equipSkill(skillId);
  }
  return true;
}
