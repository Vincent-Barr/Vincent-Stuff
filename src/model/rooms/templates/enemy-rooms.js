// Everyday rooms, most built around one kind of enemy (Jellies, Diggers, Wizards, Bouncers...).
// Part of the pre-made room list: the legend and drawing rules are in ../room-templates.js.
// Load before ../room-templates.js, which joins every part into ROOM_TEMPLATES.
const ROOM_TEMPLATES_ENEMY = [
  {
    name: "open-field",
    role: "normal",
    // Full-screen room with two doors on every wall.
    decor: [
      { type: "torch", col: 10, row: 0 }, { type: "torch", col: 31, row: 0 },
      { type: "pebbles", col: 23, row: 1 }, { type: "pebbles", col: 29, row: 1 },
      { type: "crack", col: 3, row: 2 }, { type: "crack", col: 4, row: 2 },
      { type: "crack", col: 16, row: 3 }, { type: "crack", col: 32, row: 3 },
      { type: "pebbles", col: 3, row: 4 }, { type: "pebbles", col: 8, row: 4 },
      { type: "pebbles", col: 16, row: 5 }, { type: "crack", col: 20, row: 6 },
      { type: "pebbles", col: 26, row: 6 }, { type: "crack", col: 30, row: 6 },
      { type: "crack", col: 35, row: 7 }, { type: "crack", col: 38, row: 7 },
      { type: "crack", col: 10, row: 9 }, { type: "pebbles", col: 38, row: 12 },
      { type: "crack", col: 38, row: 13 }, { type: "crack", col: 11, row: 16 },
      { type: "pebbles", col: 19, row: 16 }, { type: "pebbles", col: 2, row: 17 },
      { type: "crack", col: 21, row: 18 }, { type: "crack", col: 37, row: 19 },
      { type: "pebbles", col: 11, row: 21 }, { type: "crack", col: 3, row: 22 },
      { type: "pebbles", col: 16, row: 22 }
    ],
    rows: [
      "########++###################++#########",
      "#......................................#",
      "#......................................#",
      "#......................................#",
      "+......................................+",
      "+..................Z...................+",
      "#.....J...xx................xx...J.....#",
      "#.........xx................xx.........#",
      "#......................................#",
      "#......................................#",
      "#......................................#",
      "#..................xx..................#",
      "#....S.............xx.............S....#",
      "#..................xx..................#",
      "#......................................#",
      "#......................................#",
      "#......................................#",
      "#.........xx................xx.........#",
      "+.....J...xx................xx...J.....+",
      "+..................Z...................+",
      "#......................................#",
      "#......................................#",
      "#......................................#",
      "#......................................#",
      "########++###################++#########"
    ]
  },
  {
    name: "pillars",
    role: "normal",
    // Four pillars, bats and jellies. Two doors on the west wall.
    decor: [
      { type: "torch", col: 8, row: 0 }, { type: "torch", col: 24, row: 0 },
      { type: "pebbles", col: 22, row: 2 }, { type: "pebbles", col: 21, row: 4 },
      { type: "crack", col: 1, row: 6 }, { type: "pebbles", col: 17, row: 6 },
      { type: "pebbles", col: 20, row: 6 }, { type: "pebbles", col: 1, row: 7 },
      { type: "pebbles", col: 11, row: 7 }, { type: "pebbles", col: 2, row: 9 },
      { type: "crack", col: 2, row: 11 }, { type: "pebbles", col: 6, row: 12 },
      { type: "pebbles", col: 16, row: 13 }, { type: "pebbles", col: 18, row: 13 },
      { type: "crack", col: 3, row: 14 }, { type: "crack", col: 4, row: 14 },
      { type: "pebbles", col: 27, row: 14 }, { type: "crack", col: 13, row: 15 },
      { type: "pebbles", col: 18, row: 15 }, { type: "pebbles", col: 24, row: 16 }
    ],
    rows: [
      "##############++################",
      "#..............................#",
      "+..............................#",
      "+..............................#",
      "#.............B..B.............#",
      "#.......xx............xx.......#",
      "#.......xx............xx.......#",
      "#..............................#",
      "#..............................+",
      "#....J....................J....+",
      "#..............................#",
      "#..............................#",
      "#.......xx............xx.......#",
      "#.......xx............xx.......#",
      "+.............B..B.............#",
      "+..............................#",
      "#..............................#",
      "#..............................#",
      "##############++################"
    ]
  },
  {
    name: "pit-moat",
    role: "normal",
    // A big pit in the middle. Walk around it.
    decor: [
      { type: "torch", col: 8, row: 0 }, { type: "torch", col: 21, row: 0 },
      { type: "pebbles", col: 18, row: 1 }, { type: "crack", col: 7, row: 2 },
      { type: "pebbles", col: 17, row: 2 }, { type: "pebbles", col: 22, row: 3 },
      { type: "crack", col: 13, row: 4 }, { type: "pebbles", col: 7, row: 5 },
      { type: "crack", col: 23, row: 6 }, { type: "pebbles", col: 23, row: 9 },
      { type: "pebbles", col: 24, row: 11 }, { type: "pebbles", col: 16, row: 13 },
      { type: "pebbles", col: 21, row: 14 }, { type: "crack", col: 11, row: 15 }
    ],
    rows: [
      "######++###########++#######",
      "#..........................#",
      "#..........................#",
      "#...S........Z.............#",
      "#..........................#",
      "#........oooooooooo........#",
      "#........oooooooooo........#",
      "+........oooooooooo........+",
      "+........oooooooooo........+",
      "#........oooooooooo........#",
      "#........oooooooooo........#",
      "#........oooooooooo........#",
      "#..........................#",
      "#............Z.........S...#",
      "#..........................#",
      "#..........................#",
      "#############++#############"
    ]
  },
  {
    name: "gauntlet",
    role: "normal",
    // Wide hall with two barriers to weave around.
    decor: [
      { type: "torch", col: 9, row: 0 }, { type: "torch", col: 27, row: 0 },
      { type: "crack", col: 4, row: 1 }, { type: "crack", col: 21, row: 2 },
      { type: "pebbles", col: 32, row: 2 }, { type: "pebbles", col: 13, row: 3 },
      { type: "pebbles", col: 19, row: 5 }, { type: "pebbles", col: 22, row: 8 },
      { type: "crack", col: 4, row: 11 }
    ],
    rows: [
      "###++########################++#####",
      "#...........x......................#",
      "#...........x......................#",
      "#.....J.....x.....Z...........J....#",
      "#...........x......................#",
      "+...........x......................+",
      "+...........x.....B.....x..........+",
      "#.......................x..........#",
      "#.......................x..........#",
      "#.....J...........Z.....x.....J....#",
      "#.......................x..........#",
      "#.......................x..........#",
      "###++########################++#####"
    ]
  },
  {
    name: "turret-room",
    role: "normal",
    // Peeper Jr. turrets in the corners.
    decor: [
      { type: "torch", col: 6, row: 0 }, { type: "torch", col: 18, row: 0 },
      { type: "pebbles", col: 3, row: 1 }, { type: "pebbles", col: 11, row: 3 },
      { type: "crack", col: 22, row: 3 }, { type: "crack", col: 4, row: 7 },
      { type: "crack", col: 3, row: 8 }, { type: "crack", col: 13, row: 8 },
      { type: "crack", col: 3, row: 9 }, { type: "crack", col: 6, row: 9 }
    ],
    rows: [
      "###########++###########",
      "#......................#",
      "#......................#",
      "#..E................E..#",
      "#......................#",
      "#......................#",
      "+.......xx....xx.......+",
      "+.......xx....xx.......+",
      "#.......xx....xx.......#",
      "#......................#",
      "#......................#",
      "#..E................E..#",
      "#......................#",
      "#......................#",
      "###########++###########"
    ]
  },
  {
    name: "shield-patrol",
    role: "normal",
    // Two Blockettes patrol down the room, one on each side of the middle: the left one goes across
    // the top, down and back, and the right one the other way. Shoot them from behind or the side.
    // A Ghoul waits in the middle of the room.
    decor: [
      { type: "torch", col: 6, row: 0 }, { type: "torch", col: 18, row: 0 },
      { type: "pebbles", col: 2, row: 4 }, { type: "crack", col: 5, row: 4 },
      { type: "pebbles", col: 6, row: 4 }, { type: "pebbles", col: 17, row: 5 },
      { type: "crack", col: 8, row: 6 }, { type: "crack", col: 10, row: 8 },
      { type: "crack", col: 5, row: 10 }, { type: "pebbles", col: 6, row: 11 },
      { type: "crack", col: 9, row: 11 }
    ],
    rows: [
      "###########++###########",
      "#......................#",
      "#..L...............L...#",
      "#......................#",
      "#......................#",
      "#......................#",
      "+..........Z...........+",
      "+......................+",
      "#......................#",
      "#......................#",
      "#......................#",
      "#......................#",
      "###########++###########"
    ],
    patrols: [
      [{ col: 3, row: 2 }, { col: 9, row: 2 }, { col: 9, row: 10 }, { col: 3, row: 10 }],
      [{ col: 19, row: 2 }, { col: 13, row: 2 }, { col: 13, row: 10 }, { col: 19, row: 10 }]
    ]
  },
  {
    name: "dig-site",
    role: "normal",
    // Diggers around the pits and barrels: their boulders hop over a pit and break where they land in one.
    decor: [
      { type: "torch", col: 8, row: 0 }, { type: "torch", col: 25, row: 0 },
      { type: "pebbles", col: 4, row: 3 }, { type: "crack", col: 13, row: 5 },
      { type: "pebbles", col: 27, row: 5 }, { type: "crack", col: 1, row: 6 },
      { type: "crack", col: 18, row: 6 }, { type: "pebbles", col: 25, row: 8 },
      { type: "pebbles", col: 31, row: 8 }, { type: "pebbles", col: 10, row: 9 },
      { type: "pebbles", col: 23, row: 9 }, { type: "crack", col: 4, row: 10 },
      { type: "crack", col: 8, row: 11 }, { type: "pebbles", col: 29, row: 11 }
    ],
    rows: [
      "###############++################",
      "#...............................#",
      "#...H......bb..........bb....H..#",
      "#...............................#",
      "#.........ooo.........ooo.......#",
      "+.........ooo.........ooo.......+",
      "+...............................+",
      "#.......bb.............bb.......#",
      "#...............................#",
      "#...H..........ooo...........H..#",
      "#..............ooo..............#",
      "#...............................#",
      "###############++################"
    ]
  },
  {
    name: "dig-crew",
    role: "normal",
    // Two Diggers, a Skeleton and a purple Shadow Wizard behind pillars.
    decor: [
      { type: "torch", col: 8, row: 0 }, { type: "torch", col: 25, row: 0 },
      { type: "crack", col: 5, row: 1 }, { type: "pebbles", col: 14, row: 2 },
      { type: "pebbles", col: 18, row: 4 }, { type: "crack", col: 1, row: 5 },
      { type: "crack", col: 23, row: 5 }, { type: "pebbles", col: 5, row: 6 },
      { type: "pebbles", col: 16, row: 6 }, { type: "pebbles", col: 28, row: 6 },
      { type: "pebbles", col: 31, row: 6 }, { type: "crack", col: 19, row: 7 },
      { type: "crack", col: 13, row: 8 }, { type: "crack", col: 14, row: 8 },
      { type: "pebbles", col: 9, row: 9 }, { type: "crack", col: 12, row: 9 },
      { type: "crack", col: 29, row: 9 }, { type: "pebbles", col: 30, row: 9 },
      { type: "crack", col: 7, row: 10 }, { type: "pebbles", col: 10, row: 10 },
      { type: "crack", col: 26, row: 10 }
    ],
    rows: [
      "###############++################",
      "#...............................#",
      "#.....H.........................#",
      "#.......................S.......#",
      "#.........xx.........xx.........#",
      "+.........xx.........xx.........+",
      "+...............................+",
      "#.........xx.........xx.........#",
      "#.........xx.........xx.........#",
      "#.......P.......................#",
      "#...............................#",
      "#.......................H.......#",
      "###############++################"
    ]
  },
  {
    name: "element-cache",
    role: "normal",
    // Two optional chests: one in a bramble thicket (Fire), one on an island (swim, or freeze a bridge).
    rows: [
      "###########++###########",
      "#......................#",
      "#......................#",
      "#........J.....~~~~~~~.#",
      "#..............~~~~~~~.#",
      "+..ttt.........~~~~~~~.+",
      "+..tCt.........~~~C~~~.+",
      "#..ttt.........~~~~~~~.#",
      "#..............~~~~~~~.#",
      "#........J.....~~~~~~~.#",
      "#......................#",
      "#......................#",
      "###########++###########"
    ]
  },
  {
    name: "splash-pool",
    role: "normal",
    // Three Splash Jellies among pillars: an Ice hit freezes one, and sliding it into a pillar shatters it.
    decor: [
      { type: "torch", col: 8, row: 0 }, { type: "torch", col: 25, row: 0 },
      { type: "pebbles", col: 14, row: 1 }, { type: "crack", col: 13, row: 2 },
      { type: "crack", col: 11, row: 3 }, { type: "crack", col: 13, row: 3 },
      { type: "pebbles", col: 14, row: 5 }, { type: "crack", col: 17, row: 5 },
      { type: "pebbles", col: 18, row: 5 }, { type: "pebbles", col: 7, row: 6 },
      { type: "crack", col: 7, row: 7 }, { type: "pebbles", col: 27, row: 7 },
      { type: "pebbles", col: 11, row: 8 }, { type: "pebbles", col: 13, row: 11 },
      { type: "crack", col: 24, row: 11 }
    ],
    rows: [
      "###############++################",
      "#...............................#",
      "#...............................#",
      "#.....Q.................Q.......#",
      "#...............................#",
      "+.........xx.........xx.........+",
      "+.........xx....Q....xx.........+",
      "#...............................#",
      "#.....xx.................xx.....#",
      "#.....xx.................xx.....#",
      "#...............................#",
      "#...............................#",
      "###############++################"
    ]
  },
  {
    name: "hypno-hall",
    role: "normal",
    decor: [
      { type: "torch", col: 8, row: 0 }, { type: "torch", col: 25, row: 0 },
      { type: "crack", col: 6, row: 4 }, { type: "pebbles", col: 25, row: 5 },
      { type: "pebbles", col: 26, row: 6 }, { type: "pebbles", col: 6, row: 7 },
      { type: "pebbles", col: 5, row: 8 }, { type: "crack", col: 5, row: 9 },
      { type: "pebbles", col: 24, row: 9 }, { type: "crack", col: 1, row: 10 },
      { type: "pebbles", col: 15, row: 10 }, { type: "crack", col: 25, row: 10 },
      { type: "crack", col: 4, row: 11 }, { type: "crack", col: 18, row: 11 }
    ],
    rows: [
      "###############++################",
      "#...............................#",
      "#...............................#",
      "#.....X.................X.......#",
      "#.........ooo.........ooo.......#",
      "+.........ooo.........ooo.......+",
      "+...............................+",
      "#.......J...............J.......#",
      "#...............................#",
      "#.......ooo.........ooo.........#",
      "#.......ooo.........ooo.........#",
      "#...............................#",
      "###############++################"
    ]
  },
  {
    name: "metal-yard",
    role: "normal",
    // Three Metal Jellies among pillars: a pillar blocks a slow walker, but not a jump.
    decor: [
      { type: "torch", col: 8, row: 0 }, { type: "torch", col: 25, row: 0 },
      { type: "pebbles", col: 11, row: 4 }, { type: "crack", col: 19, row: 4 },
      { type: "pebbles", col: 7, row: 5 }, { type: "pebbles", col: 19, row: 5 },
      { type: "pebbles", col: 11, row: 8 }, { type: "crack", col: 17, row: 8 },
      { type: "crack", col: 20, row: 9 }, { type: "crack", col: 3, row: 10 },
      { type: "crack", col: 13, row: 11 }, { type: "pebbles", col: 21, row: 11 },
      { type: "pebbles", col: 27, row: 11 }, { type: "pebbles", col: 28, row: 11 },
      { type: "crack", col: 29, row: 11 }
    ],
    rows: [
      "###############++################",
      "#...............................#",
      "#...............................#",
      "#.......xx...............xx.....#",
      "#.......xx.......m.......xx.....#",
      "+...............................+",
      "+.....m...........ooo.....m.....+",
      "#.................ooo...........#",
      "#.......xx...............xx.....#",
      "#.......xx...............xx.....#",
      "#...............................#",
      "#...............................#",
      "###############++################"
    ]
  },
  {
    name: "wizard-gang",
    role: "normal",
    // The Shadow Wizard Money Gang: one of each colour, with Peeper Jr. watching from a corner.
    decor: [
      { type: "torch", col: 8, row: 0 }, { type: "torch", col: 25, row: 0 },
      { type: "crack", col: 23, row: 4 }, { type: "pebbles", col: 3, row: 5 },
      { type: "pebbles", col: 24, row: 5 }, { type: "crack", col: 28, row: 5 },
      { type: "pebbles", col: 31, row: 5 }, { type: "pebbles", col: 17, row: 8 },
      { type: "crack", col: 30, row: 10 }
    ],
    rows: [
      "################++################",
      "#................................#",
      "#..P.............................#",
      "#................................#",
      "#..............xx..........Y.....#",
      "#..............xx................#",
      "+................................+",
      "+................................+",
      "#.......G........................#",
      "#................................#",
      "#..................xx............#",
      "#..................xx......E.....#",
      "#................................#",
      "################++################"
    ]
  },
  {
    name: "split",
    role: "normal",
    // A wall with a gap through the middle.
    decor: [
      { type: "torch", col: 8, row: 0 }, { type: "torch", col: 24, row: 0 },
      { type: "crack", col: 19, row: 1 }, { type: "crack", col: 28, row: 1 },
      { type: "crack", col: 5, row: 2 }, { type: "crack", col: 20, row: 2 },
      { type: "pebbles", col: 3, row: 5 }, { type: "pebbles", col: 1, row: 7 },
      { type: "pebbles", col: 30, row: 7 }, { type: "pebbles", col: 9, row: 8 },
      { type: "pebbles", col: 27, row: 9 }, { type: "crack", col: 8, row: 16 },
      { type: "crack", col: 24, row: 16 }, { type: "pebbles", col: 8, row: 17 }
    ],
    rows: [
      "##############++################",
      "#..............................#",
      "#..............................#",
      "+..............x...............+",
      "+..............x.........Z.....+",
      "#.....S........x...............#",
      "#..............x...............#",
      "#..............x...............#",
      "#..............................#",
      "#..............................#",
      "#..............................#",
      "#..............x...............#",
      "#..............x...............#",
      "+..............x.........S.....+",
      "+.....Z........x...............+",
      "#..............x...............#",
      "#..............................#",
      "#..............................#",
      "##############++################"
    ]
  },
  {
    name: "zombie-den",
    role: "normal",
    // Lots of zombies.
    decor: [
      { type: "torch", col: 7, row: 0 }, { type: "torch", col: 21, row: 0 },
      { type: "pebbles", col: 6, row: 2 }, { type: "crack", col: 16, row: 4 },
      { type: "crack", col: 24, row: 6 }, { type: "pebbles", col: 9, row: 7 },
      { type: "pebbles", col: 8, row: 10 }, { type: "crack", col: 26, row: 11 },
      { type: "crack", col: 7, row: 12 }, { type: "pebbles", col: 12, row: 13 },
      { type: "pebbles", col: 13, row: 14 }, { type: "pebbles", col: 1, row: 15 },
      { type: "pebbles", col: 25, row: 17 }
    ],
    rows: [
      "#############++#############",
      "#..........................#",
      "#..........................#",
      "#..........................#",
      "#..........................#",
      "#....Z.......J........Z....#",
      "#..........................#",
      "#..........................#",
      "#..........................#",
      "+............xx............+",
      "+............xx............+",
      "#............xx............#",
      "#..........................#",
      "#..........................#",
      "#..........................#",
      "#....Z.......J........Z....#",
      "#..........................#",
      "#..........................#",
      "#..........................#",
      "#..........................#",
      "#############++#############"
    ]
  },
  {
    name: "bat-cave",
    role: "normal",
    // Bats and a few stalagmites.
    decor: [
      { type: "torch", col: 6, row: 0 }, { type: "torch", col: 18, row: 0 },
      { type: "crack", col: 14, row: 2 }, { type: "pebbles", col: 16, row: 4 },
      { type: "crack", col: 21, row: 4 }, { type: "crack", col: 2, row: 8 },
      { type: "crack", col: 15, row: 9 }, { type: "crack", col: 3, row: 10 },
      { type: "pebbles", col: 18, row: 10 }, { type: "pebbles", col: 10, row: 11 }
    ],
    rows: [
      "###########++###########",
      "#......................#",
      "#......................#",
      "#.....x....B.....x.....#",
      "#......................#",
      "+......................+",
      "+...B......x.......B...+",
      "#......................#",
      "#......................#",
      "#.....x....B.....x.....#",
      "#......................#",
      "#......................#",
      "###########++###########"
    ]
  },
  {
    name: "skeleton-hall",
    role: "normal",
    // Skeletons shooting between pillars.
    decor: [
      { type: "torch", col: 9, row: 0 }, { type: "torch", col: 27, row: 0 },
      { type: "crack", col: 2, row: 2 }, { type: "crack", col: 9, row: 2 },
      { type: "pebbles", col: 17, row: 2 }, { type: "crack", col: 25, row: 2 },
      { type: "pebbles", col: 29, row: 4 }, { type: "crack", col: 2, row: 5 },
      { type: "crack", col: 31, row: 8 }, { type: "pebbles", col: 12, row: 9 },
      { type: "crack", col: 7, row: 10 }, { type: "crack", col: 1, row: 11 },
      { type: "crack", col: 2, row: 11 }, { type: "pebbles", col: 6, row: 11 },
      { type: "pebbles", col: 20, row: 11 }, { type: "crack", col: 31, row: 11 },
      { type: "crack", col: 15, row: 12 }, { type: "pebbles", col: 25, row: 12 },
      { type: "crack", col: 26, row: 12 }, { type: "pebbles", col: 16, row: 13 },
      { type: "crack", col: 20, row: 13 }, { type: "pebbles", col: 34, row: 13 },
      { type: "crack", col: 23, row: 15 }, { type: "crack", col: 30, row: 15 }
    ],
    rows: [
      "#################++#################",
      "#..................................#",
      "#..................................#",
      "#....S...........J............S....#",
      "#..................................#",
      "#..................................#",
      "#..................................#",
      "+.......xx....xx.....xx....xx......+",
      "+.......xx....xx.....xx....xx......+",
      "#..................................#",
      "#..................................#",
      "#..................................#",
      "#..................................#",
      "#....S............J...........S....#",
      "#..................................#",
      "#..................................#",
      "#################++#################"
    ]
  },
  {
    name: "bouncer-court",
    role: "normal",
    // Two Bouncers in an open court. Pillars give the player something to dodge around.
    decor: [
      { type: "torch", col: 6, row: 0 }, { type: "torch", col: 19, row: 0 },
      { type: "pebbles", col: 15, row: 2 }, { type: "crack", col: 20, row: 2 },
      { type: "pebbles", col: 21, row: 2 }, { type: "crack", col: 7, row: 3 },
      { type: "crack", col: 9, row: 5 }, { type: "pebbles", col: 13, row: 5 },
      { type: "pebbles", col: 12, row: 9 }, { type: "crack", col: 21, row: 10 },
      { type: "pebbles", col: 13, row: 12 }, { type: "pebbles", col: 4, row: 13 }
    ],
    rows: [
      "###########++############",
      "#.......................#",
      "#.......................#",
      "#...K...................#",
      "#.....xx.........xx.....#",
      "#.....xx.........xx.....#",
      "+.......................+",
      "+.......................+",
      "#.......................#",
      "#.....xx.........xx.....#",
      "#.....xx.........xx.....#",
      "#...................K...#",
      "#.......................#",
      "#.......................#",
      "###########++############"
    ]
  },
  {
    name: "bouncer-hall",
    role: "normal",
    // A long hall with three Bouncers in a row. The gaps between the pillars are the only way through.
    decor: [
      { type: "torch", col: 8, row: 0 }, { type: "torch", col: 23, row: 0 },
      { type: "crack", col: 3, row: 4 }, { type: "pebbles", col: 3, row: 6 },
      { type: "pebbles", col: 17, row: 6 }, { type: "pebbles", col: 7, row: 8 },
      { type: "pebbles", col: 16, row: 9 }
    ],
    rows: [
      "##############++###############",
      "#.............................#",
      "#..........xx......xx.........#",
      "#..........xx......xx.........#",
      "+.............................+",
      "+......K.......K.......K......+",
      "#.............................#",
      "#..........xx......xx.........#",
      "#..........xx......xx.........#",
      "#.............................#",
      "##############++###############"
    ]
  },
  {
    name: "spark-grove",
    role: "normal",
    // Spark Bark turrets among scattered tree trunks. The trunks block their sight.
    decor: [
      { type: "torch", col: 7, row: 0 }, { type: "torch", col: 20, row: 0 },
      { type: "crack", col: 18, row: 1 }, { type: "pebbles", col: 6, row: 2 },
      { type: "pebbles", col: 14, row: 2 }, { type: "crack", col: 1, row: 4 },
      { type: "crack", col: 18, row: 5 }, { type: "crack", col: 21, row: 5 },
      { type: "pebbles", col: 17, row: 8 }, { type: "pebbles", col: 17, row: 9 },
      { type: "pebbles", col: 3, row: 11 }, { type: "crack", col: 5, row: 11 }
    ],
    rows: [
      "############++#############",
      "#.........................#",
      "#.........................#",
      "#....x.......T.......x....#",
      "#.........................#",
      "#...........x.x...........#",
      "#.........................#",
      "+.........................+",
      "+.......x.........x.......+",
      "#.........................#",
      "#....T...............T....#",
      "#...........x.x...........#",
      "#.........................#",
      "#....x...............x....#",
      "#.........................#",
      "#.........................#",
      "############++#############"
    ]
  },
  {
    name: "spark-crossfire",
    role: "normal",
    // Spark Bark turrets either side of a pit band. Pits do not block sight or shots, so they can
    // see across it, and anything that falls in is gone.
    decor: [
      { type: "torch", col: 6, row: 0 }, { type: "torch", col: 19, row: 0 },
      { type: "pebbles", col: 9, row: 1 }, { type: "pebbles", col: 10, row: 1 },
      { type: "crack", col: 14, row: 1 }, { type: "crack", col: 7, row: 2 },
      { type: "crack", col: 10, row: 2 }, { type: "crack", col: 5, row: 3 },
      { type: "pebbles", col: 19, row: 10 }, { type: "pebbles", col: 14, row: 11 }
    ],
    rows: [
      "###########++############",
      "#.......................#",
      "#...........T...........#",
      "#.......................#",
      "#.......................#",
      "+....ooooooooooooooo....+",
      "+....ooooooooooooooo....+",
      "#....ooooooooooooooo....#",
      "#.......................#",
      "#.......................#",
      "#...........T...........#",
      "#.......................#",
      "###########++############"
    ]
  },
  {
    name: "knight-and-bark",
    role: "normal",
    // A Bouncer and two Spark Barks. Hide behind a pillar from the Barks and the Bouncer bounces after you.
    decor: [
      { type: "torch", col: 7, row: 0 }, { type: "torch", col: 22, row: 0 },
      { type: "pebbles", col: 15, row: 5 }, { type: "crack", col: 8, row: 8 },
      { type: "pebbles", col: 2, row: 9 }, { type: "crack", col: 13, row: 9 },
      { type: "crack", col: 8, row: 11 }, { type: "crack", col: 1, row: 12 },
      { type: "pebbles", col: 12, row: 12 }, { type: "pebbles", col: 18, row: 12 }
    ],
    rows: [
      "#############++##############",
      "#...........................#",
      "#...........................#",
      "#............T..............#",
      "#.......xx.........xx.......#",
      "#.......xx.........xx.......#",
      "+...........................+",
      "+.............K.............+",
      "#...........................#",
      "#.......xx.........xx.......#",
      "#.......xx.........xx.......#",
      "#..............T............#",
      "#...........................#",
      "#...........................#",
      "#############++##############"
    ]
  },
  {
    name: "crypt-wake",
    role: "normal",
    // A long hall. Three Mummies shamble in from the middle while a yellow Shadow Wizard fires down the
    // hall from behind a low wall. Shoot a WrapArtist down and its pile lies in the wizard's line: go in
    // for the finishing blow, or let it get up again.
    decor: [
      { type: "torch", col: 8, row: 0 }, { type: "torch", col: 25, row: 0 },
      { type: "pebbles", col: 3, row: 2 }, { type: "crack", col: 4, row: 5 },
      { type: "crack", col: 6, row: 6 }, { type: "crack", col: 16, row: 6 },
      { type: "crack", col: 3, row: 7 }, { type: "pebbles", col: 22, row: 7 },
      { type: "crack", col: 9, row: 11 }, { type: "pebbles", col: 18, row: 11 }
    ],
    rows: [
      "################++################",
      "#................................#",
      "#................................#",
      "#................................#",
      "#..........u.............xx......#",
      "#........................xx......#",
      "+...........u...................Y#",
      "+..........................xx....#",
      "#..........u...............xx....#",
      "#................................#",
      "#................................#",
      "#................................#",
      "################++################"
    ]
  },
  {
    name: "bandage-pits",
    role: "normal",
    // A moat of pits around an island with a WrapArtist, crossed by four two-tile bridges, and two more Mummies
    // on the banks with two Bats overhead. A pile on a bridge means finishing it where a Bat can reach you.
    decor: [
      { type: "torch", col: 8, row: 0 }, { type: "torch", col: 25, row: 0 },
      { type: "crack", col: 19, row: 2 }, { type: "crack", col: 17, row: 3 },
      { type: "crack", col: 7, row: 4 }, { type: "pebbles", col: 8, row: 4 },
      { type: "pebbles", col: 22, row: 6 }, { type: "crack", col: 11, row: 7 },
      { type: "crack", col: 28, row: 12 }
    ],
    rows: [
      "#####++###################++#####",
      "#...............................#",
      "#.......................B.......#",
      "#....u.....oooo...oooo..........#",
      "#..........oooo...oooo..........#",
      "#..........ooo.....ooo..........#",
      "+...............u...............+",
      "+...............................+",
      "#..........ooo.....ooo..........#",
      "#..........oooo...oooo..........#",
      "#..........oooo...oooo.....u....#",
      "#.......B.......................#",
      "#...............................#",
      "#####++###################++#####"
    ]
  },
  {
    name: "embalming-hall",
    role: "normal",
    // Two strips of fire traps cross the hall and a Peeper Jr. watches from the corner. Four Mummies
    // walk the lanes between the strips, so a pile can land on or next to the fire.
    decor: [
      { type: "torch", col: 7, row: 0 }, { type: "torch", col: 21, row: 0 },
      { type: "pebbles", col: 7, row: 1 }, { type: "pebbles", col: 6, row: 2 },
      { type: "pebbles", col: 2, row: 3 }, { type: "pebbles", col: 6, row: 4 },
      { type: "crack", col: 19, row: 4 }, { type: "pebbles", col: 1, row: 5 },
      { type: "crack", col: 6, row: 7 }, { type: "pebbles", col: 4, row: 11 },
      { type: "pebbles", col: 24, row: 11 }, { type: "pebbles", col: 9, row: 12 },
      { type: "pebbles", col: 10, row: 12 }
    ],
    rows: [
      "#############++#############",
      "#.........................E#",
      "#..........................#",
      "#....u.....................#",
      "#..........................#",
      "#...!!!!!!!!!!!!!!!!!!!....#",
      "+..........................+",
      "+.............u............+",
      "#...!!!!!!!!!!!!!!!!!!!....#",
      "#..........................#",
      "#.....u.............u......#",
      "#..........................#",
      "#..........................#",
      "#############++#############"
    ]
  },
  {
    name: "tomb-crossfire",
    role: "normal",
    // Pillars, three Mummies, two Bomb Bats and a Spark Bark in the middle. Bomb Bats punish standing
    // still over a pile, and the Spark Bark covers every lane.
    decor: [
      { type: "torch", col: 6, row: 0 }, { type: "torch", col: 18, row: 0 },
      { type: "crack", col: 12, row: 1 }, { type: "crack", col: 13, row: 9 },
      { type: "crack", col: 1, row: 10 }, { type: "crack", col: 7, row: 10 },
      { type: "crack", col: 3, row: 12 }, { type: "crack", col: 9, row: 12 },
      { type: "crack", col: 13, row: 12 }
    ],
    rows: [
      "###########++###########",
      "#......................#",
      "#......................#",
      "#...xx..........xx.....#",
      "#...xx....O.....xx..u..#",
      "#......................#",
      "+..........T...........+",
      "+......................+",
      "#..u...................#",
      "#...xx....O.....xx.....#",
      "#...xx..........xx.....#",
      "#..........u...........#",
      "#......................#",
      "###########++###########"
    ]
  },
  {
    name: "metal-peeper",
    role: "normal",
    decor: [
      { type: "torch", col: 6, row: 0 }, { type: "torch", col: 18, row: 0 },
      { type: "crack", col: 7, row: 1 }, { type: "pebbles", col: 2, row: 5 },
      { type: "pebbles", col: 5, row: 7 }, { type: "crack", col: 3, row: 9 },
      { type: "crack", col: 4, row: 13 }
    ],
    rows: [
      "########################",
      "#E........!!!...!!....E#",
      "#.........!!!...!!.....#",
      "#......m..!!!...!!.....#",
      "#.........!!!..m!!.....#",
      "#.........!!!...!!.....#",
      "+.........!!!...!!.....+",
      "+.........!!!...!!.....+",
      "#.........!!!...!!.....#",
      "#.........!!!...!!.....#",
      "#.........!!!...!!.....#",
      "#..m......!!!...!!.....#",
      "#.........!!!...!!.m...#",
      "#E........!!!...!!....E#",
      "###++###################"
    ]
  },
  {
    name: "splash-zone",
    role: "normal",
    decor: [
      { type: "torch", col: 7, row: 0 }, { type: "torch", col: 18, row: 0 },
      { type: "pebbles", col: 8, row: 4 }, { type: "pebbles", col: 20, row: 4 },
      { type: "pebbles", col: 17, row: 7 }, { type: "crack", col: 7, row: 8 },
      { type: "crack", col: 11, row: 8 }, { type: "pebbles", col: 18, row: 9 },
      { type: "crack", col: 12, row: 10 }, { type: "crack", col: 19, row: 10 }
    ],
    rows: [
      "########################",
      "######Q...b...###...####",
      "######........###.Q.####",
      "######........###...####",
      "#....b.................#",
      "#......................#",
      "+.........Q............+",
      "+......................+",
      "#......................#",
      "#......................#",
      "#.Q....###.......Q.....#",
      "#......###...........b.#",
      "#......###..C...########",
      "#.b....###......########",
      "########################"
    ]
  },
  {
    name: "hypno-cellar",
    role: "normal",
    // Two Hypno Jellies among kegs and barrels.
    decor: [
      { type: "torch", col: 6, row: 0 }, { type: "torch", col: 23, row: 0 },
      { type: "pebbles", col: 16, row: 3 }, { type: "pebbles", col: 3, row: 4 },
      { type: "crack", col: 13, row: 4 }
    ],
    rows: [
      "##############################",
      "#......##.q...##...b.##......#",
      "#.............##.............#",
      "+...x.....X..............x...+",
      "+...x..............X.....x...+",
      "#.............##.............#",
      "#......##.b...##...q.##......#",
      "##############################"
    ]
  },
  {
    name: "racket-court",
    role: "normal",
    // Two Rackettes going round the room, with a net of blocks down the middle.
    decor: [
      { type: "torch", col: 5, row: 0 }, { type: "torch", col: 15, row: 0 },
      { type: "crack", col: 18, row: 7 }, { type: "pebbles", col: 12, row: 8 },
      { type: "pebbles", col: 6, row: 9 }, { type: "crack", col: 2, row: 12 }
    ],
    rows: [
      "#########++#########",
      "#..................#",
      "#..................#",
      "#....A.............#",
      "#........##........#",
      "#........##........#",
      "+..................+",
      "+..................+",
      "#........##........#",
      "#........##........#",
      "#.............A....#",
      "#..................#",
      "#..................#",
      "#########++#########"
    ]
  },
  {
    name: "bomb-roost",
    role: "normal",
    // Three Bomb Bats among interior walls.
    decor: [
      { type: "torch", col: 5, row: 0 }, { type: "torch", col: 14, row: 0 },
      { type: "pebbles", col: 2, row: 2 }, { type: "pebbles", col: 8, row: 4 },
      { type: "pebbles", col: 12, row: 5 }, { type: "pebbles", col: 14, row: 5 },
      { type: "pebbles", col: 4, row: 6 }, { type: "pebbles", col: 7, row: 11 },
      { type: "pebbles", col: 5, row: 12 }
    ],
    rows: [
      "###++##########++###",
      "#..................#",
      "#..................#",
      "#.....##.O..##.....#",
      "#.....##....##.....#",
      "#..................#",
      "+.........O........+",
      "+..................+",
      "#..................#",
      "#.....##....##.....#",
      "#.....##.O..##.....#",
      "#..................#",
      "#..................#",
      "###++##########++###"
    ]
  },
];
