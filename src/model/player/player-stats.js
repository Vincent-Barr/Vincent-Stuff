// Player constants shared by every class. There are no stats to level up: damage comes from the
// weapon, and max health grows only from heart berries (see Profile). No p5 drawing calls, so Jasmine
// can test it without a canvas. Load this before player.js in index.html.

// The elements. A class is one of them, and so is a weapon's element, a status effect and an
// enemy's weakness or resistance.
const ELEMENTS = Object.freeze(["Fire", "Ice", "Mind", "Plant", "Water", "Plasma"]);

const HEART_HEALTH = 2; // one heart is this much health
const BASE_HEALTH = 8; // every player starts with four hearts
const MAX_HEARTS = 10; // heart berries stop adding health here
const BASE_SPEED = 2; // pixels per frame at 60 fps
const BERRIES_PER_HEART = 4; // this many small heart berries make one new heart
