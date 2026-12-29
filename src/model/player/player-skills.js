// The equipped skill (the drill, the flash and the rest): using it, switching it, and how it changes the player.
// Part of the Player class: player.js holds the constructor and update(), and loads first. These methods
// are added to Player by addPlayerMethods(), so they are used exactly as if they were written in the class.

class PlayerSkillsMethods {
  // The skill on the E key: its id, or null when there is none (or the profile names one this
  // game does not have).
  getEquippedSkill() {
    const id = this.profile.equippedSkill;
    return id !== null && Object.prototype.hasOwnProperty.call(SKILL_DEFS, id) ? id : null;
  }

  getSkillCooldown(skillId = this.getEquippedSkill()) {
    return skillId === null ? 0 : this.skillCooldowns[skillId] || 0;
  }

  // True when the player has bought this skill upgrade at a skill station (see skill-upgrades.js).
  hasSkillUpgrade(upgradeId) {
    return this.profile.hasSkillUpgrade(upgradeId);
  }

  // Gives one enemy the full effect of the player's element at once, with no buildup. Used by the
  // element skill upgrades. With freezeFrames (the Element Flash), Ice freezes it for that long.
  applyElementTo(enemy, freezeFrames = 0) {
    if (this.mageClass === "Ice" && freezeFrames > 0) {
      enemy.statuses.freeze(freezeFrames);
      return;
    }
    enemy.statuses.trigger(this.mageClass, this.getStatusBonus(this.mageClass));
  }

  // Gives the player's element to every living enemy in the room within radius pixels of the player's middle.
  applyElementAround(room, radius) {
    if (!room || !room.enemies) {
      return;
    }
    const center = this.getCenter();
    for (const enemy of room.enemies) {
      if (!enemy.isDead() && !enemy.isSpawning() && enemy.getCenter().dist(center) <= radius) {
        this.applyElementTo(enemy);
      }
    }
  }

  // With the Thorns upgrade on the robe, a hit gives the enemies around the player the player's element.
  applyThorns(room) {
    if (!this.thornsPending) {
      return;
    }
    this.thornsPending = false;
    this.applyElementAround(room, ELEMENT_BURST_RADIUS);
  }

  // With the Element Dash upgrade, an enemy the player dashes through catches the player's element,
  // once for each dash.
  applyDashElement(room) {
    if (this.dashFrames <= 0 || this.dashTouched === null || !room || !room.enemies
        || !this.hasSkillUpgrade("elementDash")) {
      return;
    }
    const bounds = this.getBounds();
    for (const enemy of room.enemies) {
      if (enemy.isDead() || enemy.isSpawning() || this.dashTouched.has(enemy)) {
        continue;
      }
      if (rectsOverlap(bounds, enemy.getBounds())) {
        this.dashTouched.add(enemy);
        this.applyElementTo(enemy);
      }
    }
  }

  // True while drilling underground. The walls inside a room do not stop the player, nothing can
  // hit them and they cannot attack (see skills.js).
  isDrilling() {
    return this.activeSkill === "drill";
  }

  // True once the player is fully buried: they are not drawn then, only the dirt and an arrow.
  isUnderground() {
    return this.isDrilling() && this.drillPhase === "under";
  }

  // How deep the drill has taken the player: 0 on the surface, 1 when fully buried. It grows as
  // they spin down, and shrinks as they spin back up.
  getDrillDepth() {
    if (!this.isDrilling()) {
      return 0;
    }
    if (this.drillPhase === "burying") {
      return Math.min(this.drillFrames / SKILL_DEFS.drill.buryFrames, 1);
    }
    if (this.drillPhase === "surfacing") {
      return 1 - Math.min(this.drillFrames / SKILL_DEFS.drill.surfaceFrames, 1);
    }
    return 1;
  }

  // How much of their walking speed the player has while a skill is going on (the drill is slow).
  getSkillSpeedFactor() {
    return this.activeSkill !== null ? SKILL_DEFS[this.activeSkill].speedFactor || 1 : 1;
  }

  // A skill needs one equipped and ready, and the player free to act: not dead, falling, shoved,
  // swinging the sword or already using a skill, and whatever the skill itself asks for.
  canUseSkill() {
    if (this.isStunned() || this.isHurt()) return false;
    const id = this.getEquippedSkill();
    if (id === null || this.getSkillCooldown(id) > 0 || this.activeSkill !== null) {
      return false;
    }
    if (this.isDead() || this.isFalling() || this.isKnockedBack()) {
      return false;
    }
    if (this.ballHeld || (id === "basketball" && this.basketballProjectile !== null)) {
      return false; // hands full, or the ball is already out
    }
    if (this.swimming && id === "drill") {
      return false; // there is no ground to dig into
    }
    const def = SKILL_DEFS[id];
    if (this.isSlashing() && !def.interruptsSwing) {
      return false; // only the dash breaks off a swing
    }
    return def.canUse === undefined || def.canUse(this);
  }

  // Uses the skill on the E key, in this room. Returns false when it cannot be used right now.
  // Pressing it again while a skill is going on does what that skill does on a second press (the
  // drill digs the player back up), or nothing.
  useSkill(room) {
    if (this.isStunned() || this.isHurt()) return false;
    if (this.activeSkill !== null) {
      const active = SKILL_DEFS[this.activeSkill];
      return active.reuse !== undefined && active.reuse(this, room) === true;
    }
    if (this.getEquippedSkill() === "basketball" && this.basketballProjectile !== null) {
      return this.catchBall();
    }
    if (!this.canUseSkill()) {
      return false;
    }
    const id = this.getEquippedSkill();
    const def = SKILL_DEFS[id];
    if (!def.cooldownFromEnd && def.cooldown > 0) {
      this.skillCooldowns[id] = def.cooldown;
    }
    if (def.duration > 0) {
      this.activeSkill = id;
      this.skillTimer = def.duration;
      this.skillRoom = room;
    }
    def.start(this, room);
    return true;
  }

  // Moves the E key on to the next skill the player knows, going round. Returns false when there
  // is nothing to switch to, or a skill is going on right now.
  switchSkill() {
    if (this.activeSkill !== null) {
      return false;
    }
    const known = this.profile.unlockedSkills.filter((id) => Object.prototype.hasOwnProperty.call(SKILL_DEFS, id));
    if (known.length < 2) {
      return false;
    }
    const next = known[(known.indexOf(this.getEquippedSkill()) + 1) % known.length];
    return this.profile.equipSkill(next);
  }

  // Ends the active skill. A skill that cannot end yet (the drill, with its middle in the rock)
  // is held on a frame at a time until it can.
  endSkill(room) {
    const def = SKILL_DEFS[this.activeSkill];
    if (def.end !== undefined && room && def.end(this, room) === false) {
      this.skillTimer = 1;
      return;
    }
    if (def.cooldownFromEnd) {
      this.skillCooldowns[this.activeSkill] = def.cooldown; // the recharge starts when it ends
    }
    this.activeSkill = null;
    this.skillTimer = 0;
    this.skillRoom = null;
  }

  // Puts a fresh ball in the player's hands.
  holdNewBall() {
    const center = this.getCenter();
    const ball = new BasketballProjectile(center.x, center.y, this.facingVector());
    if (this.hasSkillUpgrade("elementBall")) {
      ball.element = this.mageClass; // the Element Ball upgrade
      ball.statusBonus = this.getStatusBonus(this.mageClass);
    }
    this.basketballProjectile = ball;
    this.ballHeld = true;
    this.carryBall();
  }

  // Keeps a held ball in front of the player, at the height of their hands.
  carryBall() {
    const ball = this.basketballProjectile;
    const center = this.getCenter();
    const dir = this.facingVector();
    ball.pos.set(center.x + dir.x * 8 - ball.length / 2, center.y + dir.y * 4 - ball.width / 2);
    ball.z = this.z + 4;
    ball.trail.length = 0;
  }

  // Catches the bouncing ball when it is close enough. Returns true when it was caught.
  catchBall() {
    const ball = this.basketballProjectile;
    if (ball === null || this.ballHeld || !ball.alive || ball.fallingIntoPit
        || this.isDead() || this.isFalling() || this.isDrilling()) {
      return false;
    }
    const middle = this.getCenter();
    if (Math.hypot(ball.pos.x + ball.length / 2 - middle.x,
      ball.pos.y + ball.width / 2 - middle.y) > BALL_CATCH_REACH) {
      return false;
    }
    this.ballHeld = true;
    this.carryBall();
    return true;
  }

  // Throws the held ball the way the player faces. Called when the skill key is let go.
  throwBall() {
    if (!this.ballHeld) {
      return false;
    }
    this.holdNewBall(); // a fresh ball has its speed and bounce back
    this.ballHeld = false;
    const ball = this.basketballProjectile;
    const center = this.getCenter();
    ball.pos.set(center.x - ball.length / 2, center.y - ball.width / 2);
    ball.z = this.z;
    ball.ground = this.floorZ || 0;
    return true;
  }

  // The ball is gone, and the skill starts to recharge.
  loseBall() {
    if (this.basketballProjectile === null) {
      return;
    }
    this.basketballProjectile.alive = false;
    this.basketballProjectile = null;
    this.ballHeld = false;
    this.ballRoom = null;
    this.skillCooldowns.basketball = SKILL_DEFS.basketball.cooldown;
  }

  // Run every frame: carries a held ball, and notices a ball that has been lost.
  updateBall(room) {
    if (this.basketballProjectile === null) {
      return;
    }
    if (this.isDead() || this.isFalling()) {
      this.loseBall();
    } else if (this.ballHeld) {
      this.ballRoom = room; // a held ball comes along through a door
      if (this.isStunned() || this.isHurt() || this.isDrilling()) {
        this.throwBall(); // knocked out of their hands
      } else {
        this.carryBall();
      }
    } else if (!this.basketballProjectile.alive || room !== this.ballRoom) {
      this.loseBall();
    }
  }

  // True while the cape is out: on the way down from a cape jump.
  isCapeOpen() {
    return this.activeSkill === "capeJump" && this.vz <= 0 && this.airFrames > 1;
  }

  // Bursts out of the ground high into the air. Only once fully buried. Returns false when it
  // cannot be done (no open floor near enough to come out on).
  leapFromDrill(room) {
    if (!this.isUnderground() || !room || this.isStunned() || this.isHurt() || this.isDead()) {
      return false;
    }
    this.endSkill(room); // moves the player out of any wall, or holds them down
    if (this.activeSkill !== null) {
      return false;
    }
    if (this.hasSkillUpgrade("elementDrill")) {
      this.applyElementAround(room, ELEMENT_BURST_RADIUS);
    }
    this.vz = HIGH_JUMP_VELOCITY * this.jumpBoost();
    this.airFrames = 1;
    this.drillLeap = true;
    return true;
  }

  // Counts the cooldown down and runs the active skill. Called every frame from update.
  updateSkill(room) {
    for (const id of Object.keys(this.skillCooldowns)) {
      this.skillCooldowns[id] = Math.max(0, this.skillCooldowns[id] - 1);
    }
    this.skillEffectTimer = Math.max(0, this.skillEffectTimer - 1);
    this.applyDashElement(room);
    this.updateBall(room);
    if (this.activeSkill === null) {
      return;
    }
    if (this.isDead() || (this.skillRoom !== null && room !== this.skillRoom)) {
      this.endSkill(room);
      return;
    }
    this.skillTimer--;
    if (this.skillTimer <= 0) {
      this.endSkill(room);
      return;
    }
    const def = SKILL_DEFS[this.activeSkill];
    if (def.update !== undefined) {
      def.update(this, room);
    }
  }
}

addPlayerMethods(PlayerSkillsMethods);
