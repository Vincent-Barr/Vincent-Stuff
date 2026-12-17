// Everyday rooms for the Rackette and the Bomb Bat.
// Part of the pre-made room list: the legend and drawing rules are in ../room-templates.js.
// Load before ../room-templates.js, which joins every part into ROOM_TEMPLATES.
const ROOM_TEMPLATES_MORE_ENEMY = [
  {
    name: "racket-court",
    role: "normal",
    // Two Rackettes going round the room, with a net of blocks down the middle.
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
