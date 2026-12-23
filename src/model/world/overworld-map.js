// The three overworlds, one before each dungeon: the round clearings the player walks between the
// dungeons in. Each is the same every run (only the dungeons are random). The first is where the
// run starts; the player comes into the next one through the boss room's door of the dungeon
// before it, standing on its @. From an overworld the player walks into its dungeon or into a
// house, and the camera follows them across it (see camera.js).
//
// Legend
//   #  forest (wall). The clearing is drawn as a circle with # all around it.
//   .  grass     x  a tree or rock (an obstacle)     @  where the player starts (exactly one)
//   D  a dungeon entrance. Each touching group of D is one entrance; walking onto it goes in.
//   h  the roof and walls of a house (solid)
//   1-9  a house's door. Two side by side, in the house's bottom row. The digit says which house
//      in the houses list below it opens, so the digit has to match that house's id.
//   The tile just south of every entrance and house door must be grass: that is where the player
//   stands when they come back out.
// theme ("meadow", "autumn" or "ashen") picks the colors the view draws the overworld in.
// Every row must be the same length, the outer ring must be all #, and the grass must be in one
// piece. validateOverworldTemplate() checks all of it, and the specs run it.
//
// npcs: { name, col, row, dialogue } stands on grass at that tile, and talks when the player
// presses E or F next to it. Houses have their own npcs, with col and row inside the house.
// NPCs are solid, so keep them off and away from doors, entrances and the start, and out of
// one-tile-wide ways through; validation reports one that would block the player.
// dialogue is a list of pages, or { first: [pages], repeat: [pages] } to say something else
// once the player has heard the first pages this run. A page is a string, or a page with
// choices (see dialogue.js):
//   { id: "ask", text: "Need anything?", choices: [
//       { label: "Show me your wares", action: "shop" },   // opens the shop (merchants only)
//       { label: "Tell me about the cave", goto: "cave" }, // jumps to the page with id "cave"
//       { label: "Goodbye", action: "end" } ] }            // closes the dialogue
// Keep a page to about three lines; the box grows for longer ones. Looks: see npcs/npc-life.js.
// A house's shopkeeper is an NPC with its own shop: { stock } (see shop.js): talking to them opens it.

// The overworlds in the order the run visits them. Each is in its own file (overworld-*.js), loaded before this one.
const OVERWORLD_TEMPLATES = Object.freeze([
  OVERWORLD_FIRST_MEADOW,
  OVERWORLD_AUTUMN_HOLLOW,
  OVERWORLD_ASHEN_PEAK
]);

// The first overworld, the one the run starts in.
const OVERWORLD_TEMPLATE = OVERWORLD_TEMPLATES[0];
