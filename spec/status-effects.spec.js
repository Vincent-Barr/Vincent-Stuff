describe("StatusEffects", function () {
  let statuses;

  // Runs this many frames and returns the total burn damage.
  function run(frames) {
    let damage = 0;
    for (let i = 0; i < frames; i++) {
      damage += statuses.update();
    }
    return damage;
  }

  beforeEach(function () {
    statuses = new StatusEffects();
  });

  it("burns once each interval until it expires", function () {
    statuses.apply("Fire");
    expect(run(BURN_INTERVAL - 1)).toBe(0);
    expect(run(1)).toBe(BURN_DAMAGE);
    expect(run(1000)).toBe(BURN_DAMAGE * 2);
    expect(statuses.has("Fire")).toBe(false);
  });

  it("slows, then expires", function () {
    statuses.apply("Ice");
    expect(statuses.getSpeedFactor()).toBe(SLOW_FACTOR);
    run(STATUS_EFFECTS.Ice.frames);
    expect(statuses.getSpeedFactor()).toBe(1);
  });

  it("stuns briefly", function () {
    statuses.apply("Mind");
    run(STATUS_EFFECTS.Mind.frames - 1);
    expect(statuses.isStunned()).toBe(true);
    run(1);
    expect(statuses.isStunned()).toBe(false);
  });

  it("restarts the time on a new hit without adding it up, for an effect that does not stack", function () {
    statuses.apply("Mind");
    run(10);
    statuses.apply("Mind");
    expect(statuses.active.Mind.frames).toBe(STATUS_EFFECTS.Mind.frames);
    expect(statuses.active.Mind.stacks).toBe(1);
  });

  it("chills with the first Ice hit: slowed, not frozen", function () {
    statuses.apply("Ice");
    expect(statuses.getSpeedFactor()).toBe(SLOW_FACTOR);
    expect(statuses.isFrozen()).toBe(false);
    expect(statuses.isStunned()).toBe(false);
  });

  it("freezes on the third Ice hit: it cannot move or act", function () {
    for (let i = 0; i < STATUS_EFFECTS.Ice.maxStacks; i++) {
      statuses.apply("Ice");
    }
    expect(statuses.isFrozen()).toBe(true);
    expect(statuses.isStunned()).toBe(true);
    expect(statuses.getSpeedFactor()).toBe(0);
  });

  it("stays frozen for the whole freeze however much more cold it gets, then thaws with the chill gone", function () {
    for (let i = 0; i < 3; i++) {
      statuses.apply("Ice");
    }
    run(FREEZE_FRAMES - 1);
    statuses.apply("Ice"); // more cold: nothing changes
    expect(statuses.isFrozen()).toBe(true);
    run(1);
    expect(statuses.isFrozen()).toBe(false);
    expect(statuses.has("Ice")).toBe(false);
    expect(statuses.getSpeedFactor()).toBe(1);
  });

  it("can be chilled but not frozen again straight after a thaw", function () {
    for (let i = 0; i < 3; i++) {
      statuses.apply("Ice");
    }
    run(FREEZE_FRAMES);
    for (let i = 0; i < 6; i++) {
      statuses.apply("Ice");
    }
    expect(statuses.isFrozen()).toBe(false);
    expect(statuses.active.Ice.stacks).toBe(STATUS_EFFECTS.Ice.maxStacks - 1);
    expect(statuses.getSpeedFactor()).toBe(SLOW_FACTOR);
    run(FREEZE_IMMUNITY); // the chill ran out long since, and the immunity with it
    for (let i = 0; i < 3; i++) {
      statuses.apply("Ice");
    }
    expect(statuses.isFrozen()).toBe(true);
  });

  it("freezes for longer when the effect lasts longer", function () {
    for (let i = 0; i < 3; i++) {
      statuses.apply("Ice", 1.25);
    }
    expect(statuses.active.Ice.frozen).toBe(Math.round(FREEZE_FRAMES * 1.25));
  });

  it("stacks the burn only up to its cap", function () {
    for (let i = 0; i < 10; i++) {
      statuses.apply("Fire");
    }
    expect(run(BURN_INTERVAL)).toBe(BURN_DAMAGE * STATUS_EFFECTS.Fire.maxStacks);
  });

  it("keeps burning under rapid hits", function () {
    let damage = 0;
    for (let i = 0; i < BURN_INTERVAL; i++) {
      statuses.apply("Fire");
      damage += statuses.update();
    }
    expect(damage).toBeGreaterThan(0);
  });

  it("ignores a neutral hit", function () {
    statuses.apply(null);
    expect(statuses.active).toEqual({});
  });

  describe("on an enemy", function () {
    let enemy;
    let player;
    let room;

    beforeEach(function () {
      room = new NormalRoom(0, 0, 640, 320);
      enemy = new Enemy(100, 100);
      enemy.health = 100;
      player = new Player(0, 0);
      placePlayerRightOf(enemy, player, 80);
    });

    it("takes the effect of an elemental hit only", function () {
      enemy.takeDamage(1);
      enemy.takeDamage(0, null, "Ice");
      expect(enemy.statuses.active).toEqual({});
      enemy.takeDamage(1, null, "Ice");
      expect(enemy.getSpeed()).toBe(enemy.speed * SLOW_FACTOR);
    });

    it("loses health to a burn without flashing", function () {
      enemy.takeDamage(1, null, "Fire");
      const health = enemy.health;
      for (let i = 0; i < BURN_INTERVAL; i++) {
        enemy.update(player, room);
      }
      expect(enemy.health).toBe(health - BURN_DAMAGE);
      expect(enemy.hurtTimer).toBe(0);
    });

    it("can die of a burn", function () {
      enemy.takeDamage(1, null, "Fire");
      enemy.health = BURN_DAMAGE;
      for (let i = 0; i < BURN_INTERVAL; i++) {
        enemy.update(player, room);
      }
      expect(enemy.isDead()).toBe(true);
    });

    it("neither moves nor attacks while stunned", function () {
      enemy.takeDamage(1, null, "Mind");
      const x = enemy.pos.x;
      enemy.update(player, room);
      expect(enemy.pos.x).toBe(x);
      const shooter = new Enemy(100, 100, "DemonKnight");
      shooter.attackTimer = 0;
      shooter.takeDamage(1, null, "Mind");
      expect(shooter.tryAttack(player, room)).toEqual([]);
      expect(shooter.state).toBe("idle");
    });
  });
});
