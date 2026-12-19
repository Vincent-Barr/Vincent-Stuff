// Random gear for chests, rolled like weapons: the same rarity odds, then affixes. No p5 drawing
// calls. Load after items.js, rng.js and weapon-gen.js.

const GEAR_BASES = Object.freeze([
  { id: "hood", name: "Hood", type: Helmet },
  { id: "robe", name: "Robe", type: ChestArmor },
  { id: "leggings", name: "Leggings", type: LegArmor }
]);
const GEAR_BASE_DEFENSE = 1; // kept low: defense comes straight off every hit

// At most one of each group. There are no stat bonuses any more, so defense is all that is left to roll;
// gear will get effects instead (see the design doc).
const GEAR_AFFIXES = Object.freeze([
  { name: "Sturdy", group: "sturdy", defense: 1 }
]);
// Legendary gear gets this on top.
const GEAR_UNIQUE = Object.freeze({ name: "Ancient", defense: 1 });

function generateArmor(rng, { depth = 1, source = "chest", floor = "common" } = {}) {
  const rarity = rollRarity(rng, { depth, source, floor });
  const base = pick(GEAR_BASES, rng);
  const affixes = rarity.uniques > 0 ? [GEAR_UNIQUE] : [];
  let pool = GEAR_AFFIXES;
  for (let i = 0; i < rarity.affixes && pool.length > 0; i++) {
    const affix = pick(pool, rng);
    affixes.push(affix);
    pool = pool.filter((a) => a.group !== affix.group);
  }
  let defense = GEAR_BASE_DEFENSE;
  for (const affix of affixes) {
    defense += affix.defense || 0;
  }
  const prefixes = affixes.filter((a) => !a.suffix).map((a) => a.name);
  const suffixes = affixes.filter((a) => a.suffix).map((a) => a.name);
  const piece = new base.type({
    id: "generated-" + base.id,
    name: [...prefixes, base.name, ...suffixes].join(" "),
    defense
  });
  piece.rarity = rarity.id;
  return piece;
}
