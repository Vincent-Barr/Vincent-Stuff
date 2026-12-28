// What each kind of enemy looks like: sprite sheets, which cell of a sheet is which frame, and
// which frame to show. ENEMY_ART is keyed by enemy type name, like ENEMY_TYPES in
// model/enemies/enemy-types.js, which holds only stats and behavior. This file draws nothing, so
// Jasmine can load it. validateEnemyArt() and spec/enemy-contract.spec.js check a new entry.
// Load it after enemy-types.js.
//
// An entry is { sprite, projectile, zap, strike }. All are optional.
//   sprite      { frameTime, frames: [{ sheet, x, y }] } in 16x16 cells. Without one the enemy
//               is a square in the type's color. A frame may add w and h (pixels, default 16)
//               and ax (the art x that sits at the hitbox center, default w / 2). The sprite may
//               add scale (screen pixels per art pixel, default hitbox length / 16) and
//               states: { windup: [frames], attack: [frames], recover: [frames] } used while in
//               that state.
//               frozen is one frame shown while the enemy is frozen (type.freezes).
//               directions: { down, up, left, right } each { hop: [frames], attack: [frames] }
//               picks art by which side the player is on (no flipping). hop plays in the
//               "hop" and "bounce" states, and hop[0] is shown while resting.
//               walk: { down, up, left, right } each { still, cycle }, for enemies that walk
//               like the player does. still is the standing frame. While enemy.walkFrames is
//               above 0, cycle plays, one frame per frameTime. Facing is the side the enemy
//               looks (the player's side, or the way it walks for type.facing "travel"), and
//               the art is never flipped. A set may also have run (a cycle played instead of
//               cycle while the enemy is in the "run" state), act (one frame shown while it is
//               winding up, attacking or recovering, or a list of frames: a dig, see digFrame), or swing (a deflect pose). The sprite may add
//               runFrameTime (frames per run frame, default frameTime).
//               walkCycle: frames for art with only one view (a boss). They play while the
//               enemy is walking, and frames[0] is shown standing still. states still apply.
//               noFlip: true keeps a plain sprite from being mirrored when the enemy faces left.
//               aimFrames: a ring of frames chosen by the angle to the player.
//               A frame's ay is the art y that sits at the hitbox bottom (default h).
//   projectile  { frameTime, frames: [{ sheet, x, y, w, h }], symbolNames }, an animated picture for the
//               shots this type fires. Without it a shot is a square in the attack's color.
//               It may add rotate: true. Then frames face down and are turned to the direction
//               of flight, and diagonalFrames (also facing down and to the left) are used for
//               shots that fly diagonally.
//   zap         { frameTime, frames: [{ sheet, x, y, w, h }] }, for an enemy with a zap attack:
//               the bolt drawn while the bolt is out: over the enemy on three sides, and under it
//               when it faces up. The frames face down and are turned to whichever of the four
//               sides the enemy faces. They start at the enemy's hitbox edge and reach out as far
//               as the frame is tall. The type's attack.sideRaise and attack.verticalRaise move
//               them (and the damage box) up the screen.
//   strike      { frameTime, body: [frames], impact: [small, big] }, for an enemy with a strike
//               attack: the bolt from the sky is body frames stacked up from the spot, and the
//               impact frames are drawn on the spot (ax and ay, the art pixel that sits on the
//               spot, default the middle of the frame).

const ENEMY_ART = Object.freeze({
  Guardener: {
    sprite: {
      frameTime: 9,
      scale: 1,
      noFlip: true,
      frames: [guardenerWalkFrame(0, 0)],
      walkCycle: [
        guardenerWalkFrame(0, 0),
        guardenerWalkFrame(80, 0)
      ],
      states: {
        windup: [
          guardenerSlamFrame(0, 80, 80, 112)
        ],
        attack: [guardenerSlamFrame(80, 112, 80, 80)],
        recover: [guardenerSlamFrame(80, 112, 80, 80)]
      }
    }
  },
  Radish: {
    sprite: {
      frameTime: 6,
      frames: [
        { sheet: GUARDENER_SHEET, x: 0, y: 192, w: 16, h: 16 },
        { sheet: GUARDENER_SHEET, x: 16, y: 192, w: 16, h: 16 }
      ]
    }
  },
  MetalJelly: {
    sprite: {
      frameTime: 24,
      frames: [
        { sheet: JELLY_SHEET, x: 0, y: 240 },
        { sheet: JELLY_SHEET, x: 16, y: 240 }
      ],
      poundFrames: {
        hunch: { sheet: JELLY_SHEET, x: 0, y: 256 },
        air: { sheet: JELLY_SHEET, x: 16, y: 240 },
        slam: { sheet: JELLY_SHEET, x: 16, y: 256 }
      }
    }
  },
  HypnoJelly: {
    sprite: {
      frameTime: 20,
      frames: [
        { sheet: JELLY_SHEET, x: 0, y: 160 },
        { sheet: JELLY_SHEET, x: 16, y: 160 }
      ],
      hypnosisFrames: [0, 16, 32, 48].map((x) => ({ sheet: JELLY_SHEET, x: x, y: 176 }))
    },
    projectile: {
      frameTime: 1,
      frames: [0, 16, 32, 48, 64, 80].map((x) => ({
        sheet: JELLY_SHEET, x: x, y: 192, w: 16, h: 32
      }))
    }
  },
  SplashJelly: {
    sprite: {
      frameTime: 20,
      frames: [
        { sheet: JELLY_SHEET, x: 0, y: 96 },
        { sheet: JELLY_SHEET, x: 16, y: 96 }
      ],
      frozen: { sheet: JELLY_SHEET, x: 0, y: 112, w: 20, h: 16 }
    },
    // The icicle: a flat one for up, down, left and right, a slanted one (pointing down and right) for
    // the diagonals. Both are drawn turned to the way they fly.
    projectile: {
      rotate: true,
      straightBase: 0,
      diagonalBase: Math.PI / 4,
      frameTime: 1000,
      frames: [{ sheet: JELLY_SHEET, x: 0, y: 128 }],
      diagonalFrames: [{ sheet: JELLY_SHEET, x: 16, y: 128 }]
    }
  },
  Digger: {
    sprite: {
      frameTime: 14,
      scale: 1,
      frames: [diggerFrame(0, 0)],
      walk: diggerWalk()
    },
    projectile: {
      frameTime: 6, // the boulder rolls as it hops
      frames: [0, 1, 2, 3].map((i) => ({ sheet: DIGGER_SHEET, x: i * 16, y: 192, w: 16, h: 16 }))
    }
  },
  Rackette: {
    sprite: {
      frameTime: 12,
      scale: 1,
      frames: [{ sheet: RACKETTE_SHEET, x: 0, y: 0, w: 16, h: 32 }],
      walk: {
        down: racketteWalk(0, { y: 128, w: 16, h: 16 }),
        up: racketteWalk(1, { y: 144, w: 16, h: 16 }),
        right: racketteWalk(2, { y: 160, w: 32, h: 16, ax: 8 }),
        left: racketteWalk(3, { y: 176, w: 32, h: 16, ax: 24 })
      }
    }
  },
  Ballrog: {
    sprite: { frameTime: 1, scale: 1, noFlip: true, frames: [BALLROG_FRAMES[0]], spinFrames: BALLROG_FRAMES }
  },
  BrassWidow: { procedural: true }, // loaded by loadBrassWidowArt
  Jelly: {
    sprite: JELLY_SPRITE
  },
  BigJelly: {
    sprite: BIG_JELLY_SPRITE
  },
  Ghoul: {
    // 16x32 art on a 16x16 hitbox: his feet stand on the bottom of the hitbox and he rises above it.
    // He looks the way he walks. Red eyes, and a faster cycle, while he hunts.
    sprite: {
      frameTime: 12,
      runFrameTime: 7,
      scale: 1,
      frames: [ghoulFrame(0, 0)],
      walk: {
        down: ghoulWalk(0, 4),
        up: ghoulWalk(1, 5),
        right: ghoulWalk(2, 6),
        left: ghoulWalk(3, 7)
      }
    }
  },
  WrapArtist: {
    // 16x32 art on a 16x16 hitbox, like the Ghoul. Downed, it is drawn as a heap of its wraps.
    sprite: {
      frameTime: 14,
      scale: 1,
      frames: [wrapFrame(0, 0)],
      walk: { down: wrapWalk(0), up: wrapWalk(1), right: wrapWalk(2), left: wrapWalk(3) },
      downed: [wrapPile(0), wrapPile(1)]
    }
  },
  Riley: {
    // 16x32 art on a 16x16 hitbox, like the Ghoul. He raises his calculator while he winds up.
    sprite: {
      frameTime: 30,
      scale: 1,
      frames: [rileyFrame(0), rileyFrame(1)],
      states: { windup: [rileyFrame(2)], attack: [rileyFrame(2)] }
    },
    projectile: {
      frameTime: 8,
      frames: RILEY_SYMBOL_FRAMES,
      symbolNames: ENEMY_TYPES.Riley.attack.symbols
    }
  },
  Skeleton: {
    sprite: {
      frameTime: 10,
      frames: [skeletonFrame(0, 0)],
      walk: {
        down: skeletonWalk(0, [1, 0, 2, 0]),
        up: skeletonWalk(1, [1, 0, 2, 0]),
        right: skeletonWalk(2, [1, 0]),
        left: skeletonWalk(3, [1, 0])
      }
    },
    projectile: {
      frameTime: 8,
      frames: [
        { sheet: SKELETON_SHEET, x: 0, y: 64, w: 8, h: 8 },
        { sheet: SKELETON_SHEET, x: 8, y: 64, w: 8, h: 8 }
      ]
    }
  },
  Bat: {
    sprite: { frameTime: 8, frames: [batFrame(0), batFrame(1)] }
  },
  BombBat: {
    sprite: { frameTime: 8, frames: [bombBatFrame(0), bombBatFrame(1)] }
  },
  PeeperJr: {
    // The eye turns to look at the player, like the Spark Bark's. Frame 0 looks at the viewer,
    // then the frames turn through left, to the back of the eye, and round through right.
    sprite: {
      frameTime: 8,
      frames: [peeperFrame(0)],
      aimFrames: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => peeperFrame(i))
    },
    projectile: {
      frameTime: 8,
      frames: [{ sheet: PEEPER_SHEET, x: 0, y: 32, w: 8, h: 8 }]
    }
  },
  Bouncer: {
    // Four directions, each with 2 hop frames and a sword frame, drawn at full size. Hop cells
    // are 32x32 with the feet on the bottom row. The sword frames are bigger, with the blade
    // reaching out the way he faces. A frame's ax and ay are the art pixel that sits at the
    // bottom center of the hitbox.
    sprite: {
      frameTime: 8,
      scale: 1,
      frames: bouncerHops(0),
      directions: {
        down: {
          hop: bouncerHops(0),
          attack: [{ sheet: BOUNCER_SHEET, x: 0, y: 130, w: 32, h: 46, ax: 17, ay: 28 }]
        },
        up: {
          hop: bouncerHops(32),
          // On the sheet the two swords meet tip to tip at rows 175 and 176: the forwards sword
          // hangs down from his hand, and the backwards sword points up from his hilt.
          attack: [{ sheet: BOUNCER_SHEET, x: 0, y: 176, w: 32, h: 48, ax: 17 }]
        },
        right: {
          hop: bouncerHops(64),
          attack: [{ sheet: BOUNCER_SHEET, x: 0, y: 226, w: 48, h: 30, ax: 15 }]
        },
        left: {
          hop: bouncerHops(96),
          attack: [{ sheet: BOUNCER_SHEET, x: 0, y: 258, w: 42, h: 30, ax: 32 }]
        }
      }
    }
  },
  SparkBark: {
    // The Tracking Player row: 8 frames, each 16 wide and 32 tall, standing on the hitbox.
    // The trunk has one eye and each frame looks a different way. aimFrames goes from looking
    // at the viewer, through left to the back of the tree, then right (see aimFrameIndex).
    sprite: {
      frameTime: 8,
      frames: [sparkBarkFrame(0)],
      aimFrames: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => sparkBarkFrame(i))
    },
    projectile: {
      frameTime: 6,
      rotate: true,
      // Facing down, then facing down and to the left. Both are 16x16 cells.
      frames: [
        { sheet: SPARK_BARK_SHEET, x: 0, y: 64, w: 16, h: 16 },
        { sheet: SPARK_BARK_SHEET, x: 16, y: 64, w: 16, h: 16 }
      ],
      diagonalFrames: [
        { sheet: SPARK_BARK_SHEET, x: 32, y: 64, w: 16, h: 16 },
        { sheet: SPARK_BARK_SHEET, x: 48, y: 64, w: 16, h: 16 }
      ]
    }
  },
  DemonKnight: {
    // 64x64 on a 64x64 hitbox, drawn at full size. The planted walking poses move him forward;
    // the glowing frames charge his shots and also show his windup and slam from above.
    sprite: {
      frameTime: 8,
      scale: 1,
      noFlip: true,
      frames: [knightFrame(0, 0)],
      walkCycle: [0, 1, 2, 0, 0, 3, 4, 0].map((col) => knightFrame(col, 0)),
      states: {
        windup: [knightFrame(2, 1), knightFrame(3, 1), knightFrame(4, 1)],
        recover: [knightFrame(5, 1)]
      },
      poundFrames: {
        hunch: knightFrame(5, 1),
        air: knightFrame(0, 0),
        slam: knightFrame(5, 1)
      }
    },
    projectile: {
      frameTime: 8,
      frames: [{ sheet: DEMON_KNIGHT_SHEET, x: 0, y: 128, w: 16, h: 16 }]
    }
  },
  MossWyrm: {
    // The head (see wyrmHead). Every piece of the Wyrm is drawn at its own size.
    sprite: {
      frameTime: 8,
      scale: 1,
      noFlip: true,
      frames: [wyrmCells(0, 32, 48)[0]],
      heads: {
        down: wyrmCells(0, 32, 48),
        up: wyrmCells(48, 32, 48),
        right: wyrmCells(96, 48, 32),
        left: wyrmCells(128, 48, 32)
      }
    },
    // The body for type.segments. The view turns each piece to look along the body, and the tail is
    // turned round so its point trails.
    body: {
      frameTime: 14,
      // plain and spiky pieces take turns down the body
      segment: [0, 16].map((x) => ({ sheet: MOSS_WYRM_SHEET, x, y: 160, w: 16, h: 16 })),
      tail: [{ sheet: MOSS_WYRM_SHEET, x: 0, y: 180, w: 32, h: 24 }]
    },
    projectile: {
      frameTime: 5,
      frames: [0, 1, 2, 3].map((i) => ({ sheet: MOSS_WYRM_SHEET, x: i * 8, y: 208, w: 8, h: 8 }))
    }
  },
  Archmage: {
    // The green shadow wizard drawn twice as big, to fill the 64x64 hitbox.
    sprite: {
      frameTime: 16,
      scale: 2,
      frames: [{ sheet: WIZARD_SHEET, x: 0, y: 336, w: 32, h: 32 }],
      walk: wizardWalk(32, 32, 336, 464)
    },
    projectile: {
      frameTime: 6,
      rotate: true,
      frames: [{ sheet: WIZARD_SHEET, x: 0, y: 96, w: 16, h: 16 }],
      diagonalFrames: [{ sheet: WIZARD_SHEET, x: 0, y: 96, w: 16, h: 16 }]
    },
    strike: {
      frameTime: 3,
      body: [0, 1].map((i) => ({ sheet: WIZARD_SHEET, x: i * 16, y: 496, w: 16, h: 32 })),
      impact: [
        { sheet: WIZARD_SHEET, x: 0, y: 532, w: 32, h: 28, ax: 16, ay: 12 },
        { sheet: WIZARD_SHEET, x: 32, y: 532, w: 32, h: 28, ax: 16, ay: 14 }
      ]
    }
  },
  Blockette: {
    sprite: {
      frameTime: 12,
      frames: [{ sheet: BLOCKETTE_SHEET, x: 0, y: 0 }],
      walk: {
        down: blocketteWalk(0),
        up: blocketteWalk(1),
        right: blocketteWalk(2),
        left: blocketteWalk(3)
      }
    }
  },
  ShadowWizardPurple: {
    sprite: {
      frameTime: 14,
      scale: 1,
      frames: [{ sheet: WIZARD_SHEET, x: 0, y: 16, w: 16, h: 16 }],
      walk: wizardWalk(16, 16, 16, 80)
    },
    projectile: {
      frameTime: 6,
      rotate: true,
      // The bolt faces down. The shots only fly along the four sides, but a rotating shot needs
      // diagonal frames, so it gets the same picture.
      frames: [{ sheet: WIZARD_SHEET, x: 0, y: 96, w: 16, h: 16 }],
      diagonalFrames: [{ sheet: WIZARD_SHEET, x: 0, y: 96, w: 16, h: 16 }]
    }
  },
  ShadowWizardYellow: {
    sprite: {
      frameTime: 14,
      scale: 1,
      frames: [{ sheet: WIZARD_SHEET, x: 0, y: 128, w: 16, h: 32 }],
      walk: wizardWalk(16, 32, 128, 256)
    },
    zap: {
      frameTime: 2,
      frames: [0, 1, 2, 3].map((i) => ({ sheet: WIZARD_SHEET, x: i * 16, y: 288, w: 16, h: 32 }))
    }
  },
  Duplicannon: {
    // Drawn in two layers (see duplicannonLayers). The bottom of the cell sits on the bottom of the hitbox.
    sprite: {
      frameTime: 24,
      scale: 1,
      noFlip: true,
      frames: [duplicannonCells(0)[0]],
      mirror: duplicannonCells(0),
      ring: duplicannonCells(1)
    },
    orbs: { pink: duplicannonOrb(128), purple: duplicannonOrb(160) }
  },
  ShadowWizardGreen: {
    sprite: {
      frameTime: 16,
      scale: 1,
      frames: [{ sheet: WIZARD_SHEET, x: 0, y: 336, w: 32, h: 32 }],
      walk: wizardWalk(32, 32, 336, 464)
    },
    strike: {
      frameTime: 3,
      // The two body frames join end to end, so they stack into a bolt as tall as it needs to be.
      body: [0, 1].map((i) => ({ sheet: WIZARD_SHEET, x: i * 16, y: 496, w: 16, h: 32 })),
      impact: [
        { sheet: WIZARD_SHEET, x: 0, y: 532, w: 32, h: 28, ax: 16, ay: 12 },
        { sheet: WIZARD_SHEET, x: 32, y: 532, w: 32, h: 28, ax: 16, ay: 14 }
      ]
    }
  }
});
