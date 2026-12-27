// The sword: swings, spins, the ice stab, the burn ball dash and the dash, with their hitboxes and damage.
// Part of the Player class: player.js holds the constructor and update(), and loads first. These methods
// are added to Player by addPlayerMethods(), so they are used exactly as if they were written in the class.

class PlayerMeleeMethods {
  isSlashing() {
    return this.slashFrames > 0;
  }

  // Starts a sword swing the way the player faces. Returns false (and does nothing) when there is
  // no sword, or the player is already swinging, dead, falling or in the air.
  startSlash() {
    const sword = this.getMeleeWeapon();
    if (sword === null || sword.swing === null || this.isSlashing()
        || this.isDead() || this.isFalling() || this.isAirborne() || this.isDrilling()) {
      return false;
    }
    this.slashFrames = 1;
    this.slashKind = "slash";
    this.slashBox = null;
    if (this.comboTimer > 0) {
      this.comboStep = (this.comboStep % COMBO_STEPS) + 1;
    } else {
      this.comboStep = 1;
    }
    this.comboTimer = 0;
    return true;
  }

  // One frame of a held attack (the Brainstorm Fist): a single attack that lasts while the key is
  // held, and can be aimed as it goes. updateSlash() ends it.
  holdAttack(dir) {
    if (!this.isSlashing()) {
      this.faceToward(dir);
      if (!this.startSlash()) {
        return;
      }
      this.slashKind = "flurry";
      this.comboStep = 0; // no combo finisher
    } else if (this.slashKind === "flurry") {
      this.faceToward(dir);
    }
    this.flurryHeld = true;
  }

  // Starts a spin attack from the way the player faces now. Returns false when there is no sword
  // that can spin, or the player is already swinging, dead, falling or in the air.
  startSpin() {
    const sword = this.getMeleeWeapon();
    if (sword === null || sword.spin === null || this.isSlashing()
        || this.isDead() || this.isFalling() || this.isAirborne() || this.isDrilling()) {
      return false;
    }
    this.slashFrames = 1;
    this.slashKind = "spin";
    this.spinStart = this.facing;
    this.facing = this.getSpinFacing(); // the very first frame already faces the next way round
    this.slashBox = null;
    this.comboStep = 0; // a spin is not part of the combo
    this.comboTimer = 0;
    return true;
  }

  startIceStab() {
    const sword = this.getMeleeWeapon();
    if (sword === null || sword.chargeAttack === null || sword.chargeAttack.kind !== "iceStab"
        || this.isSlashing() || this.isDead() || this.isFalling() || this.isAirborne()
        || this.isDrilling()) {
      return false;
    }
    this.slashFrames = 1;
    this.slashKind = "iceStab";
    this.slashBox = null;
    this.comboStep = 0;
    this.comboTimer = 0;
    return true;
  }

  startBurnBallDash() {
    const sword = this.getMeleeWeapon();
    if (sword === null || sword.chargeAttack === null || sword.chargeAttack.kind !== "fireDash"
        || this.chargeDir === null || this.isDead() || this.isFalling() || this.isAirborne()
        || this.isDrilling() || this.burnBallCooldown > 0) {
      return false;
    }
    const attack = sword.chargeAttack;
    const chargeRatio = Math.min(1, this.swordCharge / attack.chargeFrames);
    this.burnBallDashDuration = Math.round(
      attack.minDashFrames + (attack.maxDashFrames - attack.minDashFrames) * chargeRatio
    );
    this.dashVel = this.chargeDir.copy().setMag(attack.speed);
    this.dashFrames = this.burnBallDashDuration;
    this.dashCooldown = DASH_COOLDOWN;
    this.burnBallCooldown = attack.cooldown;
    this.invulnFrames = Math.max(this.invulnFrames, DASH_IFRAMES);
    this.burnBallAttack = true;
    this.slashFrames = 0;
    this.swingBuffer = 0;
    this.comboTimer = 0;
    this.swordCharge = 0;
    this.swordLatch = false;
    this.cancelCharge();
    return true;
  }

  isSpinning() {
    return this.isSlashing() && this.slashKind === "spin";
  }

  // The way the player faces on a frame of a spin. It turns counterclockwise (see SPIN_ORDER) a
  // quarter turn every framesPerDirection frames and starts with the next way round from where
  // the spin began, not the way it was already facing. Facing right, it goes up, left, down, then
  // right again at the end. For the recover it is back where it began.
  getSpinFacing() {
    const spin = this.getMeleeWeapon().spin;
    const turns = Math.floor((this.slashFrames - 1) / spin.framesPerDirection);
    if (turns > 3) {
      return this.spinStart;
    }
    return SPIN_ORDER[(SPIN_ORDER.indexOf(this.spinStart) + 1 + turns) % 4];
  }

  // "windup" (the turn), "active" (the sword can hurt), "recover", or null when not swinging.
  getSlashPhase() {
    const sword = this.getMeleeWeapon();
    if (!this.isSlashing() || sword === null) {
      return null;
    }
    if (this.slashKind === "spin") {
      return this.slashFrames <= sword.spin.framesPerDirection * 4 ? "spin" : "recover";
    }
    if (this.slashKind === "iceStab") {
      return this.slashFrames <= sword.chargeAttack.activeFrames ? "iceStab" : "recover";
    }
    if (this.slashKind === "flurry") {
      return "active";
    }
    const swing = sword.swing;
    if (this.slashFrames <= swing.windup) {
      return "windup";
    }
    if (this.slashFrames <= swing.windup + swing.reaches.length) {
      return "active";
    }
    return "recover";
  }

  // The area the sword hurts right now in front of the player, or null outside the active part
  // of a swing and the turning part of a spin.
  getSlashHitbox() {
    const phase = this.getSlashPhase();
    if (phase !== "active" && phase !== "spin" && phase !== "iceStab") {
      return null;
    }
    const sword = this.getMeleeWeapon();
    if (phase === "iceStab") {
      const attack = sword.chargeAttack;
      const c = this.getCenter();
      const half = attack.thickness / 2;
      switch (this.facing) {
        case "right": return { x: this.pos.x + this.length, y: c.y - half, w: attack.reach, h: attack.thickness };
        case "left": return { x: this.pos.x - attack.reach, y: c.y - half, w: attack.reach, h: attack.thickness };
        case "up": return { x: c.x - half, y: this.pos.y - attack.reach, w: attack.thickness, h: attack.reach };
        default: return { x: c.x - half, y: this.pos.y + this.width, w: attack.thickness, h: attack.reach };
      }
    }
    const swing = phase === "spin" ? sword.spin : sword.swing;
    const frame = phase === "spin"
      ? (this.slashFrames - 1) % swing.framesPerDirection
      : this.slashFrames - swing.windup - 1;
    const reach = swing.reaches[frame % swing.reaches.length]; // a held attack outlasts the list
    const c = this.getCenter();
    const half = swing.thickness / 2;
    switch (this.facing) {
      case "right": return { x: this.pos.x + this.length, y: c.y - half, w: reach, h: swing.thickness };
      case "left": return { x: this.pos.x - reach, y: c.y - half, w: reach, h: swing.thickness };
      case "up": return { x: c.x - half, y: this.pos.y - reach, w: swing.thickness, h: reach };
      default: return { x: c.x - half, y: this.pos.y + this.width, w: swing.thickness, h: reach };
    }
  }

  // Damage of a sword hit, scaled by the stat for the sword's element (a plain sword has none). A
  // spin hits harder.
  getSlashDamage() {
    const sword = this.getMeleeWeapon();
    if (sword === null) {
      return 0;
    }
    const damage = this.getDamage(sword.damage, sword.element);
    if (this.isSpinning()) {
      return damage * sword.spin.damageMultiplier;
    }
    return this.slashKind === "iceStab" ? damage * sword.chargeAttack.damageMultiplier : damage;
  }

  // How hard this swing shoves, as a multiple of a normal shove: the weapon's own knockback,
  // more for the last swing of a combo.
  getSlashKnockback() {
    const sword = this.getMeleeWeapon();
    const base = sword === null ? 1 : sword.knockback;
    if (!this.isSpinning() && this.comboStep === COMBO_STEPS) {
      return base * FINISHER_KNOCKBACK;
    }
    return base;
  }

  isDashing() {
    return this.dashFrames > 0;
  }

  // Starts a quick move toward dir (the way the player faces when dir is zero), which hits cannot
  // touch. It breaks off a swing or a charge. Returns false while it is cooling down, or the player
  // is shoved, dead or falling. (The dash skill in skills.js calls this.)
  dash(dir) {
    if (this.isStunned() || this.isHurt() || this.dashCooldown > 0 || this.isDead() || this.isFalling() || this.isKnockedBack()) {
      return false;
    }
    if (this.isSpinning()) {
      this.facing = this.spinStart;
    }
    if (dir.magSq() > 0) {
      this.faceToward(dir);
      this.dashVel = dir.copy().setMag(DASH_SPEED);
    } else {
      this.dashVel = this.facingVector().mult(DASH_SPEED);
    }
    this.dashFrames = DASH_FRAMES;
    this.dashTouched = new Set();
    this.dashCooldown = DASH_COOLDOWN;
    this.invulnFrames = Math.max(this.invulnFrames, DASH_IFRAMES);
    this.burnBallAttack = false;
    this.slashFrames = 0;
    this.swingBuffer = 0;
    this.comboTimer = 0;
    this.swordCharge = 0;
    this.cancelCharge();
    return true;
  }

  // True while a melee weapon is held out in front: from the first active frame of a swing or
  // special move to its end, and while a charge builds. Not during the turn before a swing.
  isSwordOutstretched() {
    const phase = this.getSlashPhase();
    return this.getMeleeWeapon() !== null && (
      phase === "active" || phase === "spin" || phase === "iceStab"
        || phase === "recover" || this.swordCharge > 0
    );
  }

  // The area in front of an outstretched melee weapon, or null when it cannot ram or is not in use.
  getRamHitbox() {
    const sword = this.getMeleeWeapon();
    if (sword === null || sword.ram === null || this.isDead() || this.isFalling()) {
      return null;
    }
    const fireDash = this.burnBallAttack && this.dashFrames > 0;
    if (!fireDash && (!this.isSwordOutstretched() || this.vel.magSq() === 0)) {
      return null;
    }
    const { reach, thickness } = fireDash ? sword.chargeAttack : sword.ram;
    const c = this.getCenter();
    const half = thickness / 2;
    switch (this.facing) {
      case "right": return { x: this.pos.x + this.length, y: c.y - half, w: reach, h: thickness };
      case "left": return { x: this.pos.x - reach, y: c.y - half, w: reach, h: thickness };
      case "up": return { x: c.x - half, y: this.pos.y - reach, w: thickness, h: reach };
      default: return { x: c.x - half, y: this.pos.y + this.width, w: thickness, h: reach };
    }
  }

  // Damage of ramming an enemy with the outstretched melee weapon.
  getRamDamage() {
    const sword = this.getMeleeWeapon();
    if (sword === null || sword.ram === null) {
      return 0;
    }
    return this.getDamage(sword.damage, sword.element) * sword.ram.damageMultiplier;
  }

  // A dash moves the player along its line; the burn ball attack ends with the dash.
  updateDash(room) {
    if (this.dashFrames > 0) {
      if (room) {
        moveWithCollision(this, this.dashVel.x, this.dashVel.y, room);
      }
      this.dashFrames--;
      // a dash that ends on ice carries on as a fast slide
      if (this.dashFrames === 0 && this.isOnIce(room)) {
        this.iceVel = this.dashVel.copy().mult(ICE_DASH_KEEP);
      }
    }
    if (this.dashFrames === 0) {
      this.burnBallAttack = false;
    }
  }

  // How many frames the swing, spin or stab in progress lasts in all with the weapon in hand (0 with
  // none).
  getSlashLength() {
    const sword = this.getMeleeWeapon();
    if (sword === null) {
      return 0;
    }
    if (this.slashKind === "spin") {
      return sword.spin.framesPerDirection * 4 + sword.spin.recover;
    }
    if (this.slashKind === "flurry") {
      return Infinity;
    }
    if (this.slashKind === "iceStab") {
      return sword.chargeAttack.activeFrames + sword.chargeAttack.recover;
    }
    return sword.swing.windup + sword.swing.reaches.length + sword.swing.recover;
  }

  // Runs a swing on a frame, and the combo window that follows a finished slash.
  updateSlash() {
    if (this.slashFrames === 0 && this.comboTimer > 0) {
      this.comboTimer--;
    }
    if (this.slashFrames > 0 && this.slashKind === "flurry") {
      // A tap still lasts long enough to hit once.
      if (!this.flurryHeld && this.slashFrames >= HOLD_HIT_INTERVAL) {
        this.slashFrames = 0;
      } else {
        this.slashFrames++;
        if (this.slashFrames % HOLD_HIT_INTERVAL === 0) {
          this.slashBox = null; // a new box, so the enemies in reach are hit again
        }
      }
      this.flurryHeld = false;
    } else if (this.slashFrames > 0) {
      this.slashFrames = this.slashFrames >= this.getSlashLength() ? 0 : this.slashFrames + 1;
      if (this.slashFrames === 0 && this.slashKind === "slash") {
        this.comboTimer = COMBO_WINDOW_FRAMES;
      }
      if (this.slashKind === "spin") {
        this.facing = this.slashFrames > 0 ? this.getSpinFacing() : this.spinStart; // turns as it spins
      }
    }
  }
}

addPlayerMethods(PlayerMeleeMethods);
