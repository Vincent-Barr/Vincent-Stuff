// The NPCs who sell things for experience points (Thrills): the checkpoint keeper, the skill
// station and the weapon and gear station. Each is picked in an npcs list by its own flag:
//   { name: "Keeper", col: 54, row: 68, checkpoint: true }
//   { name: "Mentor", col: 54, row: 60, dialogue: [...], skillStation: true }
//   { name: "Tinkerer", col: 54, row: 64, dialogue: [...], gearStation: true }
// What a skill upgrade buys is in skill-upgrades.js and lives in the Profile, so it carries over
// between runs. A gear upgrade is in item-upgrades.js and stays on that item. The checkpoint itself
// is in checkpoint.js. No p5 drawing calls, so Jasmine can test it without a canvas.
// Load after npc.js.

// ===== Checkpoint keeper =====

class CheckpointKeeper extends Npc {
  // Says reply once when there is one (the result of a purchase), else makes the offer.
  getDialoguePages() {
    if (this.reply) {
      const reply = this.reply;
      this.reply = null;
      return [reply];
    }
    return [{
      text: "Give me your Thrills and I will remember you. One death, then you need a new one.",
      choices: [
        { label: "Buy a checkpoint (" + CHECKPOINT_PRICE + " Thrills)", action: "checkpoint" },
        { label: "Not now", action: "end" }
      ]
    }];
  }
}

// ===== Skill station =====

class SkillStation extends Npc {
  get talkEndAction() {
    return "skills";
  }

  // What there is to buy: one row for each upgrade of a skill the player has, grouped by skill in the order
  // the player learned them: { id, skill, skillName, name, description, cost, owned }.
  getRows(player) {
    const profile = player.profile;
    const rows = [];
    for (const skillId of profile.unlockedSkills) {
      if (!Object.prototype.hasOwnProperty.call(SKILL_DEFS, skillId)) {
        continue;
      }
      for (const id of getUpgradesForSkill(skillId)) {
        const upgrade = SKILL_UPGRADES[id];
        rows.push({
          id,
          skill: skillId,
          skillName: SKILL_DEFS[skillId].name,
          name: upgrade.name,
          description: upgrade.description,
          cost: upgrade.cost,
          owned: profile.hasSkillUpgrade(id)
        });
      }
    }
    return rows;
  }

  // Sells the player an upgrade. Takes the Thrills and adds the upgrade together, or does neither.
  // Returns { success, reason, id, cost } where reason is "ok", "xp" (not enough Thrills), "owned",
  // "skill" (the player does not have that skill) or "unknown" (no such upgrade).
  buy(player, upgradeId) {
    const profile = player.profile;
    if (!isSkillUpgradeId(upgradeId)) {
      return { success: false, reason: "unknown", id: upgradeId, cost: 0 };
    }
    const upgrade = SKILL_UPGRADES[upgradeId];
    if (profile.hasSkillUpgrade(upgradeId)) {
      return { success: false, reason: "owned", id: upgradeId, cost: 0 };
    }
    if (!profile.hasSkill(upgrade.skill)) {
      return { success: false, reason: "skill", id: upgradeId, cost: 0 };
    }
    if (!profile.spendXp(upgrade.cost)) {
      return { success: false, reason: "xp", id: upgradeId, cost: upgrade.cost };
    }
    profile.addSkillUpgrade(upgradeId);
    return { success: true, reason: "ok", id: upgradeId, cost: upgrade.cost };
  }
}

// ===== Weapon and gear station =====

class GearStation extends Npc {
  get talkEndAction() {
    return "gear";
  }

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
