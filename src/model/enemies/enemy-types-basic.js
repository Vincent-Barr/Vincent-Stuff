// Every enemy that is not a boss. To add a boss, use enemy-types-bosses.js.
// A part of ENEMY_TYPES (enemy-types.js lists the fields and joins the parts in this order; the order
// matters: it is the order of ENEMY_TYPE_NAMES and of everything that loops over the types).
const ENEMY_TYPES_BASIC = {
  Jelly: {
    length: 16,
    width: 16,
    speed: 1,
    maxHealth: 14,
    rewardHealth: 6, // what its gold and Thrills are worked out from
    knockbackTaken: 1.25,
    detectionRange: 200,
    contactDamage: 1,
    move: "hop",
    hopRest: 40,
    hopFrames: 14,
    hopSpeed: 2.2,
    hopHeight: 10, // how high the hop lifts it, so it really hops (see height.js)
    height: 12, // short: a jumping player higher than this goes over it
    attack: null,
    boss: false,
    weakTo: ["Ice"],
    resists: ["Fire"],
    color: [220, 80, 80]
  },
  // Hops like a Jelly, then repeatedly sends slow rings that reverse controls for a while.
  HypnoJelly: {
    length: 16,
    width: 16,
    speed: 1,
    maxHealth: 14,
    rewardHealth: 6, // what its gold and Thrills are worked out from
    knockbackTaken: 1.25,
    detectionRange: 200,
    contactDamage: 1,
    move: "hop",
    hopRest: 40,
    hopFrames: 14,
    hopSpeed: 2.2,
    hopHeight: 10,
    height: 12,
    attack: {
      kind: "hypnosis",
      cooldown: 240,
      speed: 0.7,
      windup: 32,
      recover: 136,
      range: 84,
      reach: 22,
      duration: 240,
      interval: 40
    },
    boss: false,
    weakTo: ["Ice"],
    resists: ["Mind"],
    color: [230, 150, 200]
  },
  // A slow, armored Jelly that jumps high and pounds the ground near the player.
  MetalJelly: {
    length: 16,
    width: 16,
    speed: 0.6,
    maxHealth: 16,
    rewardHealth: 10, // what its gold and Thrills are worked out from
    knockbackTaken: 0,
    detectionRange: 200,
    contactDamage: 1,
    move: "hop",
    hopRest: 70,
    hopFrames: 20,
    hopSpeed: 1.1,
    hopHeight: 6,
    height: 12,
    damageResist: 0.4,
    attack: {
      kind: "pound",
      cooldown: 200,
      damage: 2,
      windup: 40,
      air: 46,
      lock: 12,
      peak: 60,
      recover: 44,
      range: 100,
      size: 36
    },
    boss: false,
    weakTo: [],
    resists: [],
    color: [160, 160, 170]
  },
  // The Splash Jelly: an Ice hit freezes it solid. Hit it frozen, or push it into a wall, and it
  // shatters into eight icicles.
  SplashJelly: {
    length: 16,
    width: 16,
    speed: 1,
    maxHealth: 16,
    rewardHealth: 8, // what its gold and Thrills are worked out from
    knockbackTaken: 1.25,
    detectionRange: 200,
    contactDamage: 1,
    move: "hop",
    hopRest: 40,
    hopFrames: 14,
    hopSpeed: 2.2,
    hopHeight: 10,
    height: 12,
    attack: null,
    freezes: true,
    shatter: { damage: 1, speed: 2.4 },
    boss: false,
    weakTo: ["Fire"],
    resists: [],
    color: [60, 110, 230]
  },
  BigJelly: {
    length: 32,
    width: 32,
    speed: 0.7,
    maxHealth: 32,
    rewardHealth: 18, // what its gold and Thrills are worked out from
    knockbackTaken: 0.5,
    detectionRange: 200,
    contactDamage: 1,
    move: "hop",
    hopRest: 55,
    hopFrames: 16,
    hopSpeed: 1.4,
    hopHeight: 10,
    attack: null,
    splitOnDeath: { minion: "Jelly", count: 2 },
    boss: false,
    weakTo: ["Ice"],
    resists: ["Fire"],
    color: [220, 80, 80]
  },
  Ghoul: {
    length: 16,
    width: 16, // the art is 16x32, but he is tall rather than wide, so the hitbox stays 16x16
    speed: 0.75,
    maxHealth: 20,
    rewardHealth: 10, // what its gold and Thrills are worked out from
    knockbackTaken: 1,
    detectionRange: 160,
    contactDamage: 1,
    move: "wanderChase",
    wanderSpeed: 0.25,
    sightSpeed: 2.4, // faster than the player (2): once he has seen you, run or jump, don't stand and fight
    sightAccel: 0.5, // from 0.75 to a full charge in about four frames
    vision: "line",
    attack: null,
    boss: false,
    weakTo: ["Fire"],
    resists: ["Mind"],
    color: [90, 140, 90]
  },
  Skeleton: {
    length: 16,
    width: 16,
    speed: 0.6,
    maxHealth: 14,
    rewardHealth: 6, // what its gold and Thrills are worked out from
    knockbackTaken: 1.25,
    detectionRange: 260,
    contactDamage: 1,
    move: "keepDistance",
    keepRange: 110,
    attack: { kind: "shoot", cooldown: 110, damage: 1, speed: 2.5, windup: 18, lead: 0.5,
      color: [235, 235, 220] },
    boss: false,
    weakTo: ["Mind"],
    resists: ["Ice"],
    color: [235, 235, 220]
  },
  Bat: {
    length: 16,
    width: 16,
    speed: 1.4,
    maxHealth: 8,
    rewardHealth: 4, // what its gold and Thrills are worked out from
    knockbackTaken: 1.75,
    detectionRange: 220,
    contactDamage: 1,
    move: "erratic",
    flies: true,
    attack: null,
    boss: false,
    weakTo: ["Fire"],
    color: [140, 90, 60]
  },
  // Guardener's summoned radishes scurry aimlessly, without chasing the player.
  Radish: {
    length: 16,
    width: 16,
    speed: 1.7,
    maxHealth: 8,
    rewardHealth: 4, // what its gold and Thrills are worked out from
    knockbackTaken: 1.75,
    detectionRange: 240,
    contactDamage: 1,
    move: "radish",
    flies: true,
    attack: null,
    boss: false,
    weakTo: ["Mind"],
    resists: ["Ice"],
    color: [240, 170, 70]
  },
  // A slower Bat with a fuse. Once it spots the player it flies in, slows to a stop and explodes.
  // It also explodes if killed.
  BombBat: {
    length: 16,
    width: 16,
    speed: 1,
    maxHealth: 8,
    rewardHealth: 4, // what its gold and Thrills are worked out from
    knockbackTaken: 1.75,
    detectionRange: 220,
    contactDamage: 1,
    move: "fuse",
    flies: true,
    explodes: true,
    chaseFrames: 150,
    slowFrames: 90,
    stopFrames: 45,
    attack: null,
    boss: false,
    weakTo: ["Fire"],
    color: [220, 60, 20]
  },
  PeeperJr: {
    length: 16,
    width: 16,
    speed: 0,
    maxHealth: 18,
    rewardHealth: 8, // what its gold and Thrills are worked out from
    knockbackTaken: 1,
    detectionRange: 280,
    contactDamage: 1,
    move: "none", // a turret that turns to track the player. It can be knocked back.
    attack: {
      kind: "shoot",
      cooldown: 150,
      damage: 1,
      speed: 2,
      count: 3,
      spread: 20,
      windup: 16,
      color: [200, 40, 50]
    },
    boss: false,
    weakTo: ["Ice"],
    resists: ["Mind"],
    color: [200, 40, 50]
  },
  Bouncer: {
    length: 32,
    width: 32,
    speed: 0.9, // it bounces after the player the whole time, along one axis at a time
    maxHealth: 32,
    rewardHealth: 10, // what its gold and Thrills are worked out from
    knockbackTaken: 0,
    detectionRange: 220,
    contactDamage: 1,
    move: "bounce",
    hopHeight: 8, // it bounces along, lifting off the ground and landing again
    bouncePeriod: 30,
    attack: { kind: "melee", cooldown: 34, damage: 1, reach: 34, windup: 8, recover: 12 },
    lootTable: "elite",
    boss: false,
    weakTo: ["Mind"],
    resists: ["Ice"],
    color: [90, 90, 200]
  },
  SparkBark: {
    length: 16,
    width: 16,
    speed: 0,
    maxHealth: 18,
    rewardHealth: 8, // what its gold and Thrills are worked out from
    knockbackTaken: 0,
    detectionRange: 240,
    contactDamage: 1,
    move: "none", // a turret
    // Once the player has stayed in sight for `stare` frames it fires one spark along the
    // nearest of the eight directions to the player.
    attack: { kind: "shoot", cooldown: 60, damage: 1, speed: 2.2, windup: 14, aimSteps: 8, stare: 90,
      color: [120, 220, 90] },
    boss: false,
    weakTo: ["Fire"],
    resists: ["Ice"],
    color: [120, 220, 90]
  },

  Blockette: {
    length: 16,
    width: 16,
    speed: 0.5,
    maxHealth: 18,
    rewardHealth: 8, // what its gold and Thrills are worked out from
    knockbackTaken: 0.5,
    detectionRange: 0, // it never notices the player: it just walks its route
    contactDamage: 1,
    move: "patrol",
    // Walks with a wall, pit or obstacle on its right hand, so it goes round the edge of the room
    // and round anything standing in it. A room template can give it a route instead.
    patrol: "follow",
    facing: "travel", // its shield is on the side it walks toward
    blocksFront: true,
    attack: null,
    boss: false,
    weakTo: ["Mind"],
    resists: ["Fire"],
    color: [60, 150, 60]
  },

  // A Blockette with a tennis racket in place of the shield: it knocks shots back at the player
  // from any side. A sword still gets through.
  Rackette: {
    length: 16,
    width: 16,
    speed: 0.5,
    maxHealth: 18,
    rewardHealth: 8, // what its gold and Thrills are worked out from
    knockbackTaken: 0.5,
    detectionRange: 0,
    contactDamage: 1,
    move: "patrol",
    patrol: "follow",
    facing: "travel",
    deflects: true,
    swingFrames: 18,
    attack: null,
    boss: false,
    weakTo: ["Mind"],
    resists: ["Fire"],
    color: [60, 170, 200]
  },

  // The Shadow Wizard Money Gang. None of them chase: they amble about and attack a player they see.
  ShadowWizardPurple: {
    length: 16,
    width: 16,
    speed: 0.4,
    maxHealth: 14,
    rewardHealth: 6, // what its gold and Thrills are worked out from
    knockbackTaken: 1,
    detectionRange: 200,
    contactDamage: 1,
    move: "wander",
    facing: "travel",
    // A magic bolt along whichever of the four directions the player is nearest to, but only once the
    // player is standing in that line (inLine), so it never fires and misses.
    attack: { kind: "shoot", cooldown: 110, damage: 1, speed: 2.4, windup: 20, recover: 12, aimSteps: 4,
      inLine: true, color: [150, 110, 255] },
    boss: false,
    weakTo: ["Fire"],
    resists: ["Mind"],
    color: [90, 60, 200]
  },
  // The Digger: wanders like a Shadow Wizard, and when it sees the player it winds up and shovels a
  // boulder at them. The boulder hops along the floor and breaks on a wall or in a pit.
  Digger: {
    length: 16,
    width: 16,
    speed: 0.4,
    maxHealth: 24,
    rewardHealth: 16, // what its gold and Thrills are worked out from
    knockbackTaken: 0.75,
    detectionRange: 200,
    contactDamage: 1,
    move: "wander",
    facing: "travel",
    attack: { kind: "shoot", cooldown: 170, damage: 1, speed: 1.6, windup: 54, recover: 24,
      projectile: "boulder", color: [150, 100, 50] },
    boss: false,
    weakTo: ["Mind"],
    resists: ["Fire"],
    color: [150, 100, 50]
  },
  ShadowWizardYellow: {
    length: 16,
    width: 16, // the art is 16x32, but the hitbox stays 16x16
    speed: 0.4,
    maxHealth: 18,
    rewardHealth: 8, // what its gold and Thrills are worked out from
    knockbackTaken: 1,
    detectionRange: 56, // only close up
    contactDamage: 1,
    move: "wander",
    facing: "travel",
    // Short range lightning toward the nearest of the four sides. It reaches 40 pixels from the
    // wizard's middle, which is 32 pixels past its hitbox, the length of the lightning art.
    // sideRaise lifts it 4 pixels when it points left or right, and verticalRaise lifts it 4 pixels
    // when it points up or down, to come out of his hands. The picture and the damage box both move.
    // inLine: he only zaps a player who is already standing in one of his four bolts.
    attack: { kind: "zap", cooldown: 90, damage: 1, reach: 40, thickness: 16, windup: 24, active: 10, recover: 14,
      sideRaise: 4, verticalRaise: 4, inLine: true },
    boss: false,
    weakTo: ["Ice"],
    resists: ["Fire"],
    color: [250, 160, 60]
  },
  // Easter egg: our CS professor, for the room editor only (editorOnly). He paces about with his
  // calculator and fires two math and computer science symbols at a time (attack.symbols).
  Riley: {
    length: 16,
    width: 16, // the art is 16x32, tall rather than wide, like the Ghoul
    speed: 0.5,
    maxHealth: 14,
    rewardHealth: 6, // what its gold and Thrills are worked out from
    knockbackTaken: 1,
    detectionRange: 240,
    contactDamage: 1,
    move: "keepDistance",
    keepRange: 100,
    attack: { kind: "shoot", cooldown: 130, damage: 1, speed: 2.2, count: 2, spread: 14, windup: 20,
      lead: 0.3, color: [250, 250, 240],
      symbols: ["integral", "sigma", "zeta", "epsilon", "pi", "delta", "infinity", "sqrt", "partial",
        "braces", "angles", "arrow", "bigO", "lambda", "xor", "null", "binary", "hash", "andand",
        "oror"] },
    editorOnly: true,
    boss: false,
    weakTo: ["Fire"], // paper burns
    resists: ["Mind"],
    color: [60, 130, 110]
  },
  ShadowWizardGreen: {
    length: 32,
    width: 32,
    speed: 0.3,
    maxHealth: 28,
    rewardHealth: 12, // what its gold and Thrills are worked out from
    knockbackTaken: 0.5,
    detectionRange: 220,
    contactDamage: 1,
    move: "wander",
    facing: "travel",
    // Raises its hands, then lightning lands on the spot the player is standing on. The spot is
    // marked for `delay` frames first, so the player can step away.
    attack: { kind: "strike", cooldown: 150, damage: 2, windup: 30, delay: 28, active: 12, size: 24, recover: 12 },
    lootTable: "elite",
    boss: false,
    weakTo: ["Mind"],
    resists: ["Ice"],
    color: [0, 160, 0]
  },
  // The Mummy (after Stardew Valley's): a slow shambler that does not die when its health runs out.
  // It collapses into a pile of bandages and gets back up a few seconds later with full health.
  // Only a sword blow on the pile finishes it, so shooting it from afar is not enough: you have to go in.
  Mummy: {
    length: 16,
    width: 16,
    speed: 0.7,
    maxHealth: 20,
    rewardHealth: 12, // what its gold and Thrills are worked out from
    knockbackTaken: 0.75,
    detectionRange: 220,
    contactDamage: 1,
    move: "chase",
    attack: null,
    boss: false,
    revives: { frames: 270, health: 1 },
    weakTo: ["Fire"],
    resists: ["Mind"],
    color: [205, 190, 150]
  }
};
