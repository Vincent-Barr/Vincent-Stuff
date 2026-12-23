// Secret rooms. They have no open way in: the generator puts one against spots where other rooms
// could have had a door, and a bomb there opens it. Each gives one small heart berry per save.
const ROOM_TEMPLATES_SECRET = Object.freeze([
  {
    name: "secret-berry-nook",
    role: "secret",
    terrain: ["5#2+5#", "#10.#", "#10.#", "#10.#", "+10.+", "+10.+", "#10.#", "#10.#", "#10.#", "5#2+5#"],
    things: [ { type: "SmallBerry", col: 5, row: 4 }, { type: "Chest", col: 6, row: 6 } ],
    decor: [ { type: "torch", col: 3, row: 0 }, { type: "torch", col: 8, row: 0 } ]
  },
  {
    name: "secret-berry-vault",
    role: "secret",
    terrain: ["5#2+5#", "#10.#", "#10.#", "#10.#", "+10.+", "+10.+", "#10.#", "#10.#", "#10.#", "5#2+5#"],
    things: [ { type: "Chest", col: 2, row: 2 }, { type: "SmallBerry", col: 9, row: 7 } ],
    decor: [ { type: "torch", col: 3, row: 0 }, { type: "torch", col: 8, row: 0 } ]
  },
  {
    name: "secret-berry-cache",
    role: "secret",
    terrain: ["5#2+5#", "#10.#", "#10.#", "#10.#", "+10.+", "+10.+", "#10.#", "#10.#", "#10.#", "5#2+5#"],
    things: [ { type: "SmallBerry", col: 2, row: 7 }, { type: "Chest", col: 9, row: 2 }, { type: "Barrel", col: 9, row: 7 }, { type: "Barrel", col: 2, row: 2 } ],
    decor: [ { type: "torch", col: 3, row: 0 }, { type: "torch", col: 8, row: 0 } ]
  },
  {
    name: "secret-berry-den",
    role: "secret",
    terrain: ["5#2+5#", "#10.#", "#10.#", "#10.#", "+10.+", "+10.+", "#10.#", "#10.#", "#10.#", "5#2+5#"],
    things: [ { type: "SmallBerry", col: 6, row: 5 }, { type: "Chest", col: 5, row: 4 }, { type: "Keg", col: 2, row: 2 } ],
    decor: [ { type: "torch", col: 3, row: 0 }, { type: "torch", col: 8, row: 0 } ]
  }
]);
