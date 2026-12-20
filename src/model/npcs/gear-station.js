// Weapon and gear stations: NPCs that sell upgrades for the weapons and armor the player has, for
// experience points (Thrills). An upgrade is a new technique for one item (see item-upgrades.js) and
// stays on that item. Nothing is charged but Thrills.
// No p5 drawing calls, so Jasmine can test it without a canvas.
// Load after npc.js, shop.js and item-upgrades.js (whose createNpcFromTemplate makes one), and before house.js.
//
// A gear station is written in an npcs list like a shopkeeper, with gearStation: true in place of a shop:
//   { name: "Tinkerer", col: 58, row: 60, dialogue: [...], gearStation: true }

class GearStation extends Npc {
  // Every weapon and piece of armor the player has: what is equipped first (melee, ranged, head, body,
  // legs), then what is in the bag. Each is { item, where }, where being "Worn" or "In bag".
  getOwnedItems(player) {
    const owned = [];
    for (const slot of ["melee", "projectile", "head", "body", "legs"]) {
      const item = player.inventory.getEquipped(slot);
      if (item !== null) {
        owned.push({ item, where: "Worn" });
      }
    }
    for (const entry of player.inventory.contents()) {
      if (entry.item instanceof Weapon || entry.item instanceof Armor) {
        owned.push({ item: entry.item, where: "In bag" });
      }
    }
    return owned;
  }

  // What there is to buy: one row for each upgrade that can go on each item the player has:
  // { item, itemName, where, id, name, description, cost, owned }.
  getRows(player) {
    const rows = [];
    for (const { item, where } of this.getOwnedItems(player)) {
      for (const id of getUpgradesForItem(item)) {
        const upgrade = ITEM_UPGRADES[id];
        rows.push({
          item,
          itemName: item.name,
          where,
          id,
          name: upgrade.name,
          description: upgrade.description,
          cost: upgrade.cost,
          owned: item.hasUpgrade(id)
        });
      }
    }
    return rows;
  }

  // Sells the player an upgrade for one of their items. Takes the Thrills and adds the upgrade
  // together, or does neither. Returns { success, reason, id, cost, itemName } where reason is "ok",
  // "xp" (not enough Thrills), "owned" (the item has it), "item" (it cannot go on that item, or the
  // player does not have the item) or "unknown" (no such upgrade).
  buy(player, item, upgradeId) {
    const failure = (reason, cost = 0) => ({
      success: false, reason, id: upgradeId, cost, itemName: item ? item.name : ""
    });
    if (!isItemUpgradeId(upgradeId)) {
      return failure("unknown");
    }
    if (!item || !canUpgradeItem(item, upgradeId)
        || !this.getOwnedItems(player).some((entry) => entry.item === item)) {
      return failure("item");
    }
    if (item.hasUpgrade(upgradeId)) {
      return failure("owned");
    }
    const cost = ITEM_UPGRADES[upgradeId].cost;
    if (!player.profile.spendXp(cost)) {
      return failure("xp", cost);
    }
    item.addUpgrade(upgradeId);
    return { success: true, reason: "ok", id: upgradeId, cost, itemName: item.name };
  }
}
