// Taking hits: blocking, freezing and shattering, losing health, losing body segments, being shoved, and the damage that shots and sword swings do.
// Part of the Enemy class: enemy.js holds the constructor and the basics, and loads first. These methods
// are added to Enemy by addEnemyMethods(), so they are used exactly as if they were written in the class.

class EnemyHealthMethods {
  // True when a hit travelling along fromDir lands on the front of a shielded enemy (blocksFront).
  // A hit with no direction, or one that lands on a side or the back, is never blocked.
  blocksHit(fromDir) {
    if (this.type.weakSpot === "back") {
      return !this.hitsBack(fromDir);
    }
    if (!this.type.blocksFront || !fromDir || fromDir.magSq() === 0) {
      return false;
    }
    const front = ENEMY_FACING_VECTORS[this.facingDir];
    // The hit comes from the side it is travelling away from, so the front is hit when the hit
    // travels against the way the enemy faces.
    const headOn = -(fromDir.x * front[0] + fromDir.y * front[1]) / fromDir.mag();
    return headOn > ENEMY_FRONT_COSINE + 0.000001;
  }

  // True when a hit travelling along fromDir strikes the back of a spinner, which means it travels
  // the same way the front points. A hit with no direction misses the target.
  hitsBack(fromDir) {
    if (!fromDir || fromDir.magSq() === 0) {
      return false;
    }
    const along = fromDir.x * Math.sin(this.spinAngle) + fromDir.y * Math.cos(this.spinAngle);
    return along / fromDir.mag() > ENEMY_BACK_COSINE;
  }

  // The way a back hit sends a spinner. Dead center sends it along the hit; the further off center,
  // the more it angles away from that side, up to 45 degrees. This is how the player aims.
  launchDirection(fromDir, at) {
    const length = fromDir.mag();
    let x = fromDir.x / length;
    let y = fromDir.y / length;
    if (at) {
      const center = this.getCenter();
      // how far his middle is to one side of the line of the hit, from -1 to 1
      const side = (center.x - at.x) * -y + (center.y - at.y) * x;
      const bend = Math.max(-1, Math.min(1, side / (this.length / 2)));
      [x, y] = [x - y * bend, y + x * bend];
    }
    const size = Math.hypot(x, y);
    return { x: x / size, y: y / size };
  }

  // How many times faster than normal a spinner is going.
  getSpinFactor() {
    return 1 + this.spinLevel * (this.type.spinBoost || 0);
  }

  // fromDir is the direction the hit travels. Leave it out for damage with no shove.
  // element is "Fire", "Ice" or "Mind" for an elemental hit: the damage is doubled if this enemy is
  // weak to it and halved if it resists (see weakTo and resists in enemy-types.js). Leave it out
  // for a neutral hit.
  // push is how hard the shove is and duration how long the status effect lasts, 1 is normal.
  // statusElement can differ from element, which still controls elemental damage modifiers.
  // Returns false when the source is not allowed or a shield blocked the hit, so it did nothing, and
  // true otherwise.
  // part says which part of a segmented body the hit landed on (see hitPart): a segment's index, or
  // "head". While any segment is left the body armors the head: it takes only type.segments.headArmor
  // of the damage. Leave part out for damage that is not aimed, like a burn or a keg, which wears
  // the body down from the tail.
  takeDamage(amount, fromDir, element = null, {
    push = 1,
    duration = 1,
    statusElement = element,
    favored = false, // true when statusElement is the attacking player's class element
    source = "player",
    reflected = false,
    at = null, // { x, y }: the middle of what struck, for aiming a spinner
    part,
    melee = false // true for a sword slash or ram: the only thing that can finish a downed enemy
  } = {}) {
    if (this.isDowned()) {
      if (!melee || amount <= 0) {
        return false; // a pile of bandages shrugs off everything but a blow up close
      }
      this.downedTimer = 0;
      this.slain = true;
      this.hurtTimer = ENEMY_HURT_FRAMES;
      return true;
    }
    if (this.type.reflectOnly && !reflected) {
      this.blockTimer = ENEMY_BLOCK_FRAMES; // only its own shot, sent back, hurts it
      return false;
    }
    if (this.type.damageOnlyFrom === "wallSpikes" && source === "player") {
      if (amount <= 0 || !this.hitsBack(fromDir)) {
        return false;
      }
      this.hurtTimer = ENEMY_HURT_FRAMES;
      this.spinLevel = Math.min(this.type.maxSpinLevel, this.spinLevel + 1);
      this.spinVelocity = this.launchDirection(fromDir, at);
      this.spinMomentum = 1;
      this.spinDecelerationTimer = 0;
      return true;
    }
    if (this.type.damageOnlyFrom && source !== this.type.damageOnlyFrom) {
      return false;
    }
    if (this.isFrozen() && amount > 0) {
      this.shatter(); // any hit breaks a frozen enemy, whatever health it has left
      return true;
    }
    if (amount > 0 && this.blocksHit(fromDir)) {
      this.blockTimer = ENEMY_BLOCK_FRAMES;
      return false;
    }
    amount *= getElementMultiplier(this.type, element);
    if (part === "head" && this.segments.length > 0) {
      amount *= this.type.segments.headArmor;
    }
    // Armor reduces direct hits; burn ticks use loseHealth and ignore this multiplier.
    amount *= 1 - (this.type.damageResist || 0);
    if (amount > 0) {
      this.hurtTimer = ENEMY_HURT_FRAMES;
    }
    if (amount > 0 && fromDir) {
      this.applyKnockback(fromDir, ENEMY_KNOCKBACK_SPEED * push);
    }
    if (amount > 0 && !this.type.boss) {
      this.interrupt(); // a hit breaks a windup or a dash. Bosses are heavy and keep going.
    }
    if (amount > 0) {
      this.statuses.apply(statusElement, duration, favored);
    }
    if (amount > 0 && this.type.spinRate && source === "player") {
      this.spinLevel = Math.min(this.type.maxSpinLevel, this.spinLevel + 1);
    }
    if (typeof part === "number") {
      this.hitSegment(part, amount);
    } else if (part === "head" && this.segments.length > 0) {
      this.hitArmoredHead(amount);
    } else {
      this.loseHealth(amount);
    }
    this.goDownIfRevives();
    if (amount > 0 && this.type.freezes && statusElement === "Ice" && !this.isDead()) {
      this.freeze();
    }
    return true;
  }

  isFrozen() {
    return this.frozenTimer > 0;
  }

  // Freezes it solid where it stands. It forgets what it was doing.
  freeze() {
    this.frozenTimer = FROZEN_FRAMES;
    this.slide = null;
    this.knockbackTimer = 0;
    this.hitStunTimer = 0;
    this.resetMoveState();
  }

  // A push sends a frozen enemy sliding along dir until it hits something and shatters.
  pushFrozen(dir) {
    if (!this.isFrozen() || this.slide || dir.magSq() === 0) {
      return;
    }
    this.slide = dir.copy().setMag(FROZEN_SLIDE_SPEED);
  }

  // Breaks into icicles: it dies, and the run throws them (see icicleShots).
  shatter() {
    this.shattered = true;
    this.frozenTimer = 0;
    this.slide = null;
    this.health = 0;
  }

  // The icicles of a shattered enemy, one along each of the eight directions.
  icicleShots() {
    const center = this.getCenter();
    const { damage, speed, element } = this.type.shatter;
    const shots = [];
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      const shot = new Projectile(center.x, center.y, p5.Vector.fromAngle(angle), damage, speed);
      shot.attackElement = element;
      shot.shooter = this.typeName;
      shot.targetsEnemies = true;
      shot.range = ICICLE_RANGE;
      shots.push(shot);
    }
    return shots;
  }

  // Takes health off and reacts to a phase change. Burn damage comes straight here, so it does not
  // flash, shove or interrupt. A segmented enemy loses it from the tail first, then the head.
  loseHealth(amount) {
    if (this.isDowned()) {
      return;
    }
    const phaseBefore = this.getPhase();
    if (this.segments.length > 0) {
      this.drainSegments(amount);
    } else {
      this.health = Math.max(0, this.health - amount);
    }
    this.goDownIfRevives();
    this.notePhaseChange(phaseBefore);
  }

  notePhaseChange(phaseBefore) {
    if (this.getPhase() !== phaseBefore) {
      this.phaseFlashTimer = ENEMY_PHASE_FLASH_FRAMES;
      const attack = this.getAttack();
      if (attack) {
        // A faster attack should start soon, but a phase change never delays a shot.
        this.attackTimer = Math.min(this.attackTimer, attack.cooldown);
      }
    }
  }

  // Hurts one segment. Damage past what it has left is lost, so a big hit takes off one segment.
  // The segment pops when it is out of health and the ones behind it close up the gap.
  hitSegment(index, amount) {
    const segment = this.segments[index];
    if (!segment) {
      this.loseHealth(amount);
      return;
    }
    const phaseBefore = this.getPhase();
    const taken = Math.max(0, Math.min(amount, segment.health));
    segment.health -= taken;
    segment.hurtTimer = ENEMY_HURT_FRAMES;
    this.health = Math.max(0, this.health - taken);
    if (segment.health <= SEGMENT_EPSILON) {
      this.popSegment(index);
    }
    this.notePhaseChange(phaseBefore);
  }

  // The health the head has of its own: what is left of the whole after the segments' share.
  getHeadHealth() {
    return Math.max(0, this.health - this.segments.reduce((sum, segment) => sum + segment.health, 0));
  }

  // A hit on the head while the body is up. It wears the head's own health down, and if that runs
  // out the wyrm dies, body and all.
  hitArmoredHead(amount) {
    const phaseBefore = this.getPhase();
    if (amount >= this.getHeadHealth() - SEGMENT_EPSILON) {
      while (this.segments.length > 0) {
        this.popSegment(this.segments.length - 1);
      }
      this.health = 0;
    } else {
      this.health = Math.max(0, this.health - amount);
    }
    this.notePhaseChange(phaseBefore);
  }

  drainSegments(amount) {
    let left = amount;
    while (left > 0 && this.segments.length > 0) {
      const index = this.segments.length - 1;
      const tail = this.segments[index];
      const taken = Math.min(left, tail.health);
      tail.health -= taken;
      tail.hurtTimer = ENEMY_HURT_FRAMES;
      this.health = Math.max(0, this.health - taken);
      left -= taken;
      if (tail.health <= SEGMENT_EPSILON) {
        this.popSegment(index);
      }
    }
    if (left > 0) {
      this.health = Math.max(0, this.health - left);
    }
  }

  // Takes a segment off the body. The ones behind it move up a place, so the body closes the gap.
  popSegment(index) {
    const [gone] = this.segments.splice(index, 1);
    this.segmentPops.push({ x: gone.x, y: gone.y, size: gone.size, age: 0 });
    this.sizeSegments();
  }

  // Shoves the enemy along dir (any length). speed is what the hit delivers; the enemy's
  // knockbackTaken scales it, and 0 means it cannot be moved.
  applyKnockback(dir, speed = ENEMY_KNOCKBACK_SPEED) {
    const taken = speed * this.type.knockbackTaken;
    if (!dir || dir.magSq() === 0 || !(taken > 0)) {
      return;
    }
    this.knockback = dir.copy().setMag(taken);
    this.knockbackTimer = ENEMY_KNOCKBACK_FRAMES;
    this.route = null; // a shove knocks it off its route
  }

  // Cancels a windup (a swing or a telegraphed shot) or a dash. A swing already out is not cut
  // short. What it does to each is up to the attack or move behavior.
  interrupt() {
    if (this.state === "windup") {
      const attack = this.getAttack();
      if (attack) {
        ENEMY_ATTACKS[attack.kind].interrupt(this, attack);
      } else {
        this.setState("idle", 0);
      }
    }
    const move = ENEMY_MOVES[this.getMoveName()];
    if (move.interrupt) {
      move.interrupt(this);
    }
  }

  // Returns whether this enemy overlaps a projectile.
  isTouchingProjectile(projectile) {
    return this.hitPart(projectile.getBounds()) !== null
      && overlapsInHeight(this, projectile);
  }

  canDeflect(projectile) {
    return Boolean(this.type.deflects) && this.stunTimer === 0 && !this.statuses.isStunned()
      && projectile.art !== "basketball";
  }

  deflect(projectile) {
    if (this.state !== "swing") {
      this.facingBeforeSwing = this.facingDir;
    }
    this.faceDirection(-projectile.vel.x, -projectile.vel.y);
    this.state = "swing";
    this.stateTimer = this.type.swingFrames;
    projectile.vel.mult(-1);
    projectile.reflected = true;
    projectile.damage = 1;
    projectile.homing = 0;
    projectile.returns = false;
    projectile.range = 0;
  }

  damageFromProjectile(projectile) {
    if (projectile.reflected) {
      return false;
    }
    if (this.isDead() || this.isDowned() || this.isSpawning() || !projectile.alive || projectile.fallingIntoPit) {
      return false; // a downed enemy lets shots fly over it
    }
    if (projectile.hitEnemies.includes(this) || !this.isTouchingProjectile(projectile)) {
      return false;
    }
    if (this.canDeflect(projectile)) {
      this.deflect(projectile);
      return false;
    }
    const statusElement = projectile.statusElement === undefined
      ? projectile.element
      : projectile.statusElement;
    const hurt = this.takeDamage(projectile.damage, projectile.vel, projectile.element,
      { push: projectile.knockback, duration: projectile.statusBonus, favored: projectile.favored, statusElement, part: this.hitPart(projectile.getBounds()),
        at: rectMiddle({ x: projectile.pos.x, y: projectile.pos.y, w: projectile.length, h: projectile.width }) });
    if (hurt && projectile.pierce > 0) {
      projectile.pierce--; // passes through, and will not hurt this enemy again
      projectile.hitEnemies.push(this);
    } else {
      projectile.alive = false;
    }
    if (hurt && typeof projectile.bounceOffEnemy === "function") {
      projectile.bounceOffEnemy(this);
    }
    return true;
  }

  // The player walks into the enemy with the sword out. If it overlaps the ram area ({ x, y, w, h })
  // it is hurt and shoved along dir, once per cooldown frames. Returns whether it was touched,
  // even when a shield blocked the damage, so the player can be shoved back either way.
  damageFromRam(hitbox, amount, dir, element, cooldown, duration = 1, statusElement = element,
    attacker = null, push = 1) {
    const part = this.hitPart(hitbox);
    if (this.isDead() || this.isSpawning() || this.ramCooldown > 0 || part === null
        || (attacker && !overlapsInHeight(this, attacker))) {
      return false;
    }
    const favored = attacker?.matchesClass?.(statusElement);
    this.takeDamage(amount, dir, element, { push, duration, favored, statusElement, part, at: rectMiddle(hitbox), melee: true });
    this.ramCooldown = cooldown;
    return true;
  }

  // Hurts the enemy if it overlaps a sword's hitbox ({ x, y, w, h }). dir is the way the swing
  // goes, which shoves the enemy. Returns whether it was touched, so the caller can count one hit
  // per swing.
  damageFromSlash(hitbox, amount, dir, element = null, options = {}) {
    const part = this.hitPart(hitbox);
    if (this.isDead() || this.isSpawning() || part === null
        || (options.attacker && !overlapsInHeight(this, options.attacker))) {
      return false;
    }
    const favored = options.attacker?.matchesClass?.(options.statusElement);
    this.takeDamage(amount, dir, element, { ...options, favored, part, at: rectMiddle(hitbox), melee: true });
    return true;
  }
}

addEnemyMethods(EnemyHealthMethods);
