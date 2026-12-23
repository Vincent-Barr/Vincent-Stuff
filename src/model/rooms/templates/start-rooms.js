// The two rooms a dungeon can begin in. Each has the way out to the overworld (=).
// Part of the pre-made room list: the legend and drawing rules are in ../room-templates.js.
// Load before ../room-templates.js, which joins every part into ROOM_TEMPLATES.
const ROOM_TEMPLATES_START = [
  {
    name: "start-hall",
    role: "start",
    // Four pillars, a door in the middle of every wall, and the way out to the overworld at the
    // bottom left. No enemies.
    decor: [
      { type: "torch", col: 7, row: 0 }, { type: "torch", col: 21, row: 0 },
      { type: "pebbles", col: 5, row: 1 }, { type: "pebbles", col: 7, row: 2 },
      { type: "crack", col: 12, row: 2 }, { type: "crack", col: 25, row: 2 },
      { type: "crack", col: 6, row: 3 }, { type: "pebbles", col: 15, row: 3 },
      { type: "pebbles", col: 17, row: 4 }, { type: "crack", col: 7, row: 7 },
      { type: "pebbles", col: 12, row: 8 }, { type: "pebbles", col: 3, row: 9 },
      { type: "crack", col: 23, row: 11 }, { type: "crack", col: 5, row: 12 },
      { type: "crack", col: 8, row: 12 }, { type: "crack", col: 7, row: 14 },
      { type: "pebbles", col: 16, row: 14 }, { type: "pebbles", col: 15, row: 15 }
    ],
    rows: [
      "#############++#############",
      "#..........................#",
      "#..........................#",
      "#..........................#",
      "#.....xx............xx.....#",
      "#.....xx............xx.....#",
      "#..........................#",
      "+..........................+",
      "+............@.............+",
      "#..........................#",
      "#..........................#",
      "#.....xx............xx.....#",
      "#.....xx............xx.....#",
      "#..........................#",
      "#..........................#",
      "#..........................#",
      "####==#######++#############"
    ]
  },
  {
    name: "start-cross",
    role: "start",
    // A pillar in the middle. The east and west doors are offset. The way out to the overworld is
    // at the bottom left.
    decor: [
      { type: "torch", col: 6, row: 0 }, { type: "torch", col: 18, row: 0 },
      { type: "crack", col: 11, row: 2 }, { type: "crack", col: 15, row: 3 },
      { type: "pebbles", col: 4, row: 6 }, { type: "crack", col: 9, row: 6 },
      { type: "crack", col: 21, row: 6 }, { type: "pebbles", col: 7, row: 10 },
      { type: "crack", col: 18, row: 11 }, { type: "crack", col: 19, row: 11 }
    ],
    rows: [
      "###########++###########",
      "#......................#",
      "#......................#",
      "#......................+",
      "#......................+",
      "#......................#",
      "#..........xx..........#",
      "#.....@....xx..........#",
      "#..........xx..........#",
      "+......................#",
      "+......................#",
      "#......................#",
      "#......................#",
      "#......................#",
      "####==#####++###########"
    ]
  },
];
