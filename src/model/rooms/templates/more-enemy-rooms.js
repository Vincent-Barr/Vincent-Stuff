// Everyday rooms for the Rackette and the Bomb Bat.
// Part of the pre-made room list: the legend and drawing rules are in ../room-templates.js.
// Load before ../room-templates.js, which joins every part into ROOM_TEMPLATES.
const ROOM_TEMPLATES_MORE_ENEMY = [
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
