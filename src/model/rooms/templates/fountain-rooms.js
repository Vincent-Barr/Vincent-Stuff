// Fountain rooms, where the glass is filled. A dungeon builds in one of them, on top of its room count.
const ROOM_TEMPLATES_FOUNTAIN = Object.freeze([
  {
    name: "fountain-heart",
    role: "fountain",
    terrain: ["5#2+5#", "#10.#", "#10.#", "#10.#", "+10.+", "+10.+", "#10.#", "#10.#", "#10.#", "5#2+5#"],
    things: [ { type: "HeartFountain", col: 6, row: 3 } ],
    decor: [ { type: "torch", col: 3, row: 0 }, { type: "torch", col: 8, row: 0 } ]
  },
  {
    name: "fountain-fury",
    role: "fountain",
    terrain: ["5#2+5#", "#10.#", "#10.#", "#10.#", "+10.+", "+10.+", "#10.#", "#10.#", "#10.#", "5#2+5#"],
    things: [ { type: "FuryFountain", col: 6, row: 3 } ],
    decor: [ { type: "torch", col: 3, row: 0 }, { type: "torch", col: 8, row: 0 } ]
  },
  {
    name: "fountain-swift",
    role: "fountain",
    terrain: ["5#2+5#", "#10.#", "#10.#", "#10.#", "+10.+", "+10.+", "#10.#", "#10.#", "#10.#", "5#2+5#"],
    things: [ { type: "SwiftFountain", col: 6, row: 3 } ],
    decor: [ { type: "torch", col: 3, row: 0 }, { type: "torch", col: 8, row: 0 } ]
  }
]);
