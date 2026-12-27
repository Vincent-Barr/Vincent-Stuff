// Enemy model. No p5 drawing calls, so Jasmine can test it without a canvas.
// What each type is (stats, behaviors, art) lives in enemy-types.js.

const ENEMY_DAMAGE_COOLDOWN = 30; // frames at 60 fps
const ENEMY_HURT_FRAMES = 6; // how long the hit flash lasts
const ENEMY_PHASE_FLASH_FRAMES = 30; // how long the boss bar flashes after a phase change
const ENEMY_SWING_FRAMES = 10; // how long a melee swing can hit
const FROZEN_FRAMES = 300; // how long an Ice hit keeps a freezing enemy frozen
const FROZEN_SLIDE_SPEED = 2.6; // pixels per frame a frozen enemy slides once pushed
const ICICLE_RANGE = 160; // pixels an icicle flies before it melts
const ENEMY_KNOCKBACK_SPEED = 3; // pixels per frame at the start of a shove
const ENEMY_KNOCKBACK_FRAMES = 8;
const STUN_BOSS_FRACTION = 0.4; // a boss stays stunned this fraction as long as anything else
const ENEMY_KNOCKBACK_DECAY = 0.8; // the shove keeps this much of its speed each frame
const ENEMY_SPAWN_FRAMES = 30; // harmless while the spawn-in ring plays
const ENEMY_ALERT_FRAMES = 90; // how long an enemy keeps hunting the last place it saw the player
const ENEMY_SEPARATION_FRACTION = 0.8; // enemies push apart when closer than this share of their size
const ENEMY_SEPARATION_SPEED = 0.6; // most pixels per frame an enemy gives way to a neighbor
const ENEMY_REPLAN_FRAMES = 20; // how often a walking enemy rebuilds its tile route
const ENEMY_WAKE_FRAMES = 60; // after the player walks in, enemies hold still and harmless this long
const ENEMY_LINE_ALERT_FRAMES = 360; // a line-of-sight hunter keeps running to the spot this long
const ENEMY_BLOCK_FRAMES = 8; // how long the shield flash lasts after a blocked hit
const ENEMY_BACK_COSINE = 0.5; // a weak spot on the back can be hit from within 60 degrees of straight behind
const ENEMY_FRONT_COSINE = Math.SQRT1_2; // a hit counts as head-on inside 45 degrees of the facing
const REVIVE_WAKE_FRAMES = 30; // how long a revived enemy stays still while it gets up
const SEGMENT_FOLLOW = 0.35; // share of the gap a body segment closes each frame, so the body flows
const SEGMENT_POP_FRAMES = 20; // how long the puff of a lost segment is shown
const SEGMENT_TRAIL_STEP = 1.5; // pixels the head must move before the trail remembers a new point
const SEGMENT_EPSILON = 0.000001; // health this small counts as none
const ENEMY_STOMP_ANIMATION_FRAME_TIME = 8; // Demon Knight's walk animation timing
const ENEMY_FACING_VECTORS = Object.freeze({
  down: [0, 1],
  up: [0, -1],
  left: [-1, 0],
  right: [1, 0]
});

// The body of a type with `segments`, stacked on the head's center until the head moves off.
function createSegments(type, center) {
  const config = type.segments;
  if (!config) {
    return [];
  }
  const segments = [];
  for (let i = 0; i < config.count; i++) {
    segments.push({ x: center.x, y: center.y, size: config.size, health: config.health,
      maxHealth: config.health, hurtTimer: 0 });
  }
  return segments;
}

class Enemy {
  // typeName is a key of ENEMY_TYPES. With no name it is a Jelly.
  constructor(x, y, typeName = "Jelly") {
    const type = ENEMY_TYPES[typeName];
    if (!type) {
      throw new Error("Unknown enemy type: " + typeName);
    }
    this.typeName = typeName;
    this.type = type; // read only, shared by every enemy of this type
    this.pos = new p5.Vector(x, y);
    this.length = type.length;
    this.width = type.width;
    this.speed = type.speed;
    this.maxHealth = type.maxHealth;
    this.health = type.maxHealth;
    this.detectionRange = type.detectionRange;
    this.contactDamage = type.contactDamage;
    this.frozenTimer = 0; // frames left frozen (only a type with freezes can be)
    this.burnTick = 0; // what the burn took last frame, for the run to show
    this.downedTimer = 0; // frames left collapsed (only a type with revives can be): see goDownIfRevives
    this.faceColor = this.type.flips ? "pink" : null; // which of its two sides is showing
    this.flippedAt = -Infinity; // the age it last flipped, for the turning animation
    this.flipIn = null; // throws left before the next flip
    this.slain = false; // true once a downed enemy was finished off, so it can never go down again
    this.slide = null; // the way a frozen enemy slides after a push, or null
    this.shattered = false; // true once it broke into icicles: the run throws them
    this.height = type.height === undefined ? DEFAULT_ENEMY_HEIGHT : type.height; // for the player's jump
    this.z = 0; // pixels off the ground while hopping or bouncing, set each update (see getAirHeight)
    this.vz = 0; // pixels per frame for pseudo-Z motion such as a falling Radish
    // Starts at zero so the enemy can damage the player on its first contact.
    this.damageCooldown = 0; // frames before this enemy may hurt the player again
    this.ramCooldown = 0; // frames before the player's outstretched sword can ram this enemy again
    this.recoverTimer = 0; // frames this enemy stays put, resting
    this.attackTimer = 0; // frames until the next shot or swing
    if (type.attack) {
      this.attackTimer = type.attack.cooldown;
    }
    this.age = 0; // frames alive, for behaviors that wobble
    this.hurtTimer = 0; // frames left of the hit flash
    this.blockTimer = 0; // frames left of the shield flash after a hit was blocked
    this.phaseFlashTimer = 0; // frames left of the phase change flash
    this.state = "idle"; // idle, windup, attack or recover. A move behavior sets it.
    this.stateTimer = 0; // frames left in this state
    this.memory = {}; // what the move and attack behaviors remember between frames, emptied by resetMoveState
    this.knockback = new p5.Vector(0, 0); // pixels per frame, shrinks as the shove fades
    this.knockbackTimer = 0;
    this.spawnTimer = 0; // createEnemy can raise this so the enemy fades in harmless
    this.wakeTimer = 0; // frames left of holding still after the player entered the room
    this.stunTimer = 0; // frames left of being stunned: no moving, attacking or hurting (see stun)
    this.walkFrames = 0; // frames spent walking, like the player's, 0 when standing still
    this.fell = false; // true if it died by falling into a pit
    this.facingLeft = false;
    this.facingDir = "down"; // "down", "up", "left" or "right", the side the player is on
    this.facingAngle = Math.PI / 2; // radians toward the player, 0 is right and y grows down
    this.spinAngle = 0; // which way a spinner's front points: 0 is down, a quarter turn is right
    this.spinLevel = 0; // how wound up a spinner is, 0 is normal speed
    this.spinVelocity = null; // the way a spinner is travelling
    this.spinMomentum = 0; // how much of a spinner's movement speed remains, from 0 to 1
    this.spinDecelerationTimer = 0; // frames left before a spinner stops after hitting a spike
    this.fuse = 0; // frames a Bomb Bat's fuse has burned, 0 until it is lit
    this.selfDestructed = false;
    this.swingHit = false; // true once the current swing has hurt the player
    this.alertTimer = 0; // frames left of hunting the last place the player was seen
    this.statuses = new StatusEffects(); // burn, slow and stun from elemental hits
    this.home = this.pos.copy(); // where it spawned, which a patrol route is measured from
    this.patrolPath = null; // this enemy's own patrol route, or null to use the type's
    this.patrolIndex = 0; // which stop of the route it is walking to
    this.lastKnown = null; // where the player was when last seen
    this.lastMoveName = null; // lets update() notice a phase swapping the move behavior
    this.route = null; // tiles still to walk, from findTilePath, or null when none is planned
    this.routeGoal = null; // the goal tile the route was planned for
    this.routeAge = 0; // frames since the route was planned
    this.rng = Math.random; // specs swap this out to control wandering
    // A type with `segments` has a body that trails the head (see type.segments in enemy-types.js).
    // Each segment is { x, y, size, health, maxHealth, hurtTimer }, x and y its center. They are
    // listed from the one behind the head to the tail.
    this.segments = createSegments(type, this.getCenter());
    this.segmentsAtStart = this.segments.length;
    this.sizeSegments();
    this.trail = []; // where the head's center has been, newest first, for the body to follow
    this.segmentPops = []; // { x, y, size, age } puffs where segments came off, for the view
  }

  isDead() {
    return this.health <= 0 && !this.isDowned();
  }

  // True while an enemy with type.revives lies collapsed. It is not dead yet: it gets up when the
  // timer runs out, unless all of its kind are down together. Nothing can hurt it meanwhile.
  isDowned() {
    return this.downedTimer > 0;
  }

  // An enemy with type.revives that has run out of health collapses instead of dying.
  goDownIfRevives() {
    if (!this.type.revives || this.health > 0 || this.isDowned() || this.slain) {
      return;
    }
    this.downedTimer = this.type.revives.frames;
    this.health = 0;
    this.statuses = new StatusEffects(); // no burn keeps ticking on a pile of bandages
    this.burnTick = 0; // and the run must not keep showing the last tick's number every frame
    this.knockbackTimer = 0;
    this.hitStunTimer = 0;
    this.stunTimer = 0;
    this.recoverTimer = 0;
    this.slide = null;
    this.walkFrames = 0;
    this.resetMoveState();
    this.setState("idle", 0);
  }

  // Kills it outright, even a downed one (a debug kill, or the final boss taking its minions along).
  kill() {
    this.downedTimer = 0;
    this.slain = true;
    this.health = 0;
  }

  // A downed enemy gets back up with the share of its health that type.revives gives.
  revive() {
    this.downedTimer = 0;
    this.health = Math.max(1, Math.round(this.maxHealth * this.type.revives.health));
    this.hurtTimer = 0;
    this.startWakeDelay(REVIVE_WAKE_FRAMES);
  }

  // Called as a throw winds up: every few throws a two-sided enemy turns over first.
  countdownToFlip() {
    const flips = this.type.flips;
    if (!flips) {
      return;
    }
    const roll = () => flips.min + Math.floor(this.rng() * (flips.max - flips.min + 1));
    if (this.flipIn === null) {
      this.flipIn = roll();
    }
    if (--this.flipIn <= 0) {
      this.faceColor = this.faceColor === "pink" ? "purple" : "pink";
      this.flippedAt = this.age;
      this.flipIn = roll();
    }
  }

  // The active phase of the type, or null. The smallest matching below wins.
  getPhase() {
    const phases = this.type.phases;
    if (!phases) {
      return null;
    }
    const fraction = this.health / this.maxHealth;
    let active = null;
    for (const phase of phases) {
      if (fraction < phase.below && (!active || phase.below < active.below)) {
        active = phase;
      }
    }
    return active;
  }

  getMoveName() {
    const phase = this.getPhase();
    if (phase && phase.move) {
      return phase.move;
    }
    return this.type.move;
  }

  getAttack() {
    const phase = this.getPhase();
    if (phase && phase.attack) {
      return phase.attack;
    }
    return this.type.attack;
  }

  getSpeed() {
    let speed = this.speed;
    const phase = this.getPhase();
    if (phase && typeof phase.speed === "number") {
      speed = phase.speed;
    }
    return speed * this.getSegmentSpeedFactor() * this.statuses.getSpeedFactor();
  }

  // A segmented enemy gets faster the more of its body is gone (type.segments.speedup per segment).
  getSegmentSpeedFactor() {
    const config = this.type.segments;
    if (!config || !config.speedup) {
      return 1;
    }
    return 1 + config.speedup * (this.segmentsAtStart - this.segments.length);
  }

  justChangedPhase() {
    return this.phaseFlashTimer > 0;
  }

  setState(name, frames) {
    this.state = name;
    this.stateTimer = frames;
  }

  isSpawning() {
    return this.spawnTimer > 0;
  }

  // True during the pause after the player walks into the room. The enemy neither moves, attacks
  // nor hurts the player, so one standing by a door cannot hit the player the moment they arrive.
  isWaking() {
    return this.wakeTimer > 0;
  }

  // True while the enemy is stunned: it cannot move, attack or hurt anyone, though a hit still
  // damages and shoves it.
  isStunned() {
    return this.stunTimer > 0;
  }

  // Stuns the enemy for this many frames (a boss for STUN_BOSS_FRACTION of that), dropping whatever
  // attack or hop it was in the middle of. A longer stun is not cut short by a shorter one.
  stun(frames) {
    if (this.isDead() || frames <= 0) {
      return;
    }
    const length = Math.max(1, Math.round(frames * (this.type.boss ? STUN_BOSS_FRACTION : 1)));
    this.stunTimer = Math.max(this.stunTimer, length);
    this.recoverTimer = 0;
    this.resetMoveState();
  }

  // Starts the pause, and drops anything the enemy was in the middle of or hunting.
  startWakeDelay(frames = ENEMY_WAKE_FRAMES) {
    if (this.isDead()) {
      return;
    }
    this.wakeTimer = frames;
    this.knockbackTimer = 0;
    this.hitStunTimer = 0;
    this.recoverTimer = 0;
    this.alertTimer = 0;
    this.lastKnown = null;
    this.resetMoveState();
    if (ENEMY_MOVES[this.getMoveName()].spinWhileWaking) {
      this.spinVelocity = null;
      this.spinMomentum = 0;
      this.spinDecelerationTimer = 0;
      this.spinLevel = 0;
    }
  }

  // Puts the enemy back to idle and makes it forget what its behaviors were remembering. Used
  // when a phase swaps the move behavior mid-state.
  resetMoveState() {
    this.setState("idle", 0);
    this.swingHit = false;
    this.route = null;
    this.memory = {};
  }

  // True for hoppers and bouncers, which go straight at the player and ignore walls and sight.
  isDirectMover() {
    return ENEMY_MOVES[this.getMoveName()].direct === true;
  }

  // True while winding up an attack, or while its swing or aftermath plays out. Walkers stand
  // still for it, so the attack is telegraphed.
  isPlanted() {
    return (this.state === "windup" || this.state === "attack" || this.state === "recover"
      || this.state === "swing") && !this.isDirectMover();
  }

  // True for enemies that face the way they walk (type.facing) instead of turning to the player.
  facesTravel() {
    return this.type.facing === "travel";
  }
}

// The Enemy class is written in several files to keep each one short. A helper class in each of enemy-health.js,
// enemy-body.js, enemy-senses.js, enemy-update.js and enemy-attack.js holds some of the methods, and this copies them onto Enemy
// with their property descriptors intact (not enumerable, getters kept), so they behave as if written in the class.
function addEnemyMethods(helperClass) {
  for (const [name, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(helperClass.prototype))) {
    if (name !== "constructor") {
      Object.defineProperty(Enemy.prototype, name, descriptor);
    }
  }
}

function rectMiddle(rect) {
  return { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
}

// Drops dead enemies from the room and returns them, so loot or a boss exit can react once.
// Destroys a reviving enemy type once none of its kind in the room is left standing.
function finishDownedGroups(enemies) {
  const standing = new Set(enemies.filter((e) => !e.isDowned() && !e.isDead()).map((e) => e.typeName));
  for (const enemy of enemies) {
    if (enemy.isDowned() && !standing.has(enemy.typeName)) {
      enemy.kill();
    }
  }
}

function removeDeadEnemies(room) {
  finishDownedGroups(room.enemies);
  const dead = room.enemies.filter((enemy) => enemy.isDead());
  for (const enemy of dead) if (enemy.onRemoved) enemy.onRemoved();
  room.enemies = room.enemies.filter((enemy) => !enemy.isDead());
  return dead;
}

// Returns only the bosses from a list of dead enemies, like the one removeDeadEnemies returns.
function findDeadBosses(deadEnemies) {
  return deadEnemies.filter((enemy) => enemy.type.boss);
}
