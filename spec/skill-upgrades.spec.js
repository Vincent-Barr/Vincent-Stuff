// Skill upgrades: the table, what the profile keeps, the skill station that sells them, and what the
// four upgrades do. Helpers here have their own names so they cannot clash with other spec files.

function upgradePlayer(mageClass = "Fire") {
  return new Player(100, 100, mageClass, "Tall", undefined, new Profile());
}

function upgradeEnemy(x, y) {
  const enemy = new Enemy(x, y);
  enemy.spawnTimer = 0;
  enemy.wakeTimer = 0;
  return enemy;
}

function upgradeStation() {
  return new SkillStation(0, 0, "Mentor", []);
}

describe("SKILL_UPGRADES", function () {
  it("belongs to skills that exist, with a name, a description and a whole-number cost", function () {
    expect(SKILL_UPGRADE_IDS.length).toBeGreaterThan(0);
    for (const id of SKILL_UPGRADE_IDS) {
      const upgrade = SKILL_UPGRADES[id];
      expect(SKILL_DEFS[upgrade.skill]).toBeDefined();
      expect(upgrade.name).not.toBe("");
      expect(upgrade.description).not.toBe("");
      expect(Number.isInteger(upgrade.cost) && upgrade.cost > 0).toBe(true);
    }
  });

  it("lists the upgrades of one skill, and none for a skill without any", function () {
    expect(getUpgradesForSkill("dash")).toEqual(["airDash", "elementDash"]);
    expect(getUpgradesForSkill("flash")).toEqual(["airFlash", "elementFlash"]);
    expect(getUpgradesForSkill("drill")).toEqual(["airDrill", "elementDrill"]);
    expect(getUpgradesForSkill("mend")).toEqual(["strongMend", "elementMend"]);
    expect(getUpgradesForSkill("basketball")).toEqual(["elementBall"]);
    expect(getUpgradesForSkill("noSuchSkill")).toEqual([]);
  });
});

describe("the profile and skill upgrades", function () {
  it("starts with none, and adds each once", function () {
    const profile = new Profile();
    expect(profile.skillUpgrades).toEqual([]);
    expect(profile.addSkillUpgrade("airDash")).toBe(true);
    expect(profile.addSkillUpgrade("airDash")).toBe(false);
    expect(profile.addSkillUpgrade("noSuchUpgrade")).toBe(false);
    expect(profile.hasSkillUpgrade("airDash")).toBe(true);
    expect(profile.skillUpgrades).toEqual(["airDash"]);
  });

  it("keeps them through saving and loading, and ignores unknown or repeated ones", function () {
    const profile = new Profile();
    profile.addSkillUpgrade("elementFlash");
    const copy = Profile.fromJSON(JSON.parse(JSON.stringify(profile.toJSON())));
    expect(copy.skillUpgrades).toEqual(["elementFlash"]);
    const damaged = Profile.fromJSON({ skillUpgrades: ["airDash", "airDash", "nope", 7, null] });
    expect(damaged.skillUpgrades).toEqual(["airDash"]);
  });

  it("loses them in a wipe", function () {
    const profile = new Profile();
    profile.addSkillUpgrade("airDash");
    profile.reset();
    expect(profile.skillUpgrades).toEqual([]);
  });
});

describe("SkillStation", function () {
  it("lists the upgrades of the skills the player has, and only those", function () {
    const player = upgradePlayer();
    const station = upgradeStation();
    expect(station.getRows(player).map((row) => row.id)).toEqual(["airDash", "elementDash"]);
    learnSkill(player.profile, "flash");
    expect(station.getRows(player).map((row) => row.id))
      .toEqual(["airDash", "elementDash", "airFlash", "elementFlash"]);
    const row = station.getRows(player)[0];
    expect(row.skillName).toBe("Dash");
    expect(row.cost).toBe(SKILL_UPGRADES.airDash.cost);
    expect(row.owned).toBe(false);
  });

  it("sells an upgrade for Thrills, taking them and adding the upgrade together", function () {
    const player = upgradePlayer();
    player.gainXp(SKILL_UPGRADES.airDash.cost + 5);
    const result = upgradeStation().buy(player, "airDash");
    expect(result).toEqual({ success: true, reason: "ok", id: "airDash", cost: SKILL_UPGRADES.airDash.cost });
    expect(player.xp).toBe(5);
    expect(player.hasSkillUpgrade("airDash")).toBe(true);
    expect(upgradeStation().getRows(player)[0].owned).toBe(true);
  });

  it("charges nothing and sells nothing when the player cannot pay", function () {
    const player = upgradePlayer();
    player.gainXp(SKILL_UPGRADES.airDash.cost - 1);
    const result = upgradeStation().buy(player, "airDash");
    expect(result.success).toBe(false);
    expect(result.reason).toBe("xp");
    expect(player.xp).toBe(SKILL_UPGRADES.airDash.cost - 1);
    expect(player.hasSkillUpgrade("airDash")).toBe(false);
  });

  it("will not sell one twice, one for a skill the player lacks, or one that does not exist", function () {
    const player = upgradePlayer();
    player.gainXp(1000);
    const station = upgradeStation();
    expect(station.buy(player, "airDash").success).toBe(true);
    expect(station.buy(player, "airDash").reason).toBe("owned");
    expect(station.buy(player, "airFlash").reason).toBe("skill");
    expect(station.buy(player, "nope").reason).toBe("unknown");
    expect(player.xp).toBe(1000 - SKILL_UPGRADES.airDash.cost);
  });

  it("is made from a template line with skillStation: true", function () {
    const npc = createNpcFromTemplate({ name: "Mentor", col: 1, row: 1, dialogue: [], skillStation: true }, 10, 10);
    expect(npc instanceof SkillStation).toBe(true);
    expect(createNpcFromTemplate({ name: "Plain", col: 1, row: 1, dialogue: [] }, 10, 10) instanceof SkillStation)
      .toBe(false);
  });

  it("is in each overworld", function () {
    for (const template of OVERWORLD_TEMPLATES) {
      expect(template.npcs.filter((npc) => npc.skillStation === true).length).toBe(1, template.name);
    }
  });
});

describe("SkillStationMenu", function () {
  it("opens for a skill station only, and closes", function () {
    const menu = new SkillStationMenu();
    expect(menu.open(new Npc(0, 0, "Someone", []))).toBe(false);
    expect(menu.isActive()).toBe(false);
    expect(menu.open(upgradeStation())).toBe(true);
    expect(menu.getSpeakerName()).toBe("Mentor");
    menu.close();
    expect(menu.isActive()).toBe(false);
  });

  it("moves the highlight round the rows and buys the highlighted upgrade", function () {
    const player = upgradePlayer();
    player.gainXp(1000);
    const menu = new SkillStationMenu();
    menu.open(upgradeStation());
    expect(menu.moveCursor(-1, player)).toBe(true);
    expect(menu.index).toBe(1); // wrapped to the last of two rows
    const result = menu.buyHighlighted(player);
    expect(result.id).toBe("elementDash");
    expect(menu.message).toBe("Element Dash is yours.");
    menu.buyHighlighted(player);
    expect(menu.message).toBe("You have Element Dash already.");
  });

  it("says what is missing when the player cannot pay", function () {
    const player = upgradePlayer();
    const menu = new SkillStationMenu();
    menu.open(upgradeStation());
    menu.buyHighlighted(player);
    expect(menu.message).toBe("Not enough Thrills. Air Dash costs " + SKILL_UPGRADES.airDash.cost + ".");
  });

  it("reacts to the same keys as the shop", function () {
    const player = upgradePlayer();
    player.gainXp(1000);
    const menu = new SkillStationMenu();
    menu.open(upgradeStation());
    expect(performSkillStationAction(menu, player, null)).toBe(false);
    expect(performSkillStationAction(menu, player, { type: "row", step: 1 })).toBe(true);
    expect(menu.index).toBe(1);
    expect(performSkillStationAction(menu, player, { type: "buy" })).toBe(true);
    expect(player.hasSkillUpgrade("elementDash")).toBe(true);
    expect(performSkillStationAction(menu, player, { type: "close" })).toBe(true);
    expect(menu.isActive()).toBe(false);
  });
});

describe("the Dash upgrades", function () {
  const room = () => new NormalRoom(0, 0, 400, 208);

  it("blocks the dash in the air until the Air Dash upgrade is bought", function () {
    const floor = room();
    floor.enemies = [];
    const player = upgradePlayer();
    player.jump();
    player.update(floor);
    expect(player.isAirborne()).toBe(true);
    expect(player.canUseSkill()).toBe(false);
    player.profile.addSkillUpgrade("airDash");
    expect(player.canUseSkill()).toBe(true);
  });

  it("still dashes on the ground with no upgrade", function () {
    const player = upgradePlayer();
    expect(player.canUseSkill()).toBe(true);
  });

  it("gives enemies dashed through the player's element once, only with the Element Dash upgrade", function () {
    for (const [mageClass, element] of [["Fire", "Fire"], ["Ice", "Ice"], ["Mind", "Mind"]]) {
      const floor = room();
      const player = upgradePlayer(mageClass);
      player.pos.set(40, 80);
      const enemy = upgradeEnemy(70, 80);
      floor.enemies = [enemy];
      player.moveIntent.set(1, 0);
      player.profile.addSkillUpgrade("elementDash");
      expect(player.useSkill(floor)).toBe(true);
      while (player.isDashing()) {
        player.update(floor);
      }
      expect(enemy.statuses.has(element)).toBe(true, mageClass);
      if (element === "Fire") {
        expect(enemy.statuses.active.Fire.frames).toBeLessThanOrEqual(Math.round(STATUS_EFFECTS.Fire.frames * CLASS_DURATION_BONUS));
      }
    }
  });

  it("gives enemies nothing without the Element Dash upgrade", function () {
    const floor = room();
    const player = upgradePlayer("Fire");
    player.pos.set(40, 80);
    const enemy = upgradeEnemy(70, 80);
    floor.enemies = [enemy];
    player.moveIntent.set(1, 0);
    player.useSkill(floor);
    while (player.isDashing()) {
      player.update(floor);
    }
    expect(enemy.statuses.has("Fire")).toBe(false);
  });
});

describe("the Flash upgrades", function () {
  it("gives the stunned enemies the player's element only with the Element Flash upgrade", function () {
    for (const bought of [false, true]) {
      const floor = new NormalRoom(0, 0, 640, 640);
      const player = new Player(300, 300, "Ice", "Tall", undefined, new Profile());
      learnSkill(player.profile, "flash");
      player.profile.equipSkill("flash");
      if (bought) {
        player.profile.addSkillUpgrade("elementFlash");
      }
      const near = upgradeEnemy(330, 300);
      const far = upgradeEnemy(300 + SKILL_DEFS.flash.radius + 80, 300);
      floor.enemies = [near, far];
      player.useSkill(floor);
      expect(near.isStunned()).toBe(true);
      expect(near.statuses.has("Ice")).toBe(bought);
      expect(far.statuses.has("Ice")).toBe(false);
    }
  });
});

// A player who knows the dash and these skills, with the first of them on E.
function upgradePlayerWith(skillId, mageClass = "Fire") {
  const player = upgradePlayer(mageClass);
  learnSkill(player.profile, skillId);
  player.profile.equipSkill(skillId);
  return player;
}

describe("the Drill upgrades", function () {
  const room = () => new NormalRoom(0, 0, 400, 208);
  const digDownAndUp = (player, floor) => {
    player.useSkill(floor);
    for (let i = 0; i < SKILL_DEFS.drill.buryFrames; i++) {
      player.update(floor);
    }
    player.useSkill(floor); // press it again to come up
    for (let i = 0; i < SKILL_DEFS.drill.surfaceFrames; i++) {
      player.update(floor);
    }
  };

  it("cannot start in the air until the Air Drill upgrade is bought, and then lands the player", function () {
    const floor = room();
    floor.enemies = [];
    const player = upgradePlayerWith("drill");
    player.jump();
    player.update(floor);
    expect(player.isAirborne()).toBe(true);
    expect(player.useSkill(floor)).toBe(false);
    player.profile.addSkillUpgrade("airDrill");
    expect(player.useSkill(floor)).toBe(true);
    expect(player.isAirborne()).toBe(false);
    expect(player.isDrilling()).toBe(true);
  });

  it("gives the enemies around the spot the player comes up the player's element, with the Element Drill upgrade", function () {
    for (const bought of [false, true]) {
      const floor = room();
      const player = upgradePlayerWith("drill", "Ice");
      player.pos.set(150, 80);
      if (bought) {
        player.profile.addSkillUpgrade("elementDrill");
      }
      const near = upgradeEnemy(150 + 40, 80);
      const far = upgradeEnemy(150 + ELEMENT_BURST_RADIUS + 60, 80);
      floor.enemies = [near, far];
      digDownAndUp(player, floor);
      expect(player.isDrilling()).toBe(false);
      expect(near.statuses.has("Ice")).toBe(bought);
      expect(far.statuses.has("Ice")).toBe(false);
    }
  });
});

describe("the Mend upgrades", function () {
  it("restores half a heart, or a full heart with the Strong Mend upgrade", function () {
    for (const [bought, expected] of [[false, 1], [true, 2]]) {
      const floor = new NormalRoom(0, 0, 400, 208);
      floor.enemies = [];
      const player = upgradePlayerWith("mend");
      if (bought) {
        player.profile.addSkillUpgrade("strongMend");
      }
      player.health = 3;
      expect(player.useSkill(floor)).toBe(true);
      expect(player.health).toBe(3 + expected);
    }
  });

  it("gives the enemies around the player the player's element with the Element Mend upgrade", function () {
    for (const bought of [false, true]) {
      const floor = new NormalRoom(0, 0, 400, 208);
      const player = upgradePlayerWith("mend", "Fire");
      player.pos.set(150, 80);
      if (bought) {
        player.profile.addSkillUpgrade("elementMend");
      }
      const near = upgradeEnemy(150 + 40, 80);
      const far = upgradeEnemy(150 + ELEMENT_BURST_RADIUS + 60, 80);
      floor.enemies = [near, far];
      player.health = 3;
      player.useSkill(floor);
      expect(near.statuses.has("Fire")).toBe(bought);
      expect(far.statuses.has("Fire")).toBe(false);
    }
  });
});

describe("the Basketball upgrade", function () {
  it("makes the ball carry the player's element only with the Element Ball upgrade", function () {
    for (const bought of [false, true]) {
      const floor = new NormalRoom(0, 0, 400, 208);
      floor.enemies = [];
      const player = upgradePlayerWith("basketball", "Mind");
      if (bought) {
        player.profile.addSkillUpgrade("elementBall");
      }
      expect(player.useSkill(floor)).toBe(true);
      expect(player.basketballProjectile.element).toBe(bought ? "Mind" : null);
    }
  });
});
