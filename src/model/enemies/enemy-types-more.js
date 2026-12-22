// The rest, from the Ballrog on: the Blockette, the Rackette, the shadow wizards, the Digger, Riley, the Mirror Sprite and the Mummy.
// A part of ENEMY_TYPES (enemy-types.js lists the fields and joins the parts in this order; the order
// matters: it is the order of ENEMY_TYPE_NAMES and of everything that loops over the types).
const ENEMY_TYPES_MORE = {
  Ballrog: {
    length: 60,
    width: 60,
    speed: 1.1,
    maxHealth: 8,
    knockbackTaken: 0,
    detectionRange: 600,
    contactDamage: 1,
    move: "spin",
    spinRate: 0.035, // radians per frame at normal speed (about 3 seconds a turn)
    spinBoost: 0.4,
    maxSpinLevel: 4,
    damageOnlyFrom: "wallSpikes",
    attack: { kind: "ballrogBurst", cooldown: 1, damage: 1, speed: 2.2, count: 10, spread: 36,
      color: [255, 120, 40] },
    lootTable: "elite",
    boss: true, // health bar, always spawns, never falls
    weakTo: ["Ice"],
    resists: ["Fire"],
    color: [200, 40, 40]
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

  // A boss. Nothing hurts it but its own blue orbs sent back with a sword swing. Cursed
  // (purple) orbs heal it if sent back, so they are for dodging. Later throws mix speeds and kinds.
  MirrorSprite: {
    length: 32,
    width: 32,
    speed: 0.8,
    maxHealth: 14,
    knockbackTaken: 0,
    detectionRange: 300,
    contactDamage: 1,
    move: "keepDistance",
    keepRange: 150,
    flies: true,
    attack: { kind: "shoot", cooldown: 170, damage: 1, speed: 1.6, windup: 50, recover: 20,
      reflect: { damage: 1, speed: 3.4, heal: 1 }, color: [255, 220, 120] },
    phases: [
      {
        // Two orbs at different speeds, so they arrive apart, and now and then a cursed one.
        below: 0.7,
        attack: {
          kind: "shoot",
          cooldown: 150,
          damage: 1,
          speed: 1.6,
          volleys: [
            { count: 1, spread: 0 },
            { count: 2, spread: 40, speeds: [1.4, 2.4] },
            { count: 1, spread: 0, kinds: ["cursed"] }
          ],
          windup: 50,
          recover: 20,
          reflect: { damage: 1, speed: 3.4, heal: 1 },
          color: [255, 220, 120]
        }
      },
      {
        // Blue and cursed mixed in the same throw, and one fast single.
        below: 0.35,
        attack: {
          kind: "shoot",
          cooldown: 135,
          damage: 1,
          speed: 1.8,
          volleys: [
            { count: 2, spread: 36, kinds: ["blue", "cursed"], speeds: [2, 1.5] },
            { count: 3, spread: 30, kinds: ["blue", "cursed", "blue"], speeds: [1.6, 1.6, 2.2] },
            { count: 1, spread: 0, speeds: [2.6] }
          ],
          windup: 45,
          recover: 20,
          reflect: { damage: 1, speed: 3.4, heal: 1 },
          color: [255, 220, 120]
        }
      }
    ],
    lootTable: "boss",
    boss: true,
    reflectOnly: true,
    weakTo: ["Mind"],
    resists: ["Ice"],
    color: [190, 220, 255]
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
