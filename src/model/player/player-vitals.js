// Health, damage taken and given, defense, stuns, shoves, hypnosis and experience.
// Part of the Player class: player.js holds the constructor and update(), and loads first. These methods
// are added to Player by addPlayerMethods(), so they are used exactly as if they were written in the class.

class PlayerVitalsMethods {
  isStunned() { return this.stunFrames > 0; }

  // Reeling from a hit: no walking, attacking, jumping or skills until the hurt pose ends.
  isHurt() { return this.hurtFrames > 0; }

  // Breaks off whatever the player was doing and starts the hurt pose.
  startHurt() {
    this.hurtFrames = PLAYER_HURT_FRAMES;
    this.dashFrames = this.slashFrames = this.swingBuffer = this.comboTimer = 0;
    this.burnBallAttack = false;
    this.slashBox = null;
    this.holding = false;
    this.walkFrames = 0;
    this.vel.set(0, 0);
  }

  applyStun(frames, source) {
    if (this.isDead() || this.isFalling() || this.isUntouchable()) return false;
    this.stunFrames = Math.max(this.stunFrames, frames);
    this.stunSource = source;
    this.invulnFrames = Math.max(this.invulnFrames, frames + 15);
    this.knockbackTimer = this.dashFrames = this.slashFrames = this.swingBuffer = this.swordCharge = 0;
    this.hurtFrames = 0; // a grab takes over from a hit
    this.burnBallAttack = false;
    this.slashBox = null;
    this.cancelCharge();
    this.holding = false;
    this.vel.set(0, 0);
    this.moveIntent.set(0, 0);
    return true;
  }

  clearStun(source) {
    if (source !== undefined && source !== this.stunSource) return;
    this.stunFrames = 0;
    this.stunSource = null;
  }

  get speed() {
    return BASE_SPEED * this.shrineFactor("speed");
  }

  // How much a shrine's boost multiplies a stat ("damage" or "speed") by: 1 without one.
  shrineFactor(stat) {
    if (this.shrineBuff === null) {
      return 1;
    }
    return SHRINES[this.shrineBuff.kind][stat];
  }

  // The starting health plus what the heart berries have added (see Profile).
  get maxHealth() {
    return BASE_HEALTH + this.profile.bonusHealth;
  }

  // Health never shows above max health.
  get health() {
    if (this._health > this.maxHealth) {
      this._health = this.maxHealth;
    }
    return this._health;
  }

  set health(value) {
    this._health = value;
  }

  // Damage comes from the weapon alone. Only a shrine's boost changes it, and the element
  // argument stays so callers need not change: elements add status effects, not damage.
  getDamage(baseDamage, element) {
    return baseDamage * this.shrineFactor("damage");
  }

  matchesClass(element) {
    return element !== null && element === this.mageClass;
  }

  // How much longer than normal an element's effect lasts when this player causes it: the player's
  // own element builds up its effect faster.
  getStatusBonus(element) {
    let bonus = this.matchesClass(element) ? CLASS_DURATION_BONUS : 1;
    if (element !== null && element !== undefined && this.hasGearUpgrade("brightHat")) {
      bonus *= BRIGHT_HAT_BONUS;
    }
    return bonus;
  }

  // True when a piece of armor the player is wearing has this upgrade (see item-upgrades.js).
  hasGearUpgrade(upgradeId) {
    return ["head", "body", "legs"].some((slot) => {
      const piece = this.inventory.getEquipped(slot);
      return piece !== null && piece.hasUpgrade(upgradeId);
    });
  }

  // The defense of the armor worn, added up.
  getDefense() {
    let defense = 0;
    for (const name of ["head", "body", "legs"]) {
      const slot = this.inventory.equipment[name];
      if (slot !== null) {
        defense += slot.item.defense;
      }
    }
    return defense;
  }

  // Gives back health, up to the maximum. The dead stay dead.
  heal(amount) {
    if (!this.isDead() && amount > 0) {
      this.health = Math.min(this.maxHealth, this.health + amount);
    }
  }

  isDead() {
    return this.health <= 0;
  }

  // Enemies and hazards should call this instead of changing health directly.
  // fromDir is the direction the hit travels. Leave it out for damage with no shove.
  // Armor lowers the damage, and after a hit the player cannot be hit again for a short while.
  // A hit with a direction also knocks the player back into the hurt pose.
  // Returns true when the hit landed.
  takeDamage(amount, fromDir, options = {}) {
    if (this.isUntouchable()) {
      return false; // underground
    }
    if (amount <= 0 || this.invulnFrames > 0 || this.isDead()) {
      return false;
    }
    const bypassArmor = options.bypassArmor === true;
    const reduced = bypassArmor
      ? amount
      : amount * ARMOR_SCALE / (ARMOR_SCALE + this.getDefense());
    const left = this.health - Math.max(MIN_HIT_DAMAGE, reduced);
    this.health = Math.max(0, Math.round(left * 100) / 100); // two decimals, so no stray slivers
    this.invulnFrames = PLAYER_IFRAMES;
    this.cancelCharge(); // a hit breaks the charge
    this.swordCharge = 0;
    this.shove(fromDir);
    if (fromDir && fromDir.magSq() > 0 && !this.isDead()) {
      this.startHurt();
    }
    if (this.hasGearUpgrade("thornRobe")) {
      this.thornsPending = true; // the burst happens in update, which knows the room
    }
    return true;
  }

  // An already-landed grab can apply scheduled damage during its own stun.
  // Only the stun owner may do this; do not bypass ordinary hit i-frames or shove.
  takeHeldDamage(amount, source) {
    if (amount <= 0 || !source || this.stunSource !== source || !this.isStunned()
        || this.isDead() || this.isFalling() || this.isUntouchable()) return false;
    const before = this.health;
    this.health = Math.max(0, this.health - Math.max(MIN_HIT_DAMAGE, amount - this.getDefense()));
    return this.health < before;
  }

  // Pushes the player along fromDir (any length) with no damage, and takes the steering away until
  // the shove fades. Nothing happens for a zero direction or a dead player.
  shove(fromDir) {
    if (fromDir && fromDir.magSq() > 0 && !this.isDead()) {
      this.knockback = fromDir.copy().setMag(PLAYER_KNOCKBACK_SPEED);
      this.knockbackTimer = PLAYER_KNOCKBACK_FRAMES;
    }
  }

  isKnockedBack() {
    return this.knockbackTimer > 0;
  }

  // Experience points not spent yet. They live in the profile, so they carry over to the next run.
  get xp() {
    return this.profile.xp;
  }

  // Adds experience points, a whole number of them. Returns the new total.
  gainXp(amount) {
    return this.profile.gainXp(amount);
  }

  hypnotize(frames) {
    this.hypnoTimer = Math.max(this.hypnoTimer, frames);
  }

  isHypnotized() {
    return this.hypnoTimer > 0;
  }

  // True when attacks and shots go through the player without hurting them.
  isUntouchable() {
    return this.isDrilling();
  }

  // A shove slides the player along it, slowing a little each frame.
  updateKnockback(room) {
    if (this.knockbackTimer > 0) {
      if (room) {
        moveWithCollision(this, this.knockback.x, this.knockback.y, room);
      }
      this.knockback.mult(PLAYER_KNOCKBACK_DECAY);
      this.knockbackTimer--;
    }
  }

  // The death screen shows after the animation finishes.
  showDeathScreen() {
    return this.deathFrames >= DEATH_FRAMES;
  }
}

addPlayerMethods(PlayerVitalsMethods);
