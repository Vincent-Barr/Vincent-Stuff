// Boss rooms. A dungeon picks its boss first (bossPool in dungeon-definitions.js), then one of these.
// Part of the pre-made room list: the legend and drawing rules are in ../room-templates.js.
// Load before ../room-templates.js, which joins every part into ROOM_TEMPLATES.
const ROOM_TEMPLATES_BOSS = [
  {
    name: "guardener-garden",
    role: "boss",
    decor: [
      { type: "torch", col: 8, row: 0 }, { type: "torch", col: 24, row: 0 },
      { type: "pebbles", col: 4, row: 2 }, { type: "crack", col: 22, row: 4 },
      { type: "crack", col: 15, row: 6 }, { type: "pebbles", col: 18, row: 7 },
      { type: "pebbles", col: 29, row: 8 }, { type: "pebbles", col: 2, row: 9 },
      { type: "crack", col: 9, row: 9 }, { type: "crack", col: 16, row: 9 },
      { type: "pebbles", col: 18, row: 9 }, { type: "crack", col: 3, row: 10 },
      { type: "crack", col: 11, row: 10 }, { type: "crack", col: 6, row: 11 },
      { type: "crack", col: 17, row: 12 }, { type: "crack", col: 29, row: 12 },
      { type: "crack", col: 24, row: 13 }, { type: "pebbles", col: 14, row: 14 }
    ],
    rows: [
      "###############++###############",
      "#..............................#",
      "#..............................#",
      "#..............................#",
      "#..............................#",
      "#...........V..................#",
      "#..............................#",
      "+..............................+",
      "+..............................+",
      "#..............................#",
      "#..............................#",
      "#..............................#",
      "#..............................#",
      "#..............................#",
      "#..............................#",
      "###############>>###############"
    ]
  },
  {
    name: "ballrog-den",
    role: "boss",
    // Ballrog's room: an open floor with spikes along stretches of every wall.
    wallSpikes: [
      { side: "N", from: 4, to: 9 }, { side: "N", from: 20, to: 25 },
      { side: "S", from: 4, to: 9 }, { side: "S", from: 20, to: 25 },
      { side: "W", from: 3, to: 6 }, { side: "W", from: 11, to: 14 },
      { side: "E", from: 3, to: 6 }, { side: "E", from: 11, to: 14 }
    ],
    decor: [
      { type: "torch", col: 7, row: 0 }, { type: "torch", col: 22, row: 0 },
      { type: "pebbles", col: 2, row: 1 }, { type: "crack", col: 25, row: 1 },
      { type: "pebbles", col: 23, row: 3 }, { type: "crack", col: 19, row: 7 },
      { type: "pebbles", col: 2, row: 9 }, { type: "crack", col: 5, row: 10 },
      { type: "crack", col: 7, row: 11 }, { type: "pebbles", col: 21, row: 11 },
      { type: "crack", col: 27, row: 11 }, { type: "pebbles", col: 10, row: 12 },
      { type: "pebbles", col: 1, row: 13 }, { type: "crack", col: 22, row: 13 },
      { type: "pebbles", col: 2, row: 14 }, { type: "pebbles", col: 12, row: 14 },
      { type: "crack", col: 2, row: 15 }, { type: "crack", col: 5, row: 15 },
      { type: "crack", col: 18, row: 15 }, { type: "pebbles", col: 25, row: 15 },
      { type: "pebbles", col: 27, row: 15 }, { type: "pebbles", col: 3, row: 16 },
      { type: "pebbles", col: 14, row: 16 }, { type: "crack", col: 18, row: 16 }
    ],
    rows: [
      "##############++##############",
      "#............................#",
      "#............................#",
      "#............................#",
      "#............................#",
      "#............................#",
      "#............................#",
      "#............................#",
      "+.............R..............+",
      "+............................+",
      "#............................#",
      "#............................#",
      "#............................#",
      "#............................#",
      "#............................#",
      "#............................#",
      "#............................#",
      "##############>>##############"
    ]
  },
  {
    name: "boss-brass-widow",
    role: "boss",
    // Open, unobstructed arena for the long cable and moving stomp.
    decor: [
      { type: "torch", col: 6, row: 0 }, { type: "torch", col: 19, row: 0 },
      { type: "pebbles", col: 3, row: 1 }, { type: "pebbles", col: 17, row: 1 },
      { type: "pebbles", col: 21, row: 2 }, { type: "crack", col: 5, row: 3 },
      { type: "crack", col: 7, row: 4 }, { type: "crack", col: 3, row: 6 },
      { type: "crack", col: 7, row: 6 }, { type: "pebbles", col: 14, row: 7 },
      { type: "pebbles", col: 23, row: 8 }, { type: "pebbles", col: 9, row: 12 },
      { type: "crack", col: 15, row: 12 }, { type: "pebbles", col: 22, row: 13 },
      { type: "crack", col: 17, row: 14 }
    ],
    rows: [
      "############++############",
      "#........................#",
      "#........................#",
      "#........................#",
      "#........................#",
      "#........................#",
      "#........................#",
      "+........................+",
      "+............U...........+",
      "#........................#",
      "#........................#",
      "#........................#",
      "#........................#",
      "#........................#",
      "#........................#",
      "#........................#",
      "############>>############",
    ]
  },
  {
    name: "boss-demon",
    role: "boss",
    // The Demon Knight. Keep a 5x5 tile area around D clear: its hitbox is 64x64.
    decor: [
      { type: "torch", col: 9, row: 0 }, { type: "torch", col: 27, row: 0 },
      { type: "pebbles", col: 32, row: 1 }, { type: "crack", col: 22, row: 3 },
      { type: "pebbles", col: 13, row: 4 }, { type: "pebbles", col: 22, row: 6 },
      { type: "crack", col: 27, row: 9 }, { type: "crack", col: 34, row: 10 },
      { type: "crack", col: 23, row: 11 }, { type: "crack", col: 2, row: 12 },
      { type: "crack", col: 33, row: 12 }, { type: "pebbles", col: 10, row: 14 },
      { type: "pebbles", col: 11, row: 14 }, { type: "crack", col: 5, row: 16 },
      { type: "crack", col: 8, row: 16 }, { type: "pebbles", col: 11, row: 16 },
      { type: "crack", col: 22, row: 16 }, { type: "pebbles", col: 14, row: 17 },
      { type: "crack", col: 33, row: 18 }
    ],
    rows: [
      "#################++#################",
      "#..................................#",
      "#..................................#",
      "#..................................#",
      "#.....xx....................xx.....#",
      "#.....xx....................xx.....#",
      "#..................................#",
      "#..................................#",
      "#..................................#",
      "+..................................>",
      "+.................D................>",
      "#..................................#",
      "#..................................#",
      "#..................................#",
      "#..................................#",
      "#.....xx....................xx.....#",
      "#.....xx....................xx.....#",
      "#..................................#",
      "#..................................#",
      "#..................................#",
      "#################++#################"
    ]
  },
  {
    name: "boss-pits",
    role: "boss",
    // The Demon Knight with bats, and pits in the corners.
    decor: [
      { type: "torch", col: 8, row: 0 }, { type: "torch", col: 24, row: 0 },
      { type: "crack", col: 17, row: 2 }, { type: "crack", col: 18, row: 2 },
      { type: "crack", col: 1, row: 6 }, { type: "pebbles", col: 9, row: 6 },
      { type: "crack", col: 11, row: 6 }, { type: "pebbles", col: 1, row: 7 },
      { type: "pebbles", col: 12, row: 7 }, { type: "pebbles", col: 25, row: 7 },
      { type: "crack", col: 13, row: 8 }, { type: "pebbles", col: 18, row: 8 },
      { type: "crack", col: 9, row: 12 }, { type: "pebbles", col: 30, row: 12 },
      { type: "crack", col: 20, row: 13 }, { type: "crack", col: 16, row: 15 },
      { type: "crack", col: 22, row: 15 }, { type: "pebbles", col: 12, row: 17 },
      { type: "crack", col: 25, row: 17 }
    ],
    rows: [
      "##############++################",
      "#..............................#",
      "#..............................#",
      "#..............................#",
      "#....oo..................oo....#",
      "#....oo..................oo....#",
      "#..............................#",
      "#..............................#",
      "+..............................+",
      "+.......B.......D......B.......+",
      "#..............................#",
      "#..............................#",
      "#..............................#",
      "#....oo..................oo....#",
      "#....oo..................oo....#",
      "#..............................#",
      "#..............................#",
      "#..............................#",
      "##############>>################"
    ]
  },
  {
    name: "boss-wyrm",
    role: "boss",
    mapColor: [140, 225, 60], // the Moss Wyrm's room is green on the dungeon map, not the usual red
    // The Moss Wyrm alone. It flies, so the moss pits do not slow it, but the player has to walk
    // round them. Keep a 5x5 tile area around g clear: its head is 48x36 and the body trails behind.
    decor: [
      { type: "torch", col: 8, row: 0 }, { type: "torch", col: 24, row: 0 },
      { type: "crack", col: 8, row: 1 }, { type: "pebbles", col: 21, row: 1 },
      { type: "pebbles", col: 18, row: 2 }, { type: "pebbles", col: 12, row: 3 },
      { type: "crack", col: 21, row: 4 }, { type: "crack", col: 4, row: 6 },
      { type: "crack", col: 20, row: 8 }, { type: "pebbles", col: 22, row: 8 },
      { type: "pebbles", col: 8, row: 11 }, { type: "crack", col: 13, row: 13 },
      { type: "crack", col: 14, row: 14 }, { type: "pebbles", col: 8, row: 17 },
      { type: "pebbles", col: 25, row: 17 }, { type: "crack", col: 27, row: 17 }
    ],
    rows: [
      "##############++################",
      "#..............................#",
      "#..............................#",
      "#....ooooo............ooooo....#",
      "#....ooooo............ooooo....#",
      "#....ooooo............ooooo....#",
      "#..............................#",
      "#..............................#",
      "+..............................+",
      "+...............g..............+",
      "#..............................#",
      "#..............................#",
      "#..............................#",
      "#....ooooo............ooooo....#",
      "#....ooooo............ooooo....#",
      "#....ooooo............ooooo....#",
      "#..............................#",
      "#..............................#",
      "##############>>################"
    ]
  },
  {
    name: "boss-court",
    role: "boss",
    // The Demon Knight with Peeper Jr. turrets in the corners. Keep a 5x5 tile area around D clear.
    // The door to the next area is in the middle of the south wall.
    decor: [
      { type: "torch", col: 9, row: 0 }, { type: "torch", col: 27, row: 0 },
      { type: "pebbles", col: 25, row: 1 }, { type: "crack", col: 25, row: 2 },
      { type: "pebbles", col: 30, row: 2 }, { type: "crack", col: 1, row: 3 },
      { type: "pebbles", col: 28, row: 5 }, { type: "crack", col: 34, row: 7 },
      { type: "crack", col: 7, row: 8 }, { type: "pebbles", col: 8, row: 9 },
      { type: "crack", col: 15, row: 9 }, { type: "pebbles", col: 5, row: 13 },
      { type: "crack", col: 7, row: 14 }, { type: "pebbles", col: 1, row: 15 },
      { type: "pebbles", col: 32, row: 15 }, { type: "pebbles", col: 18, row: 16 },
      { type: "crack", col: 27, row: 16 }, { type: "crack", col: 12, row: 18 },
      { type: "crack", col: 13, row: 19 }
    ],
    rows: [
      "#################++#################",
      "#..................................#",
      "#..E............................E..#",
      "#..................................#",
      "#.......xx................xx.......#",
      "#.......xx................xx.......#",
      "#..................................#",
      "#..................................#",
      "#..................................#",
      "+..................................#",
      "+.................D................#",
      "#..................................#",
      "#..................................#",
      "#..................................#",
      "#.......xx................xx.......#",
      "#.......xx................xx.......#",
      "#..................................#",
      "#..................................#",
      "#..E............................E..#",
      "#..................................#",
      "#################>>#################"
    ]
  },
  {
    name: "mirror-hall",
    role: "boss",
    // The Mirror Sprite (s, 32x32: keep a 3x3 tile area around it clear). The four pillars stop its
    // orbs, so they are cover. Doors on every wall, shut until it is dead.
    decor: [
      { type: "torch", col: 8, row: 0 }, { type: "torch", col: 23, row: 0 },
      { type: "crack", col: 5, row: 1 }, { type: "pebbles", col: 4, row: 2 },
      { type: "pebbles", col: 19, row: 4 }, { type: "pebbles", col: 28, row: 5 },
      { type: "crack", col: 22, row: 7 }, { type: "crack", col: 20, row: 8 },
      { type: "crack", col: 16, row: 9 }, { type: "crack", col: 20, row: 9 },
      { type: "crack", col: 12, row: 10 }, { type: "pebbles", col: 12, row: 12 },
      { type: "pebbles", col: 22, row: 12 }, { type: "pebbles", col: 16, row: 14 },
      { type: "crack", col: 25, row: 15 }, { type: "pebbles", col: 21, row: 16 },
      { type: "pebbles", col: 17, row: 17 }
    ],
    rows: [
      "##############++###############",
      "#.............................#",
      "#.............................#",
      "#.............................#",
      "#..............s..............#",
      "#.............................#",
      "#.....xx...............xx.....#",
      "#.....xx...............xx.....#",
      "+.............................+",
      "+.............................+",
      "#.............................#",
      "#.....xx...............xx.....#",
      "#.....xx...............xx.....#",
      "#.............................#",
      "#.............................#",
      "#.............................#",
      "#.............................#",
      "#.............................#",
      "##############>>###############"
    ]
  },
];
