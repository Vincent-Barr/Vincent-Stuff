// Moving about: walking, facing, the jump, falling into pits and the player's bounds and center.
// Part of the Player class: player.js holds the constructor and update(), and loads first. These methods
// are added to Player by addPlayerMethods(), so they are used exactly as if they were written in the class.

const SWIM_SPEED_FACTOR = 0.6;
const ICE_GRIP = 0.06; // how much of the way to the wanted speed the player gets each frame on ice
const ICE_DASH_KEEP = 0.7; // how much of the dash's speed carries on as a slide

class PlayerMovementMethods {
  // The unit vector of the way the player faces.
  facingVector() {
    const vectors = { down: [0, 1], up: [0, -1], right: [1, 0], left: [-1, 0] };
    const v = vectors[this.facing];
    return new p5.Vector(v[0], v[1]);
  }

  // Sets facing from a direction vector. On an exact diagonal, faces up/down.
  faceToward(dir) {
    if (Math.abs(dir.x) > Math.abs(dir.y)) {
      this.facing = dir.x > 0 ? "right" : "left";
    } else {
      this.facing = dir.y > 0 ? "down" : "up";
    }
  }

  // The weapon is raised while a fire key is held and for the cooldown after a shot.
  isArmUp() {
    return !this.isAirborne() && !this.isDrilling() && (this.holding || this.fireCooldown > 0);
  }

  isFalling() {
    return this.fallFrames > 0;
  }

  // True from the moment a jump starts until the player lands.
  isAirborne() {
    return this.z > (this.floorZ || 0) || this.vz > 0;
  }

  get climbsBlocks() {
    return true;
  }

  // How tall the player is, from their feet up: 32 pixels for the tall model, 16 for the short one.
  get height() {
    return PLAYER_MODEL_HEIGHTS[this.modelName];
  }

  // How far through the jump the player is, from 0 at takeoff to just under 1 at landing. The
  // jumping animation spreads its frames over this.
  getJumpProgress() {
    return Math.min(this.airFrames / JUMP_FRAMES, 0.999);
  }

  // A jump needs the player standing on the ground, free to move: not dead, falling, shoved or
  // in the middle of a sword swing.
  canJump() {
    return !this.isStunned() && !this.isHurt() && !this.isDead() && !this.isFalling() && !this.isKnockedBack()
      && !this.isSlashing() && !this.isAirborne() && !this.isDrilling();
  }

  // Starts a jump. Returns false when the player cannot jump right now.
  jump() {
    if (!this.canJump()) {
      return false;
    }
    this.vz = JUMP_VELOCITY * this.jumpBoost();
    this.leaveWater();
    return true;
  }

  // The Spring Legs upgrade makes every jump stronger.
  jumpBoost() {
    return this.hasGearUpgrade("springLegs") ? SPRING_LEGS_JUMP : 1;
  }

  // Climbs out of the water at the start of a jump of any kind.
  leaveWater() {
    if (this.swimming) {
      this.swimming = false;
      this.swimFrames = 0;
      this.splash = this.getCenter(); // the run turns this into a splash effect
    }
  }

  // Starts falling into a pit. It costs health. While falling the player cannot steer, shoot or be
  // hit. When it is over, hasFinishedFalling() is true and the game calls respawnAt.
  startFall() {
    if (this.isDead() || this.isFalling()) {
      return;
    }
    // A pit is not a hit: neither armor nor the safe time after a hit saves the player from it.
    this.health = Math.max(0, this.health - PIT_FALL_DAMAGE);
    this.cancelCharge();
    this.swordCharge = 0;
    this.swingBuffer = 0;
    this.dashFrames = 0;
    this.burnBallAttack = false;
    this.fallFrames = 1;
    this.z = 0;
    this.vz = 0;
    this.airFrames = 0;
    this.knockbackTimer = 0;
    this.hurtFrames = 0;
    this.slashFrames = 0;
    this.vel.set(0, 0);
    this.walkFrames = 0;
  }

  hasFinishedFalling() {
    return this.fallFrames >= PLAYER_FALL_FRAMES;
  }

  // Puts the player's center at (x, y) and ends the fall.
  respawnAt(x, y) {
    this.pos.set(x - this.length / 2, y - this.width / 2);
    this.fallFrames = 0;
    this.swimming = false;
    this.z = 0;
    this.vz = 0;
    this.airFrames = 0;
    this.knockbackTimer = 0;
    this.hurtFrames = 0;
    this.vel.set(0, 0);
  }

  // Whoever ends up with their middle over a pit falls in, however they got there. Not while
  // jumping: the player falls if they come down on one.
  fallIntoPit(room) {
    this.updateSwimming(room);
    const middle = this.getCenter();
    // water is never a fall, even while the player is only partly over it
    if (this.swimming || (room && typeof room.isWaterAt === "function" && room.isWaterAt(middle.x, middle.y))) {
      return;
    }
    if (!room || typeof room.isPitAt !== "function" || this.isDead() || this.isFalling()
        || this.isAirborne() || this.isDrilling()) {
      return;
    }
    const center = this.getCenter();
    if (room.isPitAt(center.x, center.y)) {
      this.startFall();
    }
  }

  // In the water the player floats instead of falling, but only once their feet are wholly over it:
  // standing on the edge of the floor, or on a block beside the water, is not swimming. Nor is
  // jumping or being underground.
  updateSwimming(room) {
    const center = this.getCenter();
    const wasSwimming = this.swimming;
    this.swimming = Boolean(room && typeof room.isWaterAt === "function") && !this.isFalling()
      && !this.isAirborne() && !this.isDrilling() && !this.floorZ && this.feetAreInWater(room);
    this.swimFrames = this.swimming ? this.swimFrames + 1 : 0;
    if (this.swimming && !wasSwimming) {
      this.splash = center; // dropped or walked in
    }
  }

  feetAreInWater(room) {
    const feet = this.getFootBounds();
    return [feet.x, feet.x + feet.w - 1].every((x) =>
      [feet.y, feet.y + feet.h - 1].every((y) => room.isWaterAt(x, y)));
  }

  // strafe keeps the player facing the same way while walking.
  move(dir, room, strafe = false) {
    this.forgetRemovedWeapons();
    this.vel.set(0, 0);
    if (this.isDashing()) {
      this.walkFrames = 0;
      return;
    }
    // a jump off the ice keeps its speed until landing
    const sliding = this.isOnIce(room) || (this.isAirborne() && Boolean(this.iceVel));
    if (this.isStunned() || this.isHurt() || this.isDead() || this.isFalling() || this.isKnockedBack()
        || this.isDrilling() || !sliding) {
      this.iceVel = null;
    }
    if (this.isStunned() || this.isHurt() || this.isDead() || this.isFalling() || this.isKnockedBack()
        || (dir.magSq() === 0 && !sliding)) {
      this.walkFrames = 0; // a shove takes the steering away until it fades
      return;
    }
    if (this.isDrilling() && !this.isUnderground()) {
      this.walkFrames = 0; // spinning down into the ground, or back up: no walking yet
      return;
    }
    if (dir.magSq() > 0 && !strafe && !this.isArmUp() && !this.isSlashing()) {
      this.faceToward(dir); // keep the shot or swing direction while the arm is up
    }
    this.walkFrames = dir.magSq() > 0 ? this.walkFrames + 1 : 0; // sliding is not walking
    let step = dir.copy().setMag(this.speed * this.getSkillSpeedFactor() * (this.swimming ? SWIM_SPEED_FACTOR : 1));
    if (sliding) {
      const slide = this.iceVel ?? this.vel.copy().set(0, 0);
      step = slide.add((step.x - slide.x) * ICE_GRIP, (step.y - slide.y) * ICE_GRIP);
    }
    const startX = this.pos.x;
    const startY = this.pos.y;
    moveWithCollision(this, step.x, step.y, room);
    this.vel.set(this.pos.x - startX, this.pos.y - startY);
    this.iceVel = sliding ? this.vel.copy() : null; // a wall stops the slide
  }

  // Standing on frozen water, not in the air over it or on something above it.
  isOnIce(room) {
    if (!room || typeof room.tileAtPixel !== "function" || this.isAirborne() || this.floorZ) {
      return false;
    }
    const feet = this.getFootBounds();
    return room.tileAtPixel(feet.x + feet.w / 2, feet.y + feet.h / 2) === TILE.ICE_BRIDGE;
  }

  getBounds() {
    return { x: this.pos.x, y: this.pos.y, w: this.length, h: this.width };
  }

  getCenter() {
    return new p5.Vector(this.pos.x + this.length / 2, this.pos.y + this.width / 2);
  }
}

addPlayerMethods(PlayerMovementMethods);
