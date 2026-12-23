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
];
