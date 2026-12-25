// Key rooms (each holds a key, k) and chest rooms (each holds a locked chest, $).
// Part of the pre-made room list: the legend and drawing rules are in ../room-templates.js.
// Load before ../room-templates.js, which joins every part into ROOM_TEMPLATES.
const ROOM_TEMPLATES_KEY_CHEST = [
  {
    name: "key-hall",
    role: "key",
    // A key in the middle of a hall, with a Ghoul in each corner.
    decor: [
      { type: "torch", col: 6, row: 0 }, { type: "torch", col: 18, row: 0 },
      { type: "pebbles", col: 7, row: 2 }, { type: "crack", col: 11, row: 3 },
      { type: "crack", col: 5, row: 4 }, { type: "crack", col: 5, row: 5 },
      { type: "pebbles", col: 15, row: 5 }, { type: "crack", col: 3, row: 6 },
      { type: "pebbles", col: 18, row: 6 }, { type: "crack", col: 8, row: 8 },
      { type: "pebbles", col: 14, row: 8 }, { type: "crack", col: 15, row: 8 },
      { type: "pebbles", col: 6, row: 9 }, { type: "pebbles", col: 15, row: 9 },
      { type: "pebbles", col: 9, row: 10 }, { type: "pebbles", col: 1, row: 11 }
    ],
    rows: [
      "###########++###########",
      "#......................#",
      "#..Z................Z..#",
      "#......................#",
      "#......................#",
      "+......................+",
      "+..........k...........+",
      "#......................#",
      "#......................#",
      "#......................#",
      "#..Z................Z..#",
      "#......................#",
      "###########++###########"
    ]
  },
  {
    name: "key-pillars",
    role: "key",
    // The key between four pillars, with Skeletons shooting from the corners.
    decor: [
      { type: "torch", col: 5, row: 0 }, { type: "torch", col: 15, row: 0 },
      { type: "crack", col: 16, row: 2 }, { type: "pebbles", col: 5, row: 3 },
      { type: "crack", col: 5, row: 7 }, { type: "crack", col: 14, row: 13 }
    ],
    rows: [
      "#########++#########",
      "#..................#",
      "#..................#",
      "#...S..........S...#",
      "#..................#",
      "#..................#",
      "+.......x...x......+",
      "+.........k........+",
      "#.......x...x......#",
      "#..................#",
      "#..................#",
      "#...S..........S...#",
      "#..................#",
      "#..................#",
      "####################"
    ]
  },
  {
    name: "key-pit-ledge",
    role: "key",
    // The key on a ledge ringed by pits, with one way across. Bats fly over the pits.
    decor: [
      { type: "torch", col: 5, row: 0 }, { type: "torch", col: 16, row: 0 },
      { type: "pebbles", col: 17, row: 1 }, { type: "pebbles", col: 10, row: 2 },
      { type: "pebbles", col: 12, row: 5 }, { type: "pebbles", col: 6, row: 8 },
      { type: "pebbles", col: 20, row: 8 }, { type: "crack", col: 2, row: 9 }
    ],
    rows: [
      "##########++##########",
      "#....................#",
      "#...B............B...#",
      "#......oooooooo......#",
      "#......o......o......#",
      "+.............o......+",
      "+..........k..o......+",
      "#......o......o......#",
      "#......o......o......#",
      "#......oooooooo......#",
      "#...B............B...#",
      "#....................#",
      "######################"
    ]
  },
  {
    name: "chest-vault",
    role: "chest",
    // A locked chest in the middle of a room, with four Ghouls.
    decor: [
      { type: "torch", col: 5, row: 0 }, { type: "torch", col: 15, row: 0 },
      { type: "crack", col: 3, row: 3 }, { type: "crack", col: 8, row: 3 },
      { type: "crack", col: 12, row: 4 }, { type: "crack", col: 10, row: 5 },
      { type: "pebbles", col: 15, row: 5 }, { type: "crack", col: 8, row: 11 },
      { type: "pebbles", col: 11, row: 11 }
    ],
    rows: [
      "####################",
      "#..................#",
      "#..................#",
      "#.....Z......Z.....#",
      "#..................#",
      "+..................+",
      "+.........$........+",
      "#..................#",
      "#..................#",
      "#.....Z......Z.....#",
      "#..................#",
      "#..................#",
      "####################"
    ]
  },
  {
    name: "chest-pillars",
    role: "chest",
    // The chest between four pillars, with Peeper Jr. turrets in the corners and Skeletons.
    decor: [
      { type: "torch", col: 6, row: 0 }, { type: "torch", col: 18, row: 0 },
      { type: "pebbles", col: 12, row: 1 }, { type: "pebbles", col: 7, row: 2 },
      { type: "crack", col: 20, row: 2 }, { type: "crack", col: 15, row: 4 },
      { type: "crack", col: 9, row: 5 }, { type: "pebbles", col: 9, row: 7 },
      { type: "pebbles", col: 11, row: 9 }, { type: "crack", col: 11, row: 10 },
      { type: "pebbles", col: 4, row: 12 }, { type: "crack", col: 5, row: 13 }
    ],
    rows: [
      "###########++###########",
      "#......................#",
      "#......................#",
      "#..E................E..#",
      "#......................#",
      "#.........x...x........#",
      "+......................+",
      "+......S....$...S......+",
      "#......................#",
      "#.........x...x........#",
      "#......................#",
      "#..E................E..#",
      "#......................#",
      "#......................#",
      "###########++###########"
    ]
  },
  {
    name: "chest-moat",
    role: "chest",
    // The chest on an island ringed by pits, with one way across. Yellow wizards and Spark Barks guard it.
    decor: [
      { type: "torch", col: 6, row: 0 }, { type: "torch", col: 19, row: 0 },
      { type: "crack", col: 2, row: 2 }, { type: "crack", col: 5, row: 3 },
      { type: "pebbles", col: 3, row: 5 }, { type: "crack", col: 12, row: 5 },
      { type: "crack", col: 23, row: 5 }, { type: "crack", col: 10, row: 6 },
      { type: "crack", col: 24, row: 9 }, { type: "crack", col: 24, row: 12 }
    ],
    rows: [
      "############++############",
      "#........................#",
      "#........................#",
      "#...Y................Y...#",
      "#........oooooooo........#",
      "#........o......o........#",
      "+........o......o........+",
      "+........o..$...o........+",
      "#........o......o........#",
      "#........o......o........#",
      "#........ooo..ooo........#",
      "#...T................T...#",
      "#........................#",
      "#........................#",
      "##########################"
    ]
  },
  {
    name: "chest-chamber",
    role: "chest",
    decor: [
      { type: "pebbles", col: 11, row: 2 }, { type: "pebbles", col: 20, row: 3 },
      { type: "pebbles", col: 29, row: 3 }, { type: "pebbles", col: 26, row: 4 },
      { type: "pebbles", col: 24, row: 5 }, { type: "crack", col: 33, row: 7 },
      { type: "pebbles", col: 21, row: 8 }, { type: "crack", col: 4, row: 9 },
      { type: "crack", col: 33, row: 9 }, { type: "crack", col: 2, row: 11 },
      { type: "crack", col: 35, row: 11 }, { type: "crack", col: 30, row: 12 },
      { type: "crack", col: 33, row: 12 }, { type: "crack", col: 26, row: 13 },
      { type: "pebbles", col: 7, row: 14 }, { type: "crack", col: 9, row: 14 },
      { type: "pebbles", col: 29, row: 14 }, { type: "pebbles", col: 33, row: 14 },
      { type: "crack", col: 5, row: 15 }, { type: "pebbles", col: 13, row: 16 },
      { type: "crack", col: 6, row: 17 }, { type: "pebbles", col: 7, row: 17 },
      { type: "pebbles", col: 15, row: 19 }, { type: "pebbles", col: 29, row: 19 },
      { type: "crack", col: 9, row: 20 }, { type: "crack", col: 19, row: 20 },
      { type: "crack", col: 10, row: 21 }, { type: "pebbles", col: 13, row: 21 },
      { type: "pebbles", col: 16, row: 22 }
    ],
    rows: [
      "########################################",
      "########oooooooooooooooooooooooo########",
      "########oL.....................o########",
      "########o......................o########",
      "########o......................o########",
      "#oooooooo......................oooooooo#",
      "#..........xxxxxxxxxxxxxxxxxx..........#",
      "#..........xxxxxxxxxxxxxxxxxx..........#",
      "#..........xx..............xx..........#",
      "#..........xx..............xx..........#",
      "#..........xx..............xx..........#",
      "+..........xx..............xx..........+",
      "+..........xx......$.......xx..........+",
      "#..........xx..............xx..........#",
      "#..........xx..............xx..........#",
      "#..........xx..............xx..........#",
      "#..........xx..............xx..........#",
      "#..........xxxxxxxx..xxxxxxxx..........#",
      "#..........xxxxxxxx..xxxxxxxx..........#",
      "#oooooooo......................oooooooo#",
      "########o......................o########",
      "########o......................o########",
      "########o......................o########",
      "########oooooooooooooooooooooooo########",
      "########################################"
    ],
    patrols: [ [ { col: 9, row: 2 }, { col: 9, row: 3 }, { col: 9, row: 4 }, { col: 9, row: 5 }, { col: 9, row: 6 }, { col: 8, row: 6 }, { col: 7, row: 6 }, { col: 6, row: 6 }, { col: 5, row: 6 }, { col: 4, row: 6 }, { col: 3, row: 6 }, { col: 2, row: 6 }, { col: 1, row: 6 }, { col: 1, row: 7 }, { col: 1, row: 8 }, { col: 1, row: 9 }, { col: 1, row: 10 }, { col: 1, row: 11 }, { col: 1, row: 12 }, { col: 1, row: 13 }, { col: 1, row: 14 }, { col: 1, row: 15 }, { col: 1, row: 16 }, { col: 1, row: 17 }, { col: 1, row: 18 }, { col: 2, row: 18 }, { col: 3, row: 18 }, { col: 4, row: 18 }, { col: 5, row: 18 }, { col: 6, row: 18 }, { col: 7, row: 18 }, { col: 8, row: 18 }, { col: 9, row: 18 }, { col: 9, row: 19 }, { col: 9, row: 20 }, { col: 9, row: 21 }, { col: 9, row: 22 }, { col: 10, row: 22 }, { col: 11, row: 22 }, { col: 12, row: 22 }, { col: 13, row: 22 }, { col: 14, row: 22 }, { col: 15, row: 22 }, { col: 16, row: 22 }, { col: 17, row: 22 }, { col: 18, row: 22 }, { col: 19, row: 22 }, { col: 20, row: 22 }, { col: 21, row: 22 }, { col: 22, row: 22 }, { col: 23, row: 22 }, { col: 24, row: 22 }, { col: 25, row: 22 }, { col: 26, row: 22 }, { col: 27, row: 22 }, { col: 28, row: 22 }, { col: 29, row: 22 }, { col: 30, row: 22 }, { col: 30, row: 21 }, { col: 30, row: 20 }, { col: 30, row: 19 }, { col: 30, row: 18 }, { col: 31, row: 18 }, { col: 32, row: 18 }, { col: 33, row: 18 }, { col: 34, row: 18 }, { col: 35, row: 18 }, { col: 36, row: 18 }, { col: 37, row: 18 }, { col: 38, row: 18 }, { col: 38, row: 17 }, { col: 38, row: 16 }, { col: 38, row: 15 }, { col: 38, row: 14 }, { col: 38, row: 13 }, { col: 38, row: 12 }, { col: 38, row: 11 }, { col: 38, row: 10 }, { col: 38, row: 9 }, { col: 38, row: 8 }, { col: 38, row: 7 }, { col: 38, row: 6 }, { col: 37, row: 6 }, { col: 36, row: 6 }, { col: 35, row: 6 }, { col: 34, row: 6 }, { col: 33, row: 6 }, { col: 32, row: 6 }, { col: 31, row: 6 }, { col: 30, row: 6 }, { col: 30, row: 5 }, { col: 30, row: 4 }, { col: 30, row: 3 }, { col: 30, row: 2 }, { col: 29, row: 2 }, { col: 28, row: 2 }, { col: 27, row: 2 }, { col: 26, row: 2 }, { col: 25, row: 2 }, { col: 24, row: 2 }, { col: 23, row: 2 }, { col: 22, row: 2 }, { col: 21, row: 2 }, { col: 20, row: 2 }, { col: 19, row: 2 }, { col: 18, row: 2 }, { col: 17, row: 2 }, { col: 16, row: 2 }, { col: 15, row: 2 }, { col: 14, row: 2 }, { col: 13, row: 2 }, { col: 12, row: 2 }, { col: 11, row: 2 }, { col: 10, row: 2 } ] ]
  },
  {
    name: "wizard-fort",
    role: "chest",
    decor: [
      { type: "torch", col: 7, row: 0 }, { type: "torch", col: 22, row: 0 },
      { type: "crack", col: 15, row: 1 }, { type: "crack", col: 10, row: 2 },
      { type: "crack", col: 26, row: 3 }, { type: "pebbles", col: 14, row: 4 },
      { type: "crack", col: 20, row: 4 }, { type: "pebbles", col: 11, row: 8 },
      { type: "crack", col: 22, row: 8 }, { type: "pebbles", col: 23, row: 11 },
      { type: "crack", col: 28, row: 12 }, { type: "crack", col: 13, row: 15 },
      { type: "crack", col: 24, row: 16 }, { type: "crack", col: 27, row: 16 },
      { type: "crack", col: 21, row: 17 }, { type: "crack", col: 15, row: 18 },
      { type: "pebbles", col: 27, row: 18 }
    ],
    rows: [
      "##############################",
      "#####........x...............#",
      "#######......x...............#",
      "#######......................#",
      "#######.........P............#",
      "#$#####......................#",
      "#.#####xxxxxx..P........xxxxx#",
      "#..........Y.................#",
      "#..G.........................#",
      "#..........Y.................+",
      "#..G........Y................+",
      "#............................#",
      "#..........Y.................#",
      "#.#####xxxxxx..P........xxxxx#",
      "#.#####......................#",
      "#######.........P............#",
      "#######......................#",
      "#######......x...............#",
      "#####........x...............#",
      "##############################"
    ]
  },
  {
    name: "big-jelly-bounce",
    role: "key",
    decor: [
      { type: "torch", col: 6, row: 0 }, { type: "torch", col: 17, row: 0 },
      { type: "pebbles", col: 11, row: 1 }, { type: "pebbles", col: 6, row: 2 },
      { type: "crack", col: 16, row: 2 }, { type: "pebbles", col: 13, row: 4 },
      { type: "crack", col: 19, row: 5 }, { type: "pebbles", col: 17, row: 9 },
      { type: "crack", col: 3, row: 11 }, { type: "pebbles", col: 12, row: 11 },
      { type: "crack", col: 13, row: 11 }
    ],
    rows: [
      "###########++##########",
      "##...................##",
      "#.....................#",
      "#...M.............M...#",
      "#.....................#",
      "#.....................#",
      "+..........k..........+",
      "+.....................+",
      "#.....................#",
      "#...M.............M...#",
      "#.....................#",
      "#.....................#",
      "##...................##",
      "###########++##########"
    ]
  },
];
