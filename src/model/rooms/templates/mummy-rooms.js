// The Mummy rooms, for Water Dungeon and Fire Dungeon.
// Part of the pre-made room list: the legend and drawing rules are in ../room-templates.js.
// Load before ../room-templates.js, which joins every part into ROOM_TEMPLATES.
const ROOM_TEMPLATES_MUMMY = [
  {
    name: "crypt-wake",
    role: "normal",
    // A long hall. Three Mummies shamble in from the middle while a yellow Shadow Wizard fires down the
    // hall from behind a low wall. Shoot a Mummy down and its pile lies in the wizard's line: go in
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
    // A moat of pits around an island with a Mummy, crossed by four two-tile bridges, and two more Mummies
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
];
