// The Mummy rooms, for Sunken Crypt and Ember Vault.
// Part of the pre-made room list: the legend and drawing rules are in ../room-templates.js.
// Load before ../room-templates.js, which joins every part into ROOM_TEMPLATES.
const ROOM_TEMPLATES_MUMMY = [
  {
    name: "crypt-wake",
    role: "normal",
    // A long hall. Three Mummies shamble in from the middle while a yellow Shadow Wizard fires down the
    // hall from behind a low wall. Shoot a Mummy down and its pile lies in the wizard's line: go in
    // for the finishing blow, or let it get up again.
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
