// The weapons the player holds and uses: switching, firing, charging and making shots.
// Part of the Player class: player.js holds the constructor and update(), and loads first. These methods
// are added to Player by addPlayerMethods(), so they are used exactly as if they were written in the class.

class PlayerWeaponsMethods {
  // The slot that is out: activeSlot, unless that one is empty and the other is not.
  getActiveSlotName() {
    const other = this.activeSlot === "melee" ? "projectile" : "melee";
    const equipment = this.inventory.equipment;
    return equipment[this.activeSlot] === null && equipment[other] !== null ? other : this.activeSlot;
  }

  // The weapon that is out, or null when the player has none.
  getActiveWeapon() {
    return this.inventory.getEquipped(this.getActiveSlotName());
  }

  // The weapon of this kind: the one in hand if it is that kind, else the other, else null.
  findWeapon(type) {
    const weapons = [this.getActiveWeapon(), ...WEAPON_SLOT_NAMES.map((n) => this.inventory.getEquipped(n))];
    return weapons.find((weapon) => weapon instanceof type) || null;
  }

  // The melee weapon the melee key swings, and the ranged weapon that shoots, or null.
  getMeleeWeapon() {
    return this.findWeapon(MeleeWeapon);
  }

  getRangedWeapon() {
    return this.findWeapon(ProjectileWeapon);
  }

  // True when the weapon in hand is a melee weapon.
  isMeleeActive() {
    return this.getActiveWeapon() instanceof MeleeWeapon;
  }

  // Swaps between the two weapons. Does nothing (and returns false) unless both slots are full, or
  // in the middle of a swing or fire dash, dead or falling.
  switchWeapon() {
    if (WEAPON_SLOT_NAMES.some((name) => this.inventory.getEquipped(name) === null)
        || (this.burnBallAttack && this.isDashing()) || this.isSlashing() || this.isDead() || this.isFalling()) {
      return false;
    }
    this.activeSlot = this.getActiveSlotName() === "melee" ? "projectile" : "melee";
    this.holding = false;
    this.cancelCharge();
    this.swordCharge = 0;
    this.swingBuffer = 0;
    return true;
  }

  isCharging() {
    return this.chargeFrames > 0 || this.swordCharge > 0;
  }

  // How charged the shot or melee special is, from 0 to 1.
  getChargeRatio() {
    if (this.swordCharge > 0 && this.getMeleeWeapon() !== null) {
      const sword = this.getMeleeWeapon();
      const chargeFrames = sword.chargeAttack
        ? sword.chargeAttack.chargeFrames
        : sword.spin === null ? 0 : sword.spin.chargeFrames;
      if (chargeFrames === 0) {
        return 0;
      }
      return Math.min(1, this.swordCharge / chargeFrames);
    }
    const weapon = this.getRangedWeapon();
    if (weapon === null || weapon.charge === null || this.chargeFrames === 0) {
      return 0;
    }
    return Math.min(1, this.chargeFrames / weapon.charge.frames);
  }

  // Attacks toward dir with the weapon that is out. A melee weapon turns the player and starts a
  // swing, and returns null. A projectile weapon shoots a normal shot as soon as the key is pressed,
  // and only once per press, so there is no rapid fire. One with a charge also builds up if the key
  // is then held on, and shoots a second, charged shot when the key is let go with a full charge.
  // A weapon with a count above 1 returns an array of shots instead of one.
  // melee is true while the melee key is held. It swings the sword whichever weapon is out, toward
  // dir, or the way the player faces when dir is zero.
  fire(dir, melee = false) {
    const aiming = dir.magSq() > 0;
    const latched = this.shotLatch; // did this key press already shoot?
    if (!aiming) {
      this.shotLatch = false;
    }
    if (this.isStunned() || this.isHurt() || this.isDead() || this.isFalling() || this.isDashing()) {
      this.holding = false;
      this.cancelCharge();
      this.swordCharge = 0;
      return null; // can't attack, so don't turn either
    }
    if (this.isAirborne() || this.isDrilling() || this.ballHeld) {
      // A held attack key through a jump does not trigger on landing; release and press again.
      this.holding = false;
      this.cancelCharge();
      this.swordCharge = 0;
      this.shotLatch = aiming;
      this.swordLatch = aiming;
      return null;
    }
    // Keep the sword in use until its swing and charge are over.
    if (melee || this.isMeleeActive() || this.swordLatch || this.swingBuffer > 0) {
      this.cancelCharge();
      let swordHeld = melee;
      if (this.isMeleeActive() && aiming) {
        swordHeld = true;
      }
      let swordDir = dir;
      if (!aiming) {
        swordDir = this.facingVector();
      }
      this.useSword(swordDir, swordHeld);
      // The sword stays out, and the player cannot turn, from the swing until the key is let go. The
      // run moves the player before it reads the attack key, so this has to be true on the very
      // frame the swing ends, before the charge has started.
      this.holding = swordHeld && (this.swordLatch || this.swordCharge > 0);
      return null;
    }
    this.swordCharge = 0;
    this.holding = aiming;
    if (this.isSlashing()) {
      this.cancelCharge();
      return null;
    }
    const weapon = this.getRangedWeapon();
    if (weapon === null) {
      this.holding = false; // empty hands: nothing to attack with
      this.cancelCharge();
      return null;
    }
    if (weapon.charge !== null) {
      return this.chargeShot(dir, weapon, latched);
    }
    if (!aiming || this.fireCooldown > 0) {
      return null; // can't shoot yet, so don't turn either
    }
    this.faceToward(dir);
    this.fireCooldown = weapon.cooldown;
    return this.makeShots(dir, weapon);
  }

  // One frame of the attack key with a melee weapon out. Pressing starts a swing or special move;
  // some weapons charge after a swing, and weapons marked repeatWhileHeld attack for as long as held.
  useSword(dir, aiming) {
    const sword = this.getMeleeWeapon();
    const chargeAttack = sword === null ? null : sword.chargeAttack;
    if (sword !== null && sword.repeatWhileHeld) {
      if (aiming) {
        this.holdAttack(dir);
      }
      return;
    }
    if (aiming) {
      if (!this.swordLatch) {
        if (this.isSlashing()) {
          this.swingBuffer = MELEE_BUFFER_FRAMES;
          this.swingDir = dir.copy();
          return;
        }
        this.faceToward(dir);
        if (chargeAttack !== null && chargeAttack.kind === "fireDash") {
          if (this.burnBallCooldown === 0) {
            this.chargeDir = dir.copy();
            this.swordCharge = 1;
            this.swordLatch = true;
            this.swingBuffer = 0;
          }
        } else if (this.startSlash()) {
          this.swordLatch = true;
          this.swingBuffer = 0;
        }
      } else if (!this.isSlashing() && chargeAttack !== null && chargeAttack.kind === "fireDash"
          && this.burnBallCooldown === 0) {
        this.swordCharge = Math.min(this.swordCharge + 1, chargeAttack.chargeFrames);
      } else if (!this.isSlashing() && (sword.spin !== null || chargeAttack !== null)) {
        // The player cannot turn while the spin charges: it starts from the way the swing went.
        const chargeFrames = chargeAttack === null ? sword.spin.chargeFrames : chargeAttack.chargeFrames;
        this.swordCharge = Math.min(this.swordCharge + 1, chargeFrames);
      }
      return;
    }
    if (chargeAttack !== null && chargeAttack.kind === "fireDash" && this.swordCharge > 0) {
      this.startBurnBallDash();
    } else if (chargeAttack !== null && chargeAttack.kind === "iceStab"
        && this.swordCharge >= chargeAttack.chargeFrames) {
      this.startIceStab();
    } else if (sword !== null && sword.spin !== null && this.swordCharge >= sword.spin.chargeFrames) {
      this.startSpin();
    }
    this.swordCharge = 0;
    this.swordLatch = false;
    if (this.swingBuffer > 0) {
      if (this.isSlashing()) {
        this.swingBuffer--;
      } else {
        this.swingBuffer = 0;
        this.faceToward(this.swingDir);
        this.startSlash();
      }
    }
  }

  // One frame of a charge weapon. Pressing the key shoots a normal shot at once (once the cooldown
  // allows: a press during the cooldown waits for it). Holding the key on after that builds the
  // charge, but only after holding for charge.delay frames, so a tap never shows a bar. Letting go
  // with a full charge shoots the charged shot, with the weapon's effect. Letting go early shoots
  // nothing more.
  chargeShot(dir, weapon, latched) {
    const charge = weapon.charge;
    if (dir.magSq() > 0) {
      if (!latched) {
        if (this.fireCooldown === 0) {
          this.faceToward(dir);
          this.chargeDir = dir.copy(); // the charged shot goes this way, whatever is pressed later
          this.shotLatch = true;
          this.fireCooldown = weapon.cooldown;
          return this.makeShots(dir, weapon);
        }
        return null;
      }
      // Held on after the shot: the player cannot turn now, and the charge keeps the shot's way.
      this.holdFrames++;
      if (this.holdFrames > charge.delay) {
        this.chargeFrames = Math.min(this.chargeFrames + 1, charge.frames);
      }
      return null;
    }
    let shot = null;
    if (latched && this.chargeFrames >= charge.frames && this.fireCooldown === 0) {
      shot = this.makeShots(this.chargeDir, weapon);
      for (const one of [].concat(shot)) {
        applyChargeEffect(one, charge.effect);
      }
      this.fireCooldown = weapon.cooldown;
    }
    this.cancelCharge();
    return shot;
  }

  // Throws away the charge built up so far.
  cancelCharge() {
    this.chargeFrames = 0;
    this.holdFrames = 0;
  }

  // The shots of one press: a single shot, or an array of them fanned evenly across the weapon's
  // spread (radians, the whole fan) when its count is above 1. A weapon's onFire hook may then
  // change the shots or add more.
  makeShots(dir, weapon) {
    if (weapon === null) {
      return this.makeShot(dir, weapon);
    }
    const shots = [];
    if (weapon.count <= 1) {
      shots.push(this.makeShot(dir, weapon));
    } else {
      for (let i = 0; i < weapon.count; i++) {
        const turn = weapon.spread * (i / (weapon.count - 1) - 0.5);
        const angle = Math.atan2(dir.y, dir.x) + turn;
        shots.push(this.makeShot(new p5.Vector(Math.cos(angle), Math.sin(angle)), weapon));
      }
    }
    if (weapon.onFire) {
      weapon.onFire(shots, this, dir, weapon);
    }
    if (shots.length === 1) {
      return shots[0];
    }
    return shots;
  }

  // A new shot from the player toward dir. The equipped ranged weapon decides its damage, speed,
  // element and picture. With none, the class shoots a plain bolt.
  makeShot(dir, weapon) {
    const Shot = weapon !== null && weapon.shotType === "drop" ? DropProjectile : Projectile;
    if (weapon !== null && weapon.scatter > 0) {
      const angle = Math.atan2(dir.y, dir.x) + weapon.scatter * (Math.random() - 0.5);
      dir = new p5.Vector(Math.cos(angle), Math.sin(angle));
    }
    const shot = new Shot(
      this.pos.x + this.length / 2,
      this.pos.y + this.width / 2,
      dir,
      weapon === null
        ? this.getDamage(PROJECTILE_DAMAGE, this.mageClass)
        : this.getDamage(weapon.damage, weapon.element),
      weapon === null ? PROJECTILE_SPEED : weapon.projectileSpeed
    );
    shot.element = weapon === null ? this.mageClass : weapon.element;
    shot.statusElement = this.statusElementFor(weapon, shot.element);
    shot.art = weapon === null ? null : weapon.art;
    shot.statusBonus = this.getStatusBonus(shot.statusElement);
    shot.favored = this.matchesClass(shot.statusElement);
    if (weapon !== null) {
      shot.knockback = weapon.knockback;
      shot.interrupts = weapon.interrupts !== false;
      shot.fireSound = weapon.fireSound;
      shot.range = weapon.range;
      shot.pierce = weapon.pierce;
      shot.lifeSteal = weapon.lifeSteal || 0;
      applyWeaponUpgrades(shot, weapon);
    }
    return shot;
  }

  // The element whose effect a hit of this weapon applies: the weapon's own element, whichever it is (the
  // player's own element builds up longer, see getStatusBonus). A weapon with no element takes the
  // player's when it has the Attuned upgrade, and otherwise applies nothing.
  statusElementFor(weapon, element) {
    if (element !== null && element !== undefined && Object.prototype.hasOwnProperty.call(STATUS_EFFECTS, element)) {
      return element;
    }
    return weapon !== null && weapon !== undefined && weapon.hasUpgrade("attuned") ? this.mageClass : null;
  }

  // The inventory can take a weapon away halfway through its swing or charge.
  forgetRemovedWeapons() {
    const melee = this.getMeleeWeapon();
    if (melee === null || melee.swing === null) {
      this.slashFrames = 0;
      this.swordCharge = 0;
      this.swordLatch = false;
      this.swingBuffer = 0;
    }
    if (this.getRangedWeapon() === null) {
      this.cancelCharge();
    }
  }
}

addPlayerMethods(PlayerWeaponsMethods);
