// Random gear for chests, rolled like weapons: the same rarity odds, then a name. No p5 drawing
// calls. Load after items.js, rng.js and weapon-gen.js.

const GEAR_BASES = Object.freeze([
  { id: "hood", name: "Hood", type: Helmet },
  { id: "robe", name: "Robe", type: ChestArmor },
  { id: "leggings", name: "Leggings", type: LegArmor }
]);
// Legendary gear is named for its age. Gear has no numbers of its own: it will get effects instead
// (see the design doc).
const GEAR_UNIQUE_NAME = "Ancient";

function generateArmor(rng, { depth = 1, source = "chest", floor = "common" } = {}) {
  const rarity = rollRarity(rng, { depth, source, floor });
  const base = pick(GEAR_BASES, rng);
  const piece = new base.type({
    id: "generated-" + base.id,
    name: rarity.uniques > 0 ? GEAR_UNIQUE_NAME + " " + base.name : base.name
  });
  piece.rarity = rarity.id;
  return piece;
}
