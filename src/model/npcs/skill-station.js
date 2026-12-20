// Skill stations: NPCs that sell skill upgrades for experience points (Thrills). An upgrade is a new
// technique for a skill the player has (see skill-upgrades.js). What the player has bought lives in
// the Profile, so it carries over between runs; nothing is charged but Thrills.
// No p5 drawing calls, so Jasmine can test it without a canvas.
// Load after npc.js and shop.js (whose createNpcFromTemplate makes one), and before house.js.
//
// A skill station is written in an npcs list like a shopkeeper, with skillStation: true in place of a shop:
//   { name: "Mentor", col: 54, row: 60, dialogue: [...], skillStation: true }

class SkillStation extends Npc {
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
