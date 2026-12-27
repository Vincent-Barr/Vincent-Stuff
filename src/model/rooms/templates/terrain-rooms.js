// Everyday rooms built around their shape: pits, corridors, dead ends, mazes.
// Part of the pre-made room list: the legend and drawing rules are in ../room-templates.js.
// Load before ../room-templates.js, which joins every part into ROOM_TEMPLATES.
const ROOM_TEMPLATES_TERRAIN = [
  {
    name: "elevation-course",
    role: "normal",
    // For testing heights, from the debug menu: steps, platform gaps, ringed chests and water
    // to jump from a ledge. In no dungeon.
    rows: [
      "###################++###################",
      "#......................................#",
      "#......................~~~~~~~~~~~~~~~.#",
      "#.xxx%%%..%%%...%%.....~~~~~~~~~~~~~~~.#",
      "#.xxx%%%..%%%...%%.....%%%~~%%~~~%%%...#",
      "#.xxx%%%..%%%...%%.....%%%~~%%~~~%%%.C.#",
      "#.xxx%%%..%%%...%%.....%%%~~%%~~~%%%...#",
      "#......................~~~~~~~~~~~~~~~.#",
      "#...............C......~~~~~~~~~~~~~~~.#",
      "#......................................#",
      "#......................................#",
      "+.......J......................S.......+",
      "+......................................+",
      "#......................................#",
      "#......................%%~~~...%%~~~~..#",
      "#..%%%%%..xxxxx........%%~~~...%%~~~~..#",
      "#..%...%..x...x........%%~~~...%%~~~~..#",
      "#..%.C.%..x.J.x........%%~~~...%%~~~~.C#",
      "#..%...%..x...x........%%~~~...%%~~~~..#",
      "#..%%.%%..xx.xx........%%~~~...%%~~~~..#",
      "#......................%%~~~...%%~~~~..#",
      "#......................%%~~~...%%~~~~..#",
      "#......................................#",
      "###################++###################"
    ]
  },
  {
    name: "pit-bridge",
    role: "normal",
    // A chasm across the middle with one three-wide bridge. Two Spark Barks watch the bridge from either end.
    decor: [
      { type: "torch", col: 7, row: 0 }, { type: "torch", col: 22, row: 0 },
      { type: "pebbles", col: 8, row: 1 }, { type: "crack", col: 26, row: 2 },
      { type: "pebbles", col: 5, row: 6 }, { type: "pebbles", col: 11, row: 6 },
      { type: "crack", col: 21, row: 7 }, { type: "pebbles", col: 27, row: 8 },
      { type: "crack", col: 28, row: 8 }
    ],
    rows: [
      "#####++################++#####",
      "#..........oooooooo..........#",
      "#..........oooooooo..........#",
      "#...J......oooooooo..........#",
      "#..........oooooooo..........#",
      "#..........oooooooo..........#",
      "+............................+",
      "+........T..........T........+",
      "#............................#",
      "#..........oooooooo..........#",
      "#..........oooooooo..........#",
      "#...Z......oooooooo......J...#",
      "#..........oooooooo..........#",
      "#..........oooooooo..........#",
      "#####++################++#####"
    ]
  },
  {
    name: "pit-checker",
    role: "normal",
    // Pits scattered across the floor, three Bats that fly over them, and ground enemies that must be pushed in.
    decor: [
      { type: "torch", col: 7, row: 0 }, { type: "torch", col: 22, row: 0 },
      { type: "crack", col: 2, row: 1 }, { type: "pebbles", col: 18, row: 2 },
      { type: "crack", col: 15, row: 4 }, { type: "crack", col: 14, row: 6 },
      { type: "crack", col: 6, row: 9 }, { type: "crack", col: 18, row: 9 },
      { type: "crack", col: 8, row: 10 }, { type: "pebbles", col: 25, row: 10 },
      { type: "pebbles", col: 16, row: 11 }, { type: "pebbles", col: 21, row: 14 },
      { type: "crack", col: 21, row: 15 }
    ],
    rows: [
      "#############++##############",
      "#...........................#",
      "#.............B.............#",
      "#...oo....oo....oo....oo....#",
      "#...oo....oo....oo....oo....#",
      "#...........................#",
      "#.........B...........J.....#",
      "#...........................#",
      "+......oo....oo....oo....oo.+",
      "+......oo....oo....oo....oo.+",
      "#...........................#",
      "#.................B.........#",
      "#.....Z.....................#",
      "#...oo....oo....oo....oo....#",
      "#...oo....oo....oo....oo....#",
      "#.................J.........#",
      "#############++##############"
    ]
  },
  {
    name: "pit-ring",
    role: "normal",
    // A ring of pit around an island with a Bouncer, crossed by four bridges.
    decor: [
      { type: "torch", col: 7, row: 0 }, { type: "torch", col: 20, row: 0 },
      { type: "crack", col: 2, row: 2 }, { type: "crack", col: 19, row: 3 },
      { type: "pebbles", col: 2, row: 4 }, { type: "pebbles", col: 25, row: 4 },
      { type: "pebbles", col: 6, row: 8 }, { type: "crack", col: 12, row: 13 },
      { type: "crack", col: 12, row: 15 }, { type: "pebbles", col: 3, row: 17 }
    ],
    rows: [
      "############++#############",
      "#.........................#",
      "#.........................#",
      "#..J...................J..#",
      "#....ooooooo...ooooooo....#",
      "#....ooooooo...ooooooo....#",
      "#....ooooooo...ooooooo....#",
      "#....ooo...........ooo....#",
      "+.........................+",
      "+............K............+",
      "#.........................#",
      "#....ooo...........ooo....#",
      "#....ooooooo...ooooooo....#",
      "#....ooooooo...ooooooo....#",
      "#....ooooooo...ooooooo....#",
      "#..Z...................Z..#",
      "#.........................#",
      "#.........................#",
      "############++#############"
    ]
  },
  {
    name: "pit-lanes",
    role: "normal",
    // Three lanes of floor split by pit, joined by a gap in the middle.
    decor: [
      { type: "torch", col: 8, row: 0 }, { type: "torch", col: 25, row: 0 },
      { type: "crack", col: 19, row: 1 }, { type: "crack", col: 23, row: 1 },
      { type: "pebbles", col: 25, row: 1 }, { type: "pebbles", col: 13, row: 2 },
      { type: "pebbles", col: 25, row: 2 }, { type: "crack", col: 27, row: 2 },
      { type: "crack", col: 31, row: 6 }, { type: "crack", col: 18, row: 7 },
      { type: "pebbles", col: 6, row: 10 }, { type: "crack", col: 7, row: 11 }
    ],
    rows: [
      "###############++################",
      "#........T......................#",
      "#...............................#",
      "#oooooooooooooo...oooooooooooooo#",
      "#oooooooooooooo...oooooooooooooo#",
      "+...............................+",
      "+......Z.................S......+",
      "#...............................#",
      "#oooooooooooooo...oooooooooooooo#",
      "#oooooooooooooo...oooooooooooooo#",
      "#...............................#",
      "#........J.............T........#",
      "###############++################"
    ]
  },
  {
    name: "island-hop",
    role: "normal",
    // Three islands joined by narrow bridges.
    decor: [
      { type: "torch", col: 10, row: 0 }, { type: "torch", col: 17, row: 0 },
      { type: "crack", col: 5, row: 3 }, { type: "crack", col: 22, row: 4 },
      { type: "pebbles", col: 17, row: 5 }, { type: "crack", col: 11, row: 6 },
      { type: "crack", col: 7, row: 7 }, { type: "pebbles", col: 8, row: 7 },
      { type: "crack", col: 16, row: 7 }, { type: "crack", col: 19, row: 7 },
      { type: "pebbles", col: 22, row: 7 }, { type: "crack", col: 24, row: 9 }
    ],
    rows: [
      "#############++#############",
      "#ooooooooo........ooooooooo#",
      "#ooooooooo........ooooooooo#",
      "#......ooo..J.....ooo......#",
      "#...Z..ooo........ooo......#",
      "+.............B............+",
      "+..........................+",
      "#............B.............#",
      "#......ooo........ooo...Z..#",
      "#......ooo.....J..ooo......#",
      "#ooooooooo........ooooooooo#",
      "#ooooooooo........ooooooooo#",
      "#############++#############"
    ]
  },
  {
    name: "zigzag",
    role: "normal",
    // Walls reach in from the top and bottom in turn, so the way through snakes from side to side.
    decor: [
      { type: "torch", col: 8, row: 0 }, { type: "torch", col: 26, row: 0 },
      { type: "pebbles", col: 12, row: 1 }, { type: "crack", col: 21, row: 1 },
      { type: "crack", col: 29, row: 1 }, { type: "pebbles", col: 31, row: 1 },
      { type: "crack", col: 12, row: 2 }, { type: "pebbles", col: 14, row: 3 },
      { type: "pebbles", col: 21, row: 3 }, { type: "crack", col: 2, row: 4 },
      { type: "crack", col: 7, row: 5 }, { type: "pebbles", col: 16, row: 8 },
      { type: "crack", col: 8, row: 9 }, { type: "crack", col: 1, row: 11 },
      { type: "crack", col: 4, row: 12 }, { type: "pebbles", col: 29, row: 12 }
    ],
    rows: [
      "#############++#####################",
      "#........##................##......#",
      "#........##................##......#",
      "#........##............J...##......#",
      "#...S....##................##......#",
      "#........##................##......#",
      "+........##.......##.......##......+",
      "+........##.......##.......##......+",
      "#........##.......##.......##......#",
      "#.................##...............#",
      "#.................##...K...........#",
      "#............Z....##...........S...#",
      "#.................##...............#",
      "#.................##...............#",
      "######################++############"
    ]
  },
  {
    name: "alcoves",
    role: "normal",
    // Small blocks of wall stick out of every side, making alcoves with Spark Barks in two of them.
    decor: [
      { type: "torch", col: 8, row: 0 }, { type: "torch", col: 24, row: 0 },
      { type: "pebbles", col: 6, row: 2 }, { type: "pebbles", col: 18, row: 3 },
      { type: "crack", col: 26, row: 3 }, { type: "crack", col: 27, row: 3 },
      { type: "pebbles", col: 29, row: 7 }, { type: "pebbles", col: 30, row: 9 },
      { type: "crack", col: 10, row: 10 }, { type: "crack", col: 8, row: 11 },
      { type: "pebbles", col: 21, row: 11 }, { type: "crack", col: 5, row: 12 },
      { type: "pebbles", col: 20, row: 14 }, { type: "crack", col: 1, row: 15 }
    ],
    rows: [
      "###############++###############",
      "#.C.##.T.##..........##...##...#",
      "#...##...##..........##...##...#",
      "###..........................###",
      "###..........................###",
      "#..............................#",
      "#..............................#",
      "+..............................+",
      "+.......Z.......J.......Z......+",
      "#..............................#",
      "#..............................#",
      "#..............................#",
      "###..........................###",
      "###..........................###",
      "#...##...##..........##...##...#",
      "#...##...##..........##.T.##...#",
      "###############++###############"
    ]
  },
  {
    name: "cross-blocks",
    role: "normal",
    // Big blocks of wall fill the four corners and leave a cross-shaped hall.
    decor: [
      { type: "torch", col: 9, row: 0 }, { type: "torch", col: 20, row: 0 },
      { type: "pebbles", col: 17, row: 2 }, { type: "pebbles", col: 20, row: 2 },
      { type: "pebbles", col: 12, row: 4 }, { type: "crack", col: 10, row: 5 },
      { type: "pebbles", col: 12, row: 7 }, { type: "pebbles", col: 3, row: 9 },
      { type: "pebbles", col: 20, row: 10 }, { type: "crack", col: 23, row: 10 },
      { type: "crack", col: 14, row: 11 }, { type: "crack", col: 18, row: 11 },
      { type: "crack", col: 25, row: 11 }, { type: "pebbles", col: 26, row: 11 },
      { type: "crack", col: 19, row: 13 }
    ],
    rows: [
      "##############++##############",
      "#########............#########",
      "#########............#########",
      "#########......S.....#########",
      "#########............#########",
      "#########............#########",
      "#............................#",
      "#............................#",
      "+............................+",
      "+....Z.........K........Z....+",
      "#............................#",
      "#............................#",
      "#............................#",
      "#########............#########",
      "#########............#########",
      "#########......S.....#########",
      "#########............#########",
      "#########............#########",
      "##############++##############"
    ]
  },
  {
    name: "choke-point",
    role: "normal",
    // A thick wall from the top and one from the bottom leave a three-tile gap in the middle.
    decor: [
      { type: "torch", col: 7, row: 0 }, { type: "torch", col: 20, row: 0 },
      { type: "pebbles", col: 8, row: 3 }, { type: "pebbles", col: 17, row: 3 },
      { type: "crack", col: 21, row: 3 }, { type: "pebbles", col: 25, row: 3 },
      { type: "pebbles", col: 10, row: 4 }, { type: "pebbles", col: 3, row: 8 },
      { type: "pebbles", col: 5, row: 8 }, { type: "crack", col: 8, row: 8 },
      { type: "pebbles", col: 2, row: 9 }, { type: "pebbles", col: 3, row: 10 }
    ],
    rows: [
      "#####++##############++#####",
      "#...........####...........#",
      "#...........####...........#",
      "#...........####...........#",
      "#...Z.......####.......S...#",
      "#...........####...........#",
      "+..........................+",
      "+........K.................+",
      "#..........................#",
      "#...........####...........#",
      "#....J......####......S....#",
      "#...........####...........#",
      "#...........####...........#",
      "#...........####...........#",
      "#####++##############++#####"
    ]
  },
  {
    name: "ruins",
    role: "normal",
    // Walls from the top and bottom, and four pools of pit in the corners.
    decor: [
      { type: "torch", col: 9, row: 0 }, { type: "torch", col: 24, row: 0 },
      { type: "pebbles", col: 26, row: 1 }, { type: "pebbles", col: 1, row: 2 },
      { type: "pebbles", col: 23, row: 2 }, { type: "pebbles", col: 3, row: 4 },
      { type: "crack", col: 9, row: 7 }, { type: "crack", col: 14, row: 7 },
      { type: "pebbles", col: 8, row: 13 }, { type: "pebbles", col: 21, row: 14 },
      { type: "crack", col: 21, row: 15 }
    ],
    rows: [
      "#######++#############++#######",
      "#............#####............#",
      "#............#####............#",
      "#............#####............#",
      "#...ooooo......T......ooooo...#",
      "#...ooooo.............ooooo...#",
      "#...ooooo.............ooooo...#",
      "+.............................+",
      "+.........J....S....Z.........+",
      "#.............................#",
      "#...ooooo.............ooooo...#",
      "#...ooooo.............ooooo...#",
      "#...ooooo......T......ooooo...#",
      "#............#####............#",
      "#............#####............#",
      "#............#####............#",
      "#######++#############++#######"
    ]
  },
  {
    name: "corridor-wide",
    role: "normal",
    // A long, low hall.
    decor: [
      { type: "torch", col: 7, row: 0 }, { type: "torch", col: 22, row: 0 },
      { type: "pebbles", col: 23, row: 1 }, { type: "crack", col: 13, row: 2 },
      { type: "pebbles", col: 18, row: 2 }, { type: "crack", col: 6, row: 4 },
      { type: "pebbles", col: 22, row: 4 }, { type: "crack", col: 26, row: 4 },
      { type: "crack", col: 6, row: 5 }, { type: "pebbles", col: 6, row: 6 },
      { type: "pebbles", col: 11, row: 6 }
    ],
    rows: [
      "##############++##############",
      "#............................#",
      "#.............B..............#",
      "+............................+",
      "+........J..........J........+",
      "#............................#",
      "#............................#",
      "#............................#",
      "##############++##############"
    ]
  },
  {
    name: "corridor-tall",
    role: "normal",
    // A tall, narrow hall.
    decor: [
      { type: "torch", col: 3, row: 0 }, { type: "torch", col: 9, row: 0 },
      { type: "pebbles", col: 6, row: 2 }, { type: "pebbles", col: 9, row: 7 },
      { type: "pebbles", col: 9, row: 9 }, { type: "crack", col: 9, row: 12 },
      { type: "pebbles", col: 7, row: 14 }, { type: "crack", col: 5, row: 16 }
    ],
    rows: [
      "#####++#####",
      "#..........#",
      "#..........#",
      "#..........#",
      "#..........#",
      "#..........#",
      "#....Z.....#",
      "#..........#",
      "#..........#",
      "#..........#",
      "#..........#",
      "+..........+",
      "+....S.....+",
      "#..........#",
      "#..........#",
      "#..........#",
      "#..........#",
      "#..........#",
      "#....Z.....#",
      "#..........#",
      "#..........#",
      "#..........#",
      "#..........#",
      "#..........#",
      "#####++#####"
    ]
  },
  {
    name: "dead-end-west",
    role: "normal",
    // A small chamber with one door, on the west wall.
    decor: [
      { type: "torch", col: 4, row: 0 }, { type: "torch", col: 12, row: 0 },
      { type: "crack", col: 2, row: 1 }, { type: "crack", col: 12, row: 4 },
      { type: "pebbles", col: 7, row: 5 }, { type: "crack", col: 10, row: 9 }
    ],
    rows: [
      "################",
      "#..............#",
      "#............C.#",
      "#..............#",
      "+........Z.....#",
      "+..............#",
      "#........Z.....#",
      "#..............#",
      "#..............#",
      "#..............#",
      "################"
    ]
  },
  {
    name: "dead-end-east",
    role: "normal",
    // A small chamber with one door, on the east wall.
    decor: [
      { type: "torch", col: 4, row: 0 }, { type: "torch", col: 12, row: 0 },
      { type: "crack", col: 1, row: 3 }, { type: "crack", col: 6, row: 4 }
    ],
    rows: [
      "################",
      "#..............#",
      "#.C............#",
      "#..............#",
      "#..............+",
      "#....J....J....+",
      "#..............#",
      "#..............#",
      "#..............#",
      "#..............#",
      "################"
    ]
  },
  {
    name: "dead-end-north",
    role: "normal",
    // A small chamber with one door, on the north wall.
    decor: [
      { type: "torch", col: 4, row: 0 }, { type: "torch", col: 12, row: 0 },
      { type: "crack", col: 8, row: 5 }, { type: "crack", col: 6, row: 7 },
      { type: "pebbles", col: 4, row: 8 }
    ],
    rows: [
      "#######++#######",
      "#..............#",
      "#..............#",
      "#..............#",
      "#..............#",
      "#....B....B....#",
      "#..............#",
      "#..............#",
      "#.......C......#",
      "#..............#",
      "################"
    ]
  },
  {
    name: "dead-end-south",
    role: "normal",
    // A small chamber with one door, on the south wall.
    decor: [
      { type: "torch", col: 4, row: 0 }, { type: "torch", col: 12, row: 0 },
      { type: "crack", col: 5, row: 2 }, { type: "pebbles", col: 11, row: 2 },
      { type: "crack", col: 11, row: 7 }, { type: "crack", col: 4, row: 8 }
    ],
    rows: [
      "################",
      "#..............#",
      "#.......C......#",
      "#..............#",
      "#..............#",
      "#......S.......#",
      "#..............#",
      "#..............#",
      "#..............#",
      "#..............#",
      "#######++#######"
    ]
  },
  {
    name: "bastion",
    role: "normal",
    // Four pillars with Peeper Jr. turrets in the corners, two Bouncers and two SparkBarks.
    decor: [
      { type: "torch", col: 7, row: 0 }, { type: "torch", col: 22, row: 0 },
      { type: "crack", col: 8, row: 1 }, { type: "crack", col: 12, row: 1 },
      { type: "pebbles", col: 22, row: 2 }, { type: "pebbles", col: 21, row: 3 },
      { type: "pebbles", col: 3, row: 4 }, { type: "crack", col: 19, row: 4 },
      { type: "pebbles", col: 10, row: 6 }, { type: "crack", col: 12, row: 7 },
      { type: "crack", col: 4, row: 8 }, { type: "pebbles", col: 21, row: 9 },
      { type: "crack", col: 15, row: 10 }, { type: "pebbles", col: 20, row: 10 },
      { type: "crack", col: 25, row: 11 }, { type: "pebbles", col: 27, row: 13 },
      { type: "pebbles", col: 23, row: 14 }, { type: "pebbles", col: 6, row: 15 }
    ],
    rows: [
      "##############++##############",
      "#............................#",
      "#............................#",
      "#..E..........T...........E..#",
      "#.....xx..............xx.....#",
      "#.....xx..............xx.....#",
      "#............................#",
      "+............................+",
      "+..........K......K..........+",
      "#............................#",
      "#............................#",
      "#.....xx..............xx.....#",
      "#.....xx..............xx.....#",
      "#..E...........T..........E..#",
      "#............................#",
      "#............................#",
      "##############++##############"
    ]
  },
  {
    name: "turret-gallery",
    role: "normal",
    // A row of pillars to hide behind, Peeper Jr. turrets on the north and south walls, SparkBarks between.
    decor: [
      { type: "torch", col: 8, row: 0 }, { type: "torch", col: 24, row: 0 },
      { type: "crack", col: 24, row: 2 }, { type: "crack", col: 3, row: 5 },
      { type: "pebbles", col: 23, row: 7 }, { type: "pebbles", col: 6, row: 9 },
      { type: "crack", col: 7, row: 10 }, { type: "pebbles", col: 11, row: 10 },
      { type: "crack", col: 13, row: 10 }, { type: "crack", col: 15, row: 10 },
      { type: "crack", col: 28, row: 10 }, { type: "crack", col: 18, row: 11 },
      { type: "pebbles", col: 4, row: 12 }, { type: "crack", col: 11, row: 13 }
    ],
    rows: [
      "###############++###############",
      "#..............................#",
      "#....E.....E........E.....E....#",
      "#..............................#",
      "#..............................#",
      "#.......x...x......x...x.......#",
      "+..............................+",
      "+.............T..T.............+",
      "#..............................#",
      "#.......x...x......x...x.......#",
      "#..............................#",
      "#..............................#",
      "#....E....................E....#",
      "#..............................#",
      "###############++###############"
    ]
  },
  {
    name: "killing-floor",
    role: "normal",
    // Wide open, with a lot of enemies of every kind.
    decor: [
      { type: "torch", col: 7, row: 0 }, { type: "torch", col: 21, row: 0 },
      { type: "pebbles", col: 8, row: 4 }, { type: "crack", col: 19, row: 5 },
      { type: "crack", col: 7, row: 7 }, { type: "pebbles", col: 10, row: 7 },
      { type: "crack", col: 3, row: 9 }, { type: "crack", col: 6, row: 13 }
    ],
    rows: [
      "#############++#############",
      "#..........................#",
      "#..........................#",
      "#....S....B...........S....#",
      "#..........................#",
      "#..........................#",
      "+............xx............+",
      "+.......Z....xx....Z.......+",
      "#..........................#",
      "#..........................#",
      "#..........................#",
      "#...T........S.........B...#",
      "#..........................#",
      "#..........................#",
      "#############++#############"
    ]
  },
  {
    name: "shield-maze",
    role: "normal",
    // Maze room with Blockettes. Each has its own route: the top middle chamber, the chamber on the
    // right, and one each along the left and right of the bottom.
    patrols: [
      [{ col: 10, row: 3 }, { col: 16, row: 3 }, { col: 16, row: 7 }, { col: 4, row: 7 }, { col: 4, row: 4 }, { col: 10, row: 4 }],
      [{ col: 25, row: 8 }, { col: 25, row: 2 }, { col: 21, row: 2 }, { col: 21, row: 4 }, { col: 25, row: 4 }],
      [{ col: 4, row: 11 }, { col: 4, row: 13 }, { col: 12, row: 13 }, { col: 12, row: 10 }],
      [{ col: 23, row: 11 }, { col: 23, row: 13 }, { col: 17, row: 13 }, { col: 17, row: 11 }]
    ],
    decor: [
      { type: "torch", col: 7, row: 0 }, { type: "torch", col: 21, row: 0 },
      { type: "pebbles", col: 9, row: 2 }, { type: "crack", col: 14, row: 2 },
      { type: "crack", col: 8, row: 4 }, { type: "crack", col: 19, row: 5 },
      { type: "crack", col: 1, row: 12 }, { type: "pebbles", col: 4, row: 12 },
      { type: "pebbles", col: 21, row: 12 }
    ],
    rows: [
      "#############++#############",
      "######...........###.......#",
      "######...........###.......#",
      "######....L......###.......#",
      "###..............###.......#",
      "###...................##...#",
      "+.....................##...#",
      "+.....................##...#",
      "#########.............##.L.#",
      "#########........###########",
      "#......##........###########",
      "#...L..##..............L...#",
      "#..........................#",
      "#..........................#",
      "#############++#############"
    ]
  },
];
