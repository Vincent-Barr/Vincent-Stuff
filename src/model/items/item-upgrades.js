// Weapon and gear upgrades: new techniques for one weapon or one piece of armor, bought at a weapon and
// gear station with experience points (Thrills). The ids of the upgrades an item has are kept on the
// item itself (item.upgrades), so they go with it into the bag, onto the player and into a save, and are
// lost with it. No p5 drawing calls, so Jasmine can test it without a canvas.
// Load after items.js and player-inventory.js (equipmentNameForItem).
//
// To add an upgrade, add a row to ITEM_UPGRADES:
//   applies         what it can go on: "weapon" (any weapon), "melee", "projectile" (a ranged weapon),
//                   or an armor slot: "head", "body" or "legs"
//   name, description   what the player is told
//   cost            Thrills it costs
//   fits            (optional) a function of the item that says whether this one can go on it
// then make the code check item.hasUpgrade(id) (weapons) or player.hasGearUpgrade(id) (worn armor)
// where the upgrade changes what happens.

const ITEM_UPGRADES = Object.freeze({
  attuned: Object.freeze({
    applies: "weapon",
    fits: (item) => item.element === null, // a weapon with an element of its own has no use for it
    name: "Attuned",
    description: "A weapon with no element of its own takes yours: its hits carry your element's effect.",
    cost: 100
  }),
  piercing: Object.freeze({
    applies: "projectile",
    name: "Piercing",
    description: "Its shots pass through one more enemy.",
    cost: 80
  }),
  seeking: Object.freeze({
    applies: "projectile",
    name: "Seeking",
    description: "Its shots curve toward the nearest enemy.",
    cost: 100
  }),
  boomerang: Object.freeze({
    applies: "projectile",
    name: "Boomerang",
    description: "Its shots fly out, turn around and come back, hurting enemies on the way both ways.",
    cost: 120
  }),
  brightHat: Object.freeze({
    applies: "head",
    name: "Bright Hat",
    description: "Every element's effect you cause lasts half as long again.",
    cost: 80
  }),
  thornRobe: Object.freeze({
    applies: "body",
    name: "Thorns",
    description: "When you are hit, the enemies around you catch your element's effect.",
    cost: 120
  }),
  springLegs: Object.freeze({
    applies: "legs",
    name: "Spring Legs",
    description: "You jump half as high again.",
    cost: 80
  })
});

const ITEM_UPGRADE_IDS = Object.freeze(Object.keys(ITEM_UPGRADES));

const SEEKING_HOMING = 0.04; // radians per frame a Seeking shot can turn
const BOOMERANG_RANGE = 240; // pixels a Boomerang shot flies out when its weapon has no range of its own
const BRIGHT_HAT_BONUS = 1.5; // how much longer an element's effect lasts
const SPRING_LEGS_JUMP = 1.22; // times the jump speed, which is about half as high again

function isItemUpgradeId(upgradeId) {
  return Object.prototype.hasOwnProperty.call(ITEM_UPGRADES, upgradeId);
}

// True when the upgrade can go on this item (it does not matter whether the item has it already).
function canUpgradeItem(item, upgradeId) {
  if (!isItemUpgradeId(upgradeId)) {
    return false;
  }
  const upgrade = ITEM_UPGRADES[upgradeId];
  if (upgrade.fits !== undefined && !upgrade.fits(item)) {
    return false;
  }
  if (upgrade.applies === "weapon") {
    return item instanceof Weapon;
  }
  return (item instanceof Weapon || item instanceof Armor) && equipmentNameForItem(item) === upgrade.applies;
}

// The ids of the upgrades that can go on this item, in the order they are listed above.
function getUpgradesForItem(item) {
  return ITEM_UPGRADE_IDS.filter((id) => canUpgradeItem(item, id));
}

// Changes a new shot for the upgrades of the weapon that fired it.
function applyWeaponUpgrades(shot, weapon) {
  if (weapon.hasUpgrade("piercing")) {
    shot.pierce += 1;
  }
  if (weapon.hasUpgrade("seeking")) {
    shot.homing = Math.max(shot.homing, SEEKING_HOMING);
  }
  if (weapon.hasUpgrade("boomerang")) {
    shot.returns = true;
    if (shot.range <= 0) {
      shot.range = BOOMERANG_RANGE;
    }
  }
}
