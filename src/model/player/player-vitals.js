// Stats, health, damage taken and given, defense, stuns, shoves, hypnosis and experience.
// Part of the Player class: player.js holds the constructor and update(), and loads first. These methods
// are added to Player by addPlayerMethods(), so they are used exactly as if they were written in the class.

class PlayerVitalsMethods {
  isStunned() { return this.stunFrames > 0; }

  applyStun(frames, source) {
    if (this.isDead() || this.isFalling() || this.isUntouchable()) return false;
    this.stunFrames = Math.max(this.stunFrames, frames);
    this.stunSource = source;
    this.invulnFrames = Math.max(this.invulnFrames, frames + 15);
    this.knockbackTimer = this.dashFrames = this.slashFrames = this.swingBuffer = this.swordCharge = 0;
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

  // Stats combine class values, profile levels and the bonuses of currently worn armor.
  get stats() {
    const worn = ["head", "body", "legs"].map((slot) => this.inventory.getEquipped(slot));
    const leveled = applyStatLevels(this.baseStats, this.profile.statLevels);
    return applyStatBonuses(leveled, worn.filter((piece) => piece !== null));
  }

  get speed() {
    return this.stats.speed * this.shrineFactor("speed");
  }

  // How much a shrine's boost multiplies a stat ("damage" or "speed") by: 1 without one.
  shrineFactor(stat) {
    if (this.shrineBuff === null) {
      return 1;
    }
    return SHRINES[this.shrineBuff.kind][stat];
  }

  get maxHealth() {
    return this.stats.health;
  }

  // Health never shows above max health: taking off armor that gave health trims it down.
  get health() {
    if (this._health > this.maxHealth) {
      this._health = this.maxHealth;
    }
    return this._health;
  }

  set health(value) {
    this._health = value;
  }

  // Damage is scaled by the matching stat, with a bonus for the player's own element.
  getDamage(baseDamage, element) {
    const damage = scaleDamage(baseDamage, element, this.stats) * this.shrineFactor("damage");
    if (this.matchesClass(element)) {
      return damage * CLASS_DAMAGE_BONUS;
    }
    return damage;
  }

  matchesClass(element) {
    return element !== null && element === this.mageClass;
  }

  // How much longer than normal an element's effect lasts when this player causes it.
  getStatusBonus(element) {
    if (this.matchesClass(element)) {
      return CLASS_DURATION_BONUS;
    }
    return 1;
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
  takeDamage(amount, fromDir, options = {}) {
    if (this.isUntouchable()) {
      return; // underground
    }
    if (amount <= 0 || this.invulnFrames > 0 || this.isDead()) {
      return;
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
