// The two rooms a dungeon can begin in. Each has the way out to the overworld (=).
// Part of the pre-made room list: the legend and drawing rules are in ../room-templates.js.
// Load before ../room-templates.js, which joins every part into ROOM_TEMPLATES.
const ROOM_TEMPLATES_START = [
  {
    name: "start-hall",
    role: "start",
    // Four pillars, a door in the middle of every wall, and the way out to the overworld at the
    // bottom left. No enemies.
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
