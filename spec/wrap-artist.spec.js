// The Wrap Artist: it collapses instead of dying, only the sword finishes the pile, and the new rooms
// built around it are valid and in the right dungeons.
describe("WrapArtist", () => {
  const room = () => new NormalRoom(0, 0, 320, 160);
  const mummy = (x = 100, y = 80) => createEnemy("WrapArtist", x, y);
  const right = () => new p5.Vector(1, 0);
  const shotAt = (enemy, damage = 100) => {
    const c = enemy.getCenter();
    return new Projectile(c.x, c.y, right(), damage, 2);
  };
  const slashAt = (enemy) => {
    const c = enemy.getCenter();
    return { x: c.x - 6, y: c.y - 6, w: 12, h: 12 };
  };
  const standing = () => createEnemy("WrapArtist", 250, 80);
  const knockDown = (m) => {
    m.takeDamage(1000, right());
    expect(m.isDowned()).toBeTrue();
  };

  it("collapses into a pile instead of dying when its health runs out", () => {
    const m = mummy();
    expect(m.takeDamage(1000, right())).toBeTrue();
    expect(m.isDowned()).toBeTrue();
    expect(m.isDead()).toBeFalse();
    expect(m.health).toBe(0);
  });

  it("collapses to a shot as well, and the shot is used up on the hit that downs it", () => {
    const m = mummy();
    const shot = shotAt(m);
    expect(m.damageFromProjectile(shot)).toBeTrue();
    expect(m.isDowned()).toBeTrue();
    expect(shot.alive).toBeFalse();
  });

  it("lets shots fly over a downed Mummy", () => {
    const m = mummy();
    knockDown(m);
    const shot = shotAt(m);
    expect(m.damageFromProjectile(shot)).toBeFalse();
    expect(shot.alive).toBeTrue();
    expect(m.isDowned()).toBeTrue();
  });

  it("is not finished by burning, a blast or a trap while it is down", () => {
    const m = mummy();
    knockDown(m);
    m.loseHealth(50);
    expect(m.takeDamage(5, null, "Fire")).toBeFalse();
    expect(m.takeDamage(2, null, null, { hazard: "fire" })).toBeFalse();
    expect(m.isDowned()).toBeTrue();
    expect(m.isDead()).toBeFalse();
    m.update(new Player(10, 10, "Fire"), room());
    expect(m.isDowned()).toBeTrue();
  });

  it("clears a burn when it goes down", () => {
    const m = mummy();
    m.statuses.apply("Fire");
    knockDown(m);
    expect(m.statuses.has("Fire")).toBeFalse();
  });

  it("is not finished by a sword slash on the heap", () => {
    const m = mummy();
    knockDown(m);
    expect(m.damageFromSlash(slashAt(m), 1, right())).toBeFalse();
    expect(m.isDowned()).toBeTrue();
  });

  it("stays a heap, not dead, while another Wrap Artist is standing", () => {
    const r = room();
    const [a, b] = [mummy(), standing()];
    r.enemies = [a, b];
    knockDown(a);
    expect(removeDeadEnemies(r)).toEqual([]);
    expect(a.isDowned()).toBeTrue();
  });

  it("is destroyed with the others once all of them are down together", () => {
    const r = room();
    const [a, b] = [mummy(), standing()];
    r.enemies = [a, b, createEnemy("Jelly", 200, 80)];
    knockDown(a);
    knockDown(b);
    expect(removeDeadEnemies(r)).toEqual([a, b]);
    expect(r.enemies.length).toBe(1);
  });

  it("is only knocked down, not killed, by a slash that would kill it while it is standing", () => {
    const m = mummy();
    expect(m.damageFromSlash(slashAt(m), 1000, right())).toBeTrue();
    expect(m.isDowned()).toBeTrue();
    expect(m.isDead()).toBeFalse();
  });

  it("gets back up after type.revives.frames, with its health", () => {
    const r = room();
    const player = new Player(10, 10, "Fire");
    const m = mummy();
    knockDown(m);
    const frames = ENEMY_TYPES.WrapArtist.revives.frames;
    for (let i = 0; i < frames - 1; i++) {
      m.update(player, r);
      expect(m.isDowned()).toBeTrue();
    }
    m.update(player, r);
    expect(m.isDowned()).toBeFalse();
    expect(m.isDead()).toBeFalse();
    expect(m.health).toBe(m.maxHealth * ENEMY_TYPES.WrapArtist.revives.health);
  });

  it("gets back up with the health a dungeon scaled it to", () => {
    const player = new Player(10, 10, "Fire");
    const m = mummy();
    m.maxHealth = 30;
    m.health = 30;
    knockDown(m);
    for (let i = 0; i < ENEMY_TYPES.WrapArtist.revives.frames; i++) {
      m.update(player, room());
    }
    expect(m.health).toBe(30);
  });

  it("does not move or hurt the player while it is down", () => {
    const r = room();
    const player = new Player(100, 80, "Fire");
    const m = mummy(100, 80);
    knockDown(m);
    const at = m.pos.copy();
    const health = player.health;
    for (let i = 0; i < 60; i++) {
      m.update(player, r);
      expect(m.damagePlayer(player)).toBeFalse();
    }
    expect(m.pos.x).toBe(at.x);
    expect(m.pos.y).toBe(at.y);
    expect(player.health).toBe(health);
  });

  it("keeps the room from counting as cleared while a pile is still there", () => {
    const m = mummy();
    expect([m].every((e) => e.isDead())).toBeFalse();
    knockDown(m);
    expect([m].every((e) => e.isDead())).toBeFalse();
    finishDownedGroups([m]);
    expect([m].every((e) => e.isDead())).toBeTrue();
  });

  it("is killed outright by kill(), which the debug menu uses", () => {
    const m = mummy();
    knockDown(m);
    m.kill();
    expect(m.isDead()).toBeTrue();
  });

  it("is ignored by seeking shots while down", () => {
    const m = mummy(100, 80);
    const other = createEnemy("Jelly", 200, 80);
    knockDown(m);
    expect(nearestEnemy([m, other], { pos: new p5.Vector(100, 80) })).toBe(other);
  });

  it("is a natural enemy that every validator accepts", () => {
    expect(naturalEnemyTypeNames()).toContain("WrapArtist");
    expect(ENEMY_CHARS.u).toBe("WrapArtist");
  });
});

describe("the Wrap Artist rooms", () => {
  const ROOMS = {
    "crypt-wake": [1, 2],
    "bandage-pits": [1, 2],
    "embalming-hall": [2],
    "tomb-crossfire": [2]
  };

  it("are real templates that pass validation, and each has Mummies in it", () => {
    for (const name of Object.keys(ROOMS)) {
      const template = ROOM_TEMPLATES.find((t) => t.name === name);
      expect(template).toBeDefined();
      expect(template.role).toBe("normal");
      expect(template.rows.join("").includes("u")).toBeTrue();
    }
    expect(validateRoomTemplates()).toEqual([]);
  });

  it("are in the right dungeons: each only in the first dungeon that had it", () => {
    for (const [name, stages] of Object.entries(ROOMS)) {
      BASE_DUNGEONS.forEach((definition, stage) => {
        expect(definition.rooms.includes(name)).toBe(stages[0] === stage);
      });
    }
  });
});

describe("Wrap Artist burn numbers", () => {
  it("stops reporting a burn tick once it is down, so no number is shown every frame", () => {
    const m = createEnemy("WrapArtist", 100, 80);
    m.burnTick = 0.5; // the last tick it took while burning
    m.takeDamage(1000, new p5.Vector(1, 0));
    expect(m.isDowned()).toBeTrue();
    expect(m.burnTick).toBe(0);
    m.update(new Player(10, 10, "Fire"), new NormalRoom(0, 0, 320, 160));
    expect(m.burnTick).toBe(0);
  });
});
