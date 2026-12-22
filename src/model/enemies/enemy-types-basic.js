// The everyday enemies: the jellies, the Ghoul, the Skeleton, the bats, the Radish, the Peeper, the Bouncer and the Spark Bark.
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
  }
};
