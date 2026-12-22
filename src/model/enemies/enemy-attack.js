// Hurting the player: starting an attack, melee swings, zaps and contact damage.
// Part of the Enemy class: enemy.js holds the constructor and the basics, and loads first. These methods
// are added to Enemy by addEnemyMethods(), so they are used exactly as if they were written in the class.

class EnemyAttackMethods {
  // Returns an array of new projectiles. Empty for enemies with no attack.
  tryAttack(player, room) {
    const attack = this.getAttack();
    if (this.isDead() || this.isSpawning() || this.isWaking() || this.isStunned() || this.hitStunTimer > 0 || !attack) {
      return [];
    }
    if (this.statuses.isStunned()) {
      return [];
    }
    return ENEMY_ATTACKS[attack.kind].run(this, player, room);
  }

  // Melee hit: while in the attack state, hurts a player inside a reach box in front of us.
  // A zap (short range lightning) is hit the same way, with a thinner box.
  meleeHit(player) {
    const attack = this.getAttack();
    if (this.isDead() || player.isFalling() || !attack || (attack.kind !== "melee" && attack.kind !== "zap")) {
      return false;
    }
    if (this.statuses.isStunned() || this.hitStunTimer > 0) {
      return false;
    }
    if (this.state !== "attack" || this.swingHit || this.damageCooldown > 0) {
      return false;
    }
    if (!rectsOverlap(this.getSwingBox(attack.reach, attack.thickness, attack.sideRaise, attack.verticalRaise), player.getBounds())) {
      return false;
    }
    const away = this.directionTo(player);
    const landed = player.takeDamage(attack.damage, away);
    if (landed) {
      this.recoilFromHit(away);
    }
    this.damageCooldown = ENEMY_DAMAGE_COOLDOWN;
    this.swingHit = true; // one hit per swing, and the sword stays out
    return true;
  }

  // True when a zap toward the side the player is nearest to would land on them: the player is
  // inside that side's bolt box. For attack.inLine, so the zap never starts when it would miss.
  playerInZapLine(player, attack) {
    const toPlayer = this.directionTo(player);
    const side = this.sideToward(toPlayer.x, toPlayer.y);
    const box = this.getSwingBox(attack.reach, attack.thickness, attack.sideRaise, attack.verticalRaise, side);
    return rectsOverlap(box, player.getBounds());
  }

  isTouching(player) {
    const bounds = player.getBounds();
    return this.getHurtboxes().some((box) => rectsOverlap(box, bounds));
  }

  damagePlayer(player) {
    if (this.isDead() || player.isFalling() || this.isSpawning() || this.isWaking() || this.isStunned()
        || this.hitStunTimer > 0 || this.isFrozen() || this.isDowned() || player.isUntouchable() || this.damageCooldown > 0) {
      return false;
    }
    if (!this.isTouching(player)) {
      return false;
    }
    if (!overlapsInHeight(player, this)) {
      return false; // the player is jumping over it
    }
    const away = this.directionTo(player); // from this enemy toward the player
    if (!player.takeDamage(this.contactDamage, away)) {
      return false; // still safe from the last hit
    }
    this.recoilFromHit(away);
    if (this.state !== "windup") {
      this.interrupt(); // running into the player ends a dash (a windup carries on)
    }
    this.damageCooldown = ENEMY_DAMAGE_COOLDOWN;
    return true;
  }

  // After a blow up close (contact, a swing or a zap) the enemy is stunned as long as the player,
  // and is thrown the other way exactly as far. away points from the enemy to the player. An enemy
  // with knockbackTaken 0 stays where it is, but is still stunned.
  recoilFromHit(away) {
    this.hitStunTimer = PLAYER_HURT_FRAMES;
    if (this.type.knockbackTaken > 0 && away.magSq() > 0) {
      this.knockback = away.copy().mult(-1).setMag(PLAYER_KNOCKBACK_SPEED);
      this.knockbackTimer = PLAYER_KNOCKBACK_FRAMES;
      this.route = null;
    }
  }
}

addEnemyMethods(EnemyAttackMethods);
