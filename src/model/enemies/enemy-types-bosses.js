// Every boss (boss: true).
// A part of ENEMY_TYPES (enemy-types.js lists the fields and joins the parts in this order; the order
// matters: it is the order of ENEMY_TYPE_NAMES and of everything that loops over the types).
const ENEMY_TYPES_BOSSES = {
  BrassWidow: {
    length: 32, width: 32, speed: 98 / 60, maxHealth: 64, knockbackTaken: 0,
    detectionRange: 400, contactDamage: 0, move: "chase", attack: null,
    boss: true, multipart: true, lootTable: "boss", element: "Fire", immuneToFireTraps: true,
    color: [162, 128, 41]
  },
  DemonKnight: {
    length: 64,
    width: 64,
    speed: 1,
    maxHealth: 80,
    knockbackTaken: 0,
    detectionRange: 400,
    contactDamage: 2,
    move: "stomp",
    stompFrames: 24,
    stompRest: 8,
    // Now and then it stops, charges up, and fires one shot at the player.
    attack: { kind: "shoot", cooldown: 120, damage: 1, speed: 3, windup: 20, recover: 10, lead: 0.5,
      // A pound after every 2 shots, so a third of his attacks.
      slam: { kind: "pound", cooldown: 120, damage: 2, windup: 36, air: 48, lock: 20, peak: 56,
        recover: 24, range: 260, size: 40, every: 2 },
      color: [200, 60, 220] },
    phases: [
      {
        below: 0.5,
        speed: 1.6,
        // Second phase: a spread of three shots, then a spread of two, and round again.
        attack: {
          kind: "shoot",
          cooldown: 75,
          damage: 1,
          speed: 3.5,
          volleys: [
            { count: 3, spread: 20 },
            { count: 2, spread: 20 }
          ],
          windup: 14,
          recover: 10,
          lead: 0.5,
          color: [255, 120, 60],
          // Only after every 3 volleys, so a quarter of his attacks: shooting stays the main threat.
          slam: { kind: "pound", cooldown: 75, damage: 2, windup: 28, air: 40, lock: 18, peak: 56,
            recover: 18, range: 260, size: 40, every: 3 }
        }
      }
    ],
    lootTable: "boss",
    boss: true,
    element: "Fire",
    color: [150, 30, 160]
  },

  // Moss Wyrm: a Dungeon 1 boss (#17), only ever in the last room. A fast flying serpent that weaves over pits and
  // rams you: it has no shots, so touching it is what hurts. Its body is a chain of segments: cut
  // them off one by one (the head only takes a quarter of each hit until the body is gone) and it speeds up as it
  // shrinks. Every so often it sweeps straight across the room and off the map, then curves back for another
  // pass; below half health the passes come faster.
  MossWyrm: {
    length: 32,
    width: 32, // the head: the body trails behind it
    speed: 1.6,
    maxHealth: 90, // 16 segments of 4 health, then a head with 26
    knockbackTaken: 0,
    segments: { count: 16, size: 16, tailSize: 16, spacing: 14, health: 4, headArmor: 0.25, speedup: 0.03 },
    detectionRange: 420,
    contactDamage: 1,
    move: "serpent",
    flies: true,
    passesWalls: true, // it flies through walls and off the edge of the map
    serpentTurn: 0.04, // radians it can turn per frame: a wide, swooping curve
    serpentChase: 150, // frames of cruising between random spots before each lunge along a lane
    serpentBoost: 1.8,
    // Every so often it stops, opens its jaws, and breathes a few fans of small fireballs.
    attack: { kind: "breath", cooldown: 330, damage: 1, speed: 2, windup: 45, volleys: 3, interval: 32,
      count: 5, spread: 18, recover: 30, color: [255, 120, 20] },
    phases: [
      {
        below: 0.5,
        speed: 2.1,
        serpentChase: 90,
        attack: { kind: "breath", cooldown: 270, damage: 1, speed: 2.3, windup: 40, volleys: 4, interval: 26,
          count: 5, spread: 18, recover: 25, color: [255, 120, 20] }
      }
    ],
    lootTable: "boss",
    boss: true,
    element: "Plant",
    color: [70, 150, 80]
  },

  // The final boss, fought in the final room (final-room.js). It gets faster and meaner each
  // phase: aimed spreads and a lightning strike on the player's spot, then rings with a gap on the
  // line to the player plus bats, then a faster, denser ring, more lightning and skeletons. Its
  // minions are capped (summon.max) so the room never floods.
  Archmage: {
    length: 64,
    width: 64,
    speed: 0.8,
    maxHealth: 260,
    knockbackTaken: 0,
    detectionRange: 500,
    contactDamage: 1,
    move: "chase",
    attack: { kind: "shoot", cooldown: 130, damage: 1, speed: 2.6, windup: 30, recover: 10, lead: 0.4,
      count: 3, spread: 18, strikes: { count: 1, delay: 60, active: 12, size: 32 },
      color: [120, 200, 255] },
    phases: [
      {
        below: 0.66,
        speed: 0.9,
        attack: {
          kind: "shoot", cooldown: 115, damage: 1, speed: 2.2, windup: 26, recover: 10, lead: 0.4,
          // A ring with a two-shot opening on the line to the player, then a wide spread.
          volleys: [{ count: 16, spread: 22.5, gap: 3 }, { count: 5, spread: 14 }],
          summon: { minion: "Bat", count: 1, max: 3, every: 2 },
          strikes: { count: 1, delay: 55, active: 12, size: 32 },
          color: [255, 200, 80]
        }
      },
      {
        below: 0.33,
        speed: 1.1,
        attack: {
          kind: "shoot", cooldown: 90, damage: 1, speed: 2.5, windup: 22, recover: 8, lead: 0.3,
          // A denser ring with a narrow opening, then a quick aimed spread, over and over.
          volleys: [{ count: 18, spread: 20, gap: 3 }, { count: 3, spread: 20 }],
          summon: { minion: "Skeleton", count: 1, max: 3, every: 3 },
          strikes: { count: 2, delay: 50, active: 12, size: 32 },
          color: [255, 80, 80]
        }
      }
    ],
    lootTable: "boss",
    boss: true,
    element: "Mind",
    color: [60, 40, 140]
  },

  // Guardener walks in short steps, sends out a jumpable expanding wave, and summons radishes.
  // It is a heavy boss and cannot be knocked back.
  Guardener: {
    length: 64,
    width: 64,
    speed: 0.8,
    maxHealth: 48,
    knockbackTaken: 0,
    detectionRange: 500,
    contactDamage: 1,
    move: "guardener",
    guardenerStepFrames: 18,
    guardenerRestFrames: 24,
    attack: {
      kind: "guardenerSlam",
      cooldown: 180,
      damage: 1,
      windup: 54,
      recover: 28,
      summon: {
        minion: "Radish",
        count: 3,
        max: 6,
        every: 1,
        spawnAnywhere: true,
        spawnEffect: false,
        dropHeight: 480
      },
      color: [248, 184, 0]
    },
    lootTable: "elite",
    boss: true,
    element: "Plant",
    color: [248, 184, 0]
  },

  // One of the bosses a dungeon can end in. He spins in place until the player launches him; only wall
  // spikes can hurt him.,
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
    element: "Fire",
    color: [200, 40, 40]
  },

  // A boss with a pink side and a purple side, which turns over every few throws. Every throw has
  // orbs of both colors. Nothing hurts it but an orb of the color it is showing, sent back with a sword
  // swing. Sending back the other color heals it.
  Duplicannon: {
    length: 32,
    width: 32,
    speed: 0.8,
    maxHealth: 14,
    knockbackTaken: 0,
    detectionRange: 300,
    contactDamage: 1,
    move: "blink", // it hangs in place, then teleports somewhere else
    blinkEvery: 80, // frames it stays put between teleports
    flies: true,
    flips: { min: 1, max: 3, frames: 32 }, // throws between flips, and how long a flip takes to show
    attack: { kind: "shoot", cooldown: 170, damage: 1, speed: 1.6, windup: 50, recover: 20,
      volleys: [{ count: 2, spread: 30, speeds: [1.4, 2] }],
      reflect: { damage: 1, speed: 3.4, heal: 1 }, color: [255, 220, 120] },
    phases: [
      {
        below: 0.7,
        attack: {
          kind: "shoot",
          cooldown: 150,
          damage: 1,
          speed: 1.6,
          volleys: [
            { count: 2, spread: 36, speeds: [1.4, 2.4] },
            { count: 3, spread: 30, speeds: [1.6, 2.2, 1.6] }
          ],
          windup: 50,
          recover: 20,
          reflect: { damage: 1, speed: 3.4, heal: 1 },
          color: [255, 220, 120]
        }
      },
      {
        below: 0.35,
        attack: {
          kind: "shoot",
          cooldown: 135,
          damage: 1,
          speed: 1.8,
          volleys: [
            { count: 3, spread: 30, speeds: [1.6, 2, 2.4] },
            { count: 4, spread: 30, speeds: [2, 1.5, 2.4, 1.7] },
            { count: 2, spread: 24, speeds: [2.6, 1.8] }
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
    element: "Mind",
    color: [190, 220, 255]
  }
};
