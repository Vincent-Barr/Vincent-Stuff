// Skill upgrades: new techniques for a skill the player has, bought at a skill station with
// experience points (Thrills). Which ones the player owns lives in the Profile (skillUpgrades), so
// they carry over between runs and are wiped with the rest of the progress.
// No p5 drawing calls, so Jasmine can test it without a canvas. Load after skills.js.
//
// To add an upgrade, add a row to SKILL_UPGRADES:
//   skill           the id of the skill it belongs to (a key of SKILL_DEFS)
//   name, description   what the player is told
//   cost            Thrills it costs
// then make the skill check player.hasSkillUpgrade(id) where the upgrade changes what it does.

const SKILL_UPGRADES = Object.freeze({
  airDash: Object.freeze({
    skill: "dash",
    name: "Air Dash",
    description: "Dash while jumping.",
    cost: 60
  }),
  elementDash: Object.freeze({
    skill: "dash",
    name: "Element Dash",
    description: "Enemies you dash through catch your element's effect: burning, slowed or stunned.",
    cost: 120
  }),
  airFlash: Object.freeze({
    skill: "flash",
    name: "Air Flash",
    description: "Flash while jumping.",
    cost: 60
  }),
  elementFlash: Object.freeze({
    skill: "flash",
    name: "Element Flash",
    description: "Enemies stunned by the flash also catch your element's effect.",
    cost: 120
  }),
  airDrill: Object.freeze({
    skill: "drill",
    name: "Air Drill",
    description: "Drill while jumping: you land and burrow at once.",
    cost: 60
  }),
  elementDrill: Object.freeze({
    skill: "drill",
    name: "Element Drill",
    description: "Coming back up bursts your element's effect onto the enemies around you.",
    cost: 120
  }),
  strongMend: Object.freeze({
    skill: "mend",
    name: "Strong Mend",
    description: "Mend restores a full heart instead of half a heart.",
    cost: 100
  }),
  elementMend: Object.freeze({
    skill: "mend",
    name: "Element Mend",
    description: "Mending bursts your element's effect onto the enemies around you.",
    cost: 120
  }),
  elementBall: Object.freeze({
    skill: "basketball",
    name: "Element Ball",
    description: "The basketball carries your element, so it burns, slows or stuns what it hits.",
    cost: 120
  })
});

const SKILL_UPGRADE_IDS = Object.freeze(Object.keys(SKILL_UPGRADES));

function isSkillUpgradeId(upgradeId) {
  return Object.prototype.hasOwnProperty.call(SKILL_UPGRADES, upgradeId);
}

// The ids of the upgrades of one skill, in the order they are listed above.
function getUpgradesForSkill(skillId) {
  return SKILL_UPGRADE_IDS.filter((id) => SKILL_UPGRADES[id].skill === skillId);
}
