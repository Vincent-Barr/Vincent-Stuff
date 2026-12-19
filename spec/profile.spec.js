// The profile: what carries over between runs, how it is saved, and how it changes the player.
// Shared helpers live in helpers.js.

// A stand-in for the browser's localStorage.
function fakeStorage(initial = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => { data[key] = String(value); }
  };
}

describe("Profile", function () {
  let profile;
  beforeEach(function () {
    profile = new Profile();
  });

  it("starts empty, but with the dash on the E key", function () {
    expect(profile.xp).toBe(0);
    expect(profile.skillPoints).toBe(0);
    expect(profile.unlockedSkills).toEqual(["dash"]);
    expect(profile.equippedSkill).toBe("dash");
    expect(profile.wins).toBe(0);
    expect(profile.bonusHearts).toBe(0);
    expect(profile.smallBerries).toBe(0);
    expect(profile.bonusHealth).toBe(0);
  });

  it("is not shared between profiles", function () {
    profile.addHeartBerry();
    profile.unlockSkill("flash");
    const other = new Profile();
    expect(other.bonusHearts).toBe(0);
    expect(other.unlockedSkills).toEqual(["dash"]);
  });

  describe("experience", function () {
    it("adds up and returns the total", function () {
      expect(profile.gainXp(10)).toBe(10);
      expect(profile.gainXp(5)).toBe(15);
    });

    it("rejects an amount that is not a whole number of 0 or more", function () {
      for (const bad of [-1, 1.5, NaN, Infinity, "10", null, undefined]) {
        expect(() => profile.gainXp(bad)).toThrowError(TypeError);
        expect(() => profile.spendXp(bad)).toThrowError(TypeError);
      }
      expect(profile.xp).toBe(0);
    });

    it("can be spent when there is enough, and not when there is not", function () {
      profile.gainXp(30);
      expect(profile.spendXp(20)).toBe(true);
      expect(profile.xp).toBe(10);
      expect(profile.spendXp(11)).toBe(false);
      expect(profile.xp).toBe(10);
      expect(profile.spendXp(10)).toBe(true);
      expect(profile.xp).toBe(0);
    });
  });

  describe("heart berries", function () {
    it("a regular berry makes one new heart", function () {
      expect(profile.addHeartBerry()).toBe(1);
      expect(profile.addHeartBerry()).toBe(2);
      expect(profile.bonusHearts).toBe(2);
      expect(profile.bonusHealth).toBe(2 * HEART_HEALTH);
    });

    it("four small berries make one new heart", function () {
      for (let i = 1; i < BERRIES_PER_HEART; i++) {
        expect(profile.addSmallBerry()).toBe(false);
      }
      expect(profile.bonusHearts).toBe(0);
      expect(profile.smallBerries).toBe(BERRIES_PER_HEART - 1);
      expect(profile.addSmallBerry()).toBe(true);
      expect(profile.bonusHearts).toBe(1);
      expect(profile.smallBerries).toBe(0);
    });
  });

  describe("skills", function () {
    it("collects skill points and spends them one at a time", function () {
      expect(profile.spendSkillPoint()).toBe(false);
      expect(profile.addSkillPoints(2)).toBe(2);
      expect(profile.spendSkillPoint()).toBe(true);
      expect(profile.skillPoints).toBe(1);
      expect(() => profile.addSkillPoints(-1)).toThrowError(TypeError);
    });

    it("unlocks a skill once, in the order they were got", function () {
      expect(profile.unlockSkill("flash")).toBe(true);
      expect(profile.unlockSkill("drill")).toBe(true);
      expect(profile.unlockSkill("flash")).toBe(false);
      expect(profile.unlockedSkills).toEqual(["dash", "flash", "drill"]); // everyone starts with the dash
      expect(profile.hasSkill("flash")).toBe(true);
      expect(profile.hasSkill("dash")).toBe(true);
      expect(profile.hasSkill("sprint")).toBe(false);
    });

    it("will not unlock something that is not a skill id", function () {
      for (const bad of ["", null, undefined, 5, {}]) {
        expect(profile.unlockSkill(bad)).toBe(false);
      }
      expect(profile.unlockedSkills).toEqual(["dash"]);
    });

    it("equips a skill it owns and takes it off with null, and refuses one it does not own", function () {
      profile.unlockSkill("flash");
      expect(profile.equipSkill("drill")).toBe(false);
      expect(profile.equippedSkill).toBe("dash");
      expect(profile.equipSkill("flash")).toBe(true);
      expect(profile.equippedSkill).toBe("flash");
      expect(profile.equipSkill(null)).toBe(true);
      expect(profile.equippedSkill).toBe(null);
    });
  });

  describe("onChange", function () {
    it("is called after every change, with the profile", function () {
      const seen = [];
      profile.onChange = (p) => seen.push(p);
      profile.gainXp(10);
      profile.spendXp(5);
      profile.addHeartBerry();
      profile.addSkillPoints(1);
      profile.spendSkillPoint();
      profile.unlockSkill("flash");
      profile.equipSkill("flash");
      profile.resetAfterWin();
      expect(seen.length).toBe(8);
      expect(seen.every((p) => p === profile)).toBe(true);
    });

    it("is not called when nothing changed", function () {
      let calls = 0;
      profile.onChange = () => { calls++; };
      profile.spendXp(5); // none to spend
      profile.spendSkillPoint(); // none to spend
      profile.unlockSkill("");
      profile.equipSkill("nothing");
      expect(calls).toBe(0);
    });

    it("can be left unset", function () {
      expect(() => profile.gainXp(1)).not.toThrow();
    });
  });

  describe("winning the game", function () {
    beforeEach(function () {
      profile.gainXp(120);
      profile.addHeartBerry();
      profile.addHeartBerry();
      profile.addSkillPoints(2);
      profile.unlockSkill("flash");
      profile.equipSkill("flash");
    });

    it("wipes experience, hearts and skills", function () {
      profile.resetAfterWin();
      expect(profile.xp).toBe(0);
      expect(profile.bonusHearts).toBe(0);
      expect(profile.smallBerries).toBe(0);
      expect(profile.skillPoints).toBe(0);
      expect(profile.unlockedSkills).toEqual(["dash"]); // back to the starting skill
      expect(profile.equippedSkill).toBe("dash");
    });

    it("keeps count of the wins, which add up", function () {
      profile.resetAfterWin();
      expect(profile.wins).toBe(1);
      profile.resetAfterWin();
      expect(profile.wins).toBe(2);
    });

    it("leaves the profile working afterwards", function () {
      profile.resetAfterWin();
      expect(profile.addHeartBerry()).toBe(1);
      expect(profile.unlockSkill("flash")).toBe(true);
    });
  });
});

describe("Profile saving", function () {
  function busyProfile() {
    const profile = new Profile();
    profile.gainXp(250);
    profile.addHeartBerry();
    profile.addHeartBerry();
    profile.addHeartBerry();
    profile.addSkillPoints(3);
    profile.unlockSkill("flash");
    profile.unlockSkill("drill");
    profile.equipSkill("drill");
    profile.resetAfterWin();
    profile.gainXp(75);
    profile.addHeartBerry();
    profile.unlockSkill("flash");
    profile.equipSkill("flash");
    return profile;
  }

  it("turns into plain data and back without losing anything", function () {
    const original = busyProfile();
    const copy = Profile.fromJSON(JSON.parse(JSON.stringify(original)));
    expect(copy.toJSON()).toEqual(original.toJSON());
    expect(copy.xp).toBe(75);
    expect(copy.wins).toBe(1);
    expect(copy.bonusHearts).toBe(1);
    expect(copy.equippedSkill).toBe("flash");
  });

  it("does not put the onChange function in the saved data", function () {
    const profile = new Profile();
    profile.onChange = () => {};
    expect(Object.keys(profile.toJSON())).not.toContain("onChange");
    expect(JSON.parse(JSON.stringify(profile)).version).toBe(PROFILE_VERSION);
  });

  it("goes into a storage and comes out again", function () {
    const storage = fakeStorage();
    const original = busyProfile();
    expect(saveProfile(original, storage)).toBe(true);
    expect(Object.keys(storage.data)).toEqual([PROFILE_STORAGE_KEY]);
    expect(loadProfile(storage).toJSON()).toEqual(original.toJSON());
  });

  it("gives a new profile when nothing is saved, there is no storage, or the data is damaged", function () {
    const fresh = new Profile().toJSON();
    expect(loadProfile(fakeStorage()).toJSON()).toEqual(fresh);
    expect(loadProfile(null).toJSON()).toEqual(fresh);
    expect(loadProfile(undefined).toJSON()).toEqual(fresh);
    expect(loadProfile(fakeStorage({ [PROFILE_STORAGE_KEY]: "{not json" })).toJSON()).toEqual(fresh);
    expect(loadProfile(fakeStorage({ [PROFILE_STORAGE_KEY]: "null" })).toJSON()).toEqual(fresh);
    const refuses = { getItem() { throw new Error("denied"); }, setItem() {} };
    expect(loadProfile(refuses).toJSON()).toEqual(fresh);
  });

  it("says false and carries on when it cannot save", function () {
    const full = { getItem: () => null, setItem() { throw new Error("quota"); } };
    expect(saveProfile(new Profile(), full)).toBe(false);
    expect(saveProfile(new Profile(), null)).toBe(false);
  });

  it("is saved on every change when the sketch hooks onChange up", function () {
    const storage = fakeStorage();
    const profile = new Profile();
    profile.onChange = () => saveProfile(profile, storage);
    profile.gainXp(40);
    expect(loadProfile(storage).xp).toBe(40);
    profile.addHeartBerry();
    expect(loadProfile(storage).bonusHearts).toBe(1);
  });

  describe("reading damaged data", function () {
    it("ignores anything that is not an object", function () {
      for (const bad of [null, undefined, 5, "text", [1, 2], true]) {
        expect(Profile.fromJSON(bad).toJSON()).toEqual(new Profile().toJSON());
      }
    });

    it("replaces a wrong number with 0 and keeps the rest", function () {
      const profile = Profile.fromJSON({
        xp: -5, skillPoints: 2.5, wins: "many",
        bonusHearts: -1, smallBerries: 9,
        unlockedSkills: ["flash"], equippedSkill: "flash"
      });
      expect(profile.xp).toBe(0);
      expect(profile.skillPoints).toBe(0);
      expect(profile.wins).toBe(0);
      expect(profile.bonusHearts).toBe(0);
      expect(profile.smallBerries).toBe(BERRIES_PER_HEART - 1); // too many for a heart is kept below one
      expect(profile.equippedSkill).toBe("flash");
    });

    it("fills in whatever is missing", function () {
      const profile = Profile.fromJSON({ xp: 12 });
      expect(profile.xp).toBe(12);
      expect(profile.bonusHearts).toBe(0);
      expect(profile.unlockedSkills).toEqual(["dash"]);
      expect(profile.equippedSkill).toBe("dash");
    });

    it("keeps only real, different skill ids, and falls back to the dash for an equipped skill that is not owned", function () {
      const profile = Profile.fromJSON({
        unlockedSkills: ["flash", "flash", "", 5, null, "drill"], equippedSkill: "sprint"
      });
      expect(profile.unlockedSkills).toEqual(["dash", "flash", "drill"]);
      expect(profile.equippedSkill).toBe("dash");
      expect(Profile.fromJSON({ unlockedSkills: "flash" }).unlockedSkills).toEqual(["dash"]);
    });

    it("gives a save from before the dash was a skill the dash, keeping what was equipped", function () {
      const profile = Profile.fromJSON({ unlockedSkills: ["flash"], equippedSkill: "flash" });
      expect(profile.unlockedSkills).toEqual(["dash", "flash"]);
      expect(profile.equippedSkill).toBe("flash");
      expect(Profile.fromJSON({}).equippedSkill).toBe("dash");
    });

    it("cannot be made to share a skill list with the data it was made from", function () {
      const data = { unlockedSkills: ["dash", "flash"] };
      const profile = Profile.fromJSON(data);
      profile.unlockSkill("drill");
      expect(data.unlockedSkills).toEqual(["dash", "flash"]);
    });
  });
});

describe("a Player with a profile", function () {
  it("has its own new profile when it is not given one", function () {
    const a = new Player(0, 0, "Fire");
    const b = new Player(0, 0, "Fire");
    a.gainXp(5);
    expect(b.xp).toBe(0);
    expect(a.profile).not.toBe(b.profile);
  });

  it("keeps its experience in the profile", function () {
    const profile = new Profile();
    const player = new Player(0, 0, "Fire", "Tall", undefined, profile);
    player.gainXp(30);
    expect(profile.xp).toBe(30);
    expect(player.xp).toBe(30);
  });

  it("has more max health as heart berries are found, and the damage it deals does not change", function () {
    const profile = new Profile();
    const player = new Player(0, 0, "Fire", "Tall", undefined, profile);
    const health = player.maxHealth;
    const damage = player.getDamage(1, "Fire");
    profile.addHeartBerry();
    profile.addHeartBerry();
    expect(player.maxHealth).toBe(health + 2 * HEART_HEALTH);
    expect(player.getDamage(1, "Fire")).toBe(damage);
  });

  it("starts at full health, counting the hearts already found", function () {
    const profile = new Profile();
    profile.addHeartBerry();
    profile.addHeartBerry();
    const player = new Player(0, 0, "Fire", "Tall", undefined, profile);
    expect(player.maxHealth).toBe(BASE_HEALTH + 2 * HEART_HEALTH);
    expect(player.health).toBe(player.maxHealth);
  });

  it("is a new body with the same profile: a second player keeps what the first earned", function () {
    const profile = new Profile();
    const first = new Player(0, 0, "Fire", "Tall", undefined, profile);
    first.gainXp(80);
    profile.addHeartBerry();
    const second = new Player(0, 0, "Ice", "Short", undefined, profile);
    expect(second.xp).toBe(80);
    expect(second.maxHealth).toBe(BASE_HEALTH + HEART_HEALTH);
  });
});

describe("a Run with a profile", function () {
  const none = () => new p5.Vector(0, 0);
  const makeRun = (profile) => new Run(
    generateDungeon({ seed: 3, roomCount: 8, screenX: 320, screenY: 160 }),
    "Fire", PLAYER_MODEL_NAMES[0], makeAppearance(), null, null, null, profile
  );

  it("gives its player the profile it was given", function () {
    const profile = new Profile();
    expect(makeRun(profile).player.profile).toBe(profile);
  });

  it("makes its player a new profile when it is not given one", function () {
    const run = makeRun(null);
    expect(run.player.profile instanceof Profile).toBe(true);
  });

  it("puts the experience from kills into the profile, saved as it happens", function () {
    const storage = fakeStorage();
    const profile = new Profile();
    profile.onChange = () => saveProfile(profile, storage);
    const run = makeRun(profile);
    const center = run.player.getCenter();
    const enemy = new Enemy(center.x + 40, center.y, "Jelly");
    run.room.enemies = [enemy];
    enemy.takeDamage(enemy.maxHealth);
    run.update({ move: none(), fire: none() });
    expect(profile.xp).toBe(xpForEnemy(enemy));
    expect(loadProfile(storage).xp).toBe(xpForEnemy(enemy));
  });

  it("keeps experience, hearts and skills into the next run, and not gold or gear", function () {
    const profile = new Profile();
    const first = makeRun(profile);
    first.player.gainXp(60);
    profile.addHeartBerry();
    profile.unlockSkill("flash");
    first.player.inventory.add(new Gold(), 200);
    first.player.inventory.add(createCatalogItem("HealthPotion"));
    const second = makeRun(profile);
    expect(second.player.xp).toBe(60);
    expect(second.player.profile.bonusHearts).toBe(1);
    expect(second.player.profile.hasSkill("flash")).toBe(true);
    expect(second.player.inventory.gold).toBe(0);
    expect(second.player.inventory.quantityOf("health-potion")).toBe(0);
  });
});

describe("Game and the profile", function () {
  it("has a profile of its own, for the runs it starts", function () {
    const game = new Game();
    expect(game.profile instanceof Profile).toBe(true);
    expect(new Game().profile).not.toBe(game.profile);
  });

  it("keeps it when a new run starts after dying", function () {
    const game = new Game();
    const profile = game.profile;
    profile.gainXp(10);
    game.state = GAME_STATES.DEAD;
    game.newRun();
    expect(game.profile).toBe(profile);
    expect(game.profile.xp).toBe(10);
  });
});
