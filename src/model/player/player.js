// Player model. No p5 drawing calls, so Jasmine can test it without a canvas.

const PLAYER_LENGTH = 16;
const PLAYER_WIDTH = 16;
const FIRE_COOLDOWN = 15; // frames between shots
const DEATH_SPIN_STEP = 6; // frames facing each way while the KO'd player spins
const DEATH_SPIN_FRAMES = DEATH_SPIN_STEP * 8; // two full turns
const DEATH_SIT_FRAMES = 60; // then sitting KO'd for a second, before the death screen
const DEATH_FRAMES = DEATH_SPIN_FRAMES + DEATH_SIT_FRAMES;
const PLAYER_KNOCKBACK_SPEED = 3.5; // pixels per frame at the start of a shove
const PLAYER_KNOCKBACK_FRAMES = 8; // the player cannot steer for this long after a hit
const PLAYER_KNOCKBACK_DECAY = 0.8; // the shove keeps this much of its speed each frame
const PLAYER_FALL_FRAMES = 40; // how long the fall into a pit lasts before the respawn
const PIT_FALL_DAMAGE = 1; // health lost by falling into a pit
const PLAYER_HURT_FRAMES = 20; // how long the hurt pose shows: the player and whoever hit them are stunned
// No more hits for this long after one lands: the hurt pose, then half a second to get away.
const PLAYER_IFRAMES = PLAYER_HURT_FRAMES + 30;
const MIN_HIT_DAMAGE = 0.5; // armor never takes a hit below this
const MELEE_BUFFER_FRAMES = 8; // a swing pressed this close to the end of one is remembered
const COMBO_WINDOW_FRAMES = 8; // how soon after a swing the next one still counts toward the combo
const COMBO_STEPS = 3;
const FINISHER_KNOCKBACK = 2; // the last swing of a combo shoves this many times as hard
const DASH_SPEED = 7; // pixels per frame
const DASH_FRAMES = 8;
const DASH_IFRAMES = 10;
const DASH_COOLDOWN = 90; // frames from the start of a dash to the next one
const DASH_TRAIL_FRAMES = 14; // how long each after-image of a dash takes to fade
const CLASS_DURATION_BONUS = 1.25; // a weapon of the player's own element builds its effect up for longer

class Player {
  // mageClass is "Fire", "Ice" or "Mind". It picks the starting weapons and the element whose effects last longer.
  // appearance is the look from the customization screen (see appearance.js). Cosmetic only.
  constructor(x, y, mageClass = null, modelName = "Tall", appearance = DEFAULT_APPEARANCE, profile = new Profile()) {
    this.pos = new p5.Vector(x, y);
    this.mageClass = mageClass;
    this.modelName = modelName;
    this.appearance = makeAppearance(appearance);
    this.length = PLAYER_LENGTH;
    this.width = PLAYER_WIDTH;
    this.blockedByNpcs = true; // the player cannot walk through townsfolk, see moveWithCollision
    this.profile = profile; // what carries over between runs: experience, hearts, skills (profile.js)
    this.inventory = new PlayerInventory(PLAYER_BAG_SIZE);
    giveStartingWeapons(this.inventory, mageClass);
    // No starting armor: every mage begins in street clothes.
    this._health = this.maxHealth;
    this.deathFrames = 0; // frames spent dead
    this.fireCooldown = 0; // frames until the player can fire again
    this.vel = new p5.Vector(0, 0); // pixels moved by the last walk step, for enemies that lead shots
    this.knockback = new p5.Vector(0, 0); // pixels per frame, shrinks as the shove fades
    this.knockbackTimer = 0; // frames of shove left
    this.fallFrames = 0; // frames spent falling into a pit, 0 when not falling
    this.swimming = false; // floating in water
    this.swimFrames = 0;
    this.splash = null; // where the player just broke the water's surface
    this.z = 0; // pixels above the ground while jumping (see height.js)
    this.vz = 0; // upward speed of the jump, in pixels per frame
    this.airFrames = 0; // frames since the jump began, for the jumping animation
    this.skillCooldowns = {}; // remaining cooldown frames, by skill id
    this.activeSkill = null; // the id of a skill with a duration that is going on now, or null
    this.skillTimer = 0; // frames left of the active skill
    this.skillRoom = null; // the room the active skill began in; it ends if the player leaves it
    this.skillEffectTimer = 0; // frames left of the burst the view draws for a skill just used
    this.skillEffectRadius = 0; // how far that burst reaches, in pixels
    this.basketballProjectile = null; // the basketball skill's ball, in the hands or bouncing
    this.ballHeld = false; // true while the ball is in the player's hands
    this.ballRoom = null; // the room the ball was thrown in; it is lost if the player leaves it
    this.drillLeap = false; // in the air after jumping out of the drill
    this.hoverZ = 0; // the height a spin jump twirls at
    this.dashTrail = []; // where the player has just dashed from: { x, y, z, facing, life }
    this.drillPhase = null; // while drilling: "burying", "under" or "surfacing" (the drill in skills.js)
    this.drillFrames = 0; // frames spent in that phase
    this.hypnoTimer = 0; // frames of reversed controls left
    this.moveIntent = new p5.Vector(0, 0); // where the walk keys point right now (the run sets it); a dash goes that way
    this.skillEffectKind = null; // which skill the burst is for: "flash" (null when none has been used)

    // Animation state. The view reads these to pick a sprite frame.
    this.facing = "down"; // "down", "up", "left" or "right"
    this.walkFrames = 0; // frames spent walking, 0 when standing still
    this.holding = false; // a fire key is held
    this.chargeFrames = 0; // frames of charge built up (only once the key has been held a while), 0 when not charging
    this.holdFrames = 0; // frames the fire key has been held since the shot it started
    this.shotLatch = false; // true once this key press has shot, until the key is let go
    this.chargeDir = null; // the way the player was last aiming while charging
    this.activeSlot = "projectile"; // the weapon that is out: "projectile" or "melee". Q swaps.
    this.slashFrames = 0; // which frame of a sword swing it is (1 and up), 0 when not swinging
    this.slashBox = null; // this swing's Hitbox, made when it first reaches out (see hitbox.js)
    this.comboStep = 0; // which swing of the combo this one is, 1 to 3
    this.comboTimer = 0; // frames left to chain the next swing onto it
    this.swingBuffer = 0; // frames a swing pressed during a swing is still remembered
    this.swingDir = null; // and the way it was aimed
    this.hurtFrames = 0; // frames of the hurt pose left, during which the player cannot act
    this.stunFrames = 0;
    this.stunSource = null;
    this.invulnFrames = 0; // frames left in which hits do nothing
    this.shrineBuff = null; // { kind, frames } while a shrine's boost lasts (dungeon-hazards.js)
    this.dashFrames = 0; // frames of dash left
    this.dashCooldown = 0; // frames until the player can dash again
    this.dashVel = new p5.Vector(0, 0); // pixels per frame while dashing
    this.thornsPending = false; // true after a hit with the Thorns upgrade, until update gives the enemies the element
    this.dashTouched = null; // the enemies this dash has already passed through (a Set while dashing), see applyDashElement
    this.burnBallAttack = false;
    this.flurryHeld = false; // a held attack was asked for this frame
    this.burnBallDashDuration = 0;
    this.burnBallCooldown = 0;
    this.slashKind = "slash"; // which attack slashFrames is counting
    this.spinStart = "down"; // the way the player faced when a spin began
    this.swordCharge = 0; // frames the attack key has been held after a swing, charging the spin
    this.swordLatch = false; // true once this key press has swung the sword, until it is let go
  }

  // Call once per frame. Counts the timers and animations down (death, dash, slash, fall, air) and
  // slides the player along a dash or a shove. Pass the room so those stop at walls and a pit can
  // be told from floor.
  update(room) {
    if (this.isDead() || this.isFalling()) this.clearStun();
    if (this.stunFrames > 0 && --this.stunFrames === 0) this.clearStun();
    this.updateSkill(room);
    this.applyThorns(room);
    if (this.isDead()) {
      this.deathFrames = Math.min(this.deathFrames + 1, DEATH_FRAMES);
      this.knockbackTimer = 0;
      this.slashFrames = 0;
      this.dashFrames = 0;
    }
    this.countDownTimers();
    this.updateDash(room);
    this.updateDashTrail();
    this.updateSlash();
    if (this.isFalling()) {
      this.fallFrames = Math.min(this.fallFrames + 1, PLAYER_FALL_FRAMES);
      this.knockbackTimer = 0;
    }
    this.updateKnockback(room);
    // What the player is standing over: the floor, or the top of a block.
    this.floorZ = room && room.groundUnder && !this.isDrilling() ? room.groundUnder(this.getFootBounds()) : 0;
    // walking down stairs keeps the feet on them instead of dropping from step to step
    if (this.airFrames === 0 && this.vz <= 0 && room?.onStairs?.(this.getFootBounds())) {
      this.z = this.floorZ;
    }
    this.z = Math.max(this.z, this.floorZ);
    if (room && room.pushOutOfBlocks && !this.isDrilling()) {
      room.pushOutOfBlocks(this);
    }
    this.updateHeight();
    this.fallIntoPit(room);
  }

  // One frame up or down. A spin jump holds its height, and an open cape falls like a feather.
  updateHeight() {
    if (this.activeSkill === "spinJump") {
      this.airFrames++;
      this.vz = 0;
      this.z = Math.max(this.floorZ, Math.min(this.hoverZ, this.z + SKILL_DEFS.spinJump.riseSpeed));
      return;
    }
    if (!this.isAirborne()) {
      this.airFrames = 0;
      this.drillLeap = false;
      return;
    }
    this.airFrames++;
    let landed = false;
    if (this.isCapeOpen()) {
      this.z -= SKILL_DEFS.capeJump.fallSpeed;
      this.vz = 0;
      landed = this.z <= this.floorZ;
      this.z = Math.max(this.z, this.floorZ);
    } else {
      landed = stepHeight(this, GRAVITY, this.floorZ);
    }
    if (landed) {
      this.airFrames = 0;
      this.drillLeap = false;
    }
  }

  // Leaves an after-image behind on every frame of a dash, and fades the old ones.
  updateDashTrail(dashing = this.dashFrames > 0) {
    for (const ghost of this.dashTrail) {
      ghost.life--;
    }
    this.dashTrail = this.dashTrail.filter((ghost) => ghost.life > 0);
    if (dashing && !this.isDead()) {
      this.dashTrail.push({ x: this.pos.x, y: this.pos.y, z: this.z, facing: this.facing,
        life: DASH_TRAIL_FRAMES });
    }
  }

  // The part of the hitbox that can hold the player up on a block: the middle of its lower half,
  // where the feet are drawn.
  getFootBounds() {
    const b = this.getBounds();
    return { x: b.x + b.w / 4, y: b.y + b.h / 2, w: b.w / 2, h: b.h / 2 };
  }

  // The cooldowns, the invulnerability and the shrine buff all count down one a frame.
  countDownTimers() {
    for (const timer of ["fireCooldown", "invulnFrames", "hurtFrames", "dashCooldown", "burnBallCooldown"]) {
      if (this[timer] > 0) {
        this[timer]--;
      }
    }
    if (this.shrineBuff !== null) {
      this.shrineBuff.frames--;
      if (this.shrineBuff.frames <= 0) {
        this.shrineBuff = null;
      }
    }
  }
}

// The Player class is written in several files to keep each one short. A helper class in each of player-weapons.js,
// player-melee.js, player-vitals.js, player-skills.js and player-movement.js holds some of the methods, and this copies them
// onto Player with their property descriptors intact (not enumerable, getters and setters kept), so they behave as if
// written in the class.
function addPlayerMethods(helperClass) {
  for (const [name, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(helperClass.prototype))) {
    if (name !== "constructor") {
      Object.defineProperty(Player.prototype, name, descriptor);
    }
  }
}
