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

  function hit(element, times = BUILDUP_HITS) {
    for (let i = 0; i < times; i++) {
      statuses.apply(element);
    }
  }

  it("does nothing until the hit that fills the buildup, for every element", function () {
    for (const element of ["Fire", "Ice", "Mind"]) {
      hit(element, BUILDUP_HITS - 1);
      expect(statuses.has(element)).toBe(false);
      expect(statuses.apply(element)).toBe(true);
      expect(statuses.has(element)).toBe(true);
    }
  });

  it("builds up faster for the attacker's class element, by shot and by sword", function () {
    const player = new Player(100, 100, "Ice");
    const shot = () => player.makeShot(new p5.Vector(1, 0), createWeapon("Freezer"));
    const shotAt = new Enemy(shot().pos.x, shot().pos.y);
    const struck = new Enemy(100, 100);
    shotAt.health = struck.health = 100;
    for (let i = 0; i < CLASS_BUILDUP_HITS; i++) {
      expect(shotAt.statuses.has("Ice")).toBe(false);
      shotAt.damageFromProjectile(shot());
      struck.damageFromSlash(struck.getBounds(), 1, null, "Ice", { statusElement: "Ice", attacker: player });
    }
    expect(shotAt.statuses.has("Ice")).toBe(true);
    expect(struck.statuses.has("Ice")).toBe(true);
  });

  it("loses the buildup after a long gap", function () {
    hit("Ice", BUILDUP_HITS - 1);
    run(BUILDUP_WINDOW);
    hit("Ice", 1);
    expect(statuses.has("Ice")).toBe(false);
  });

  it("burns once each interval until it expires", function () {
    hit("Fire");
    expect(run(BURN_INTERVAL - 1)).toBe(0);
    expect(run(1)).toBe(BURN_DAMAGE);
    expect(run(1000)).toBe(BURN_DAMAGE * 2);
    expect(statuses.has("Fire")).toBe(false);
  });

  it("only slows with Ice hits, however many, and then wears off", function () {
    hit("Ice", BUILDUP_HITS * 4);
    expect(statuses.getSpeedFactor()).toBe(SLOW_FACTOR);
    expect(statuses.isFrozen()).toBe(false);
    expect(statuses.isStunned()).toBe(false);
    run(STATUS_EFFECTS.Ice.frames);
    expect(statuses.getSpeedFactor()).toBe(1);
  });

  it("stuns briefly, and hits during the stun neither extend it nor count", function () {
    hit("Mind");
    run(10);
    hit("Mind", BUILDUP_HITS);
    run(STATUS_EFFECTS.Mind.frames - 10);
    expect(statuses.isStunned()).toBe(false);
    expect(statuses.buildup.Mind).toBeUndefined();
  });

  it("freezes only through freeze(), then leaves the enemy slowed", function () {
    statuses.freeze(90);
    expect(statuses.getSpeedFactor()).toBe(0);
    expect(statuses.isStunned()).toBe(true);
    run(90);
    expect(statuses.isFrozen()).toBe(false);
    expect(statuses.getSpeedFactor()).toBe(SLOW_FACTOR);
  });

  it("keeps burning under rapid hits", function () {
    let damage = 0;
    for (let i = 0; i < BUILDUP_HITS + BURN_INTERVAL; i++) {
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
      for (let i = 0; i < BUILDUP_HITS; i++) {
        enemy.takeDamage(1, null, "Ice");
      }
      expect(enemy.getSpeed()).toBe(enemy.speed * SLOW_FACTOR);
    });

    it("loses health to a burn without flashing", function () {
      enemy.statuses.trigger("Fire");
      const health = enemy.health;
      for (let i = 0; i < BURN_INTERVAL; i++) {
        enemy.update(player, room);
      }
      expect(enemy.health).toBe(health - BURN_DAMAGE);
      expect(enemy.hurtTimer).toBe(0);
    });

    it("can die of a burn", function () {
      enemy.statuses.trigger("Fire");
      enemy.health = BURN_DAMAGE;
      for (let i = 0; i < BURN_INTERVAL; i++) {
        enemy.update(player, room);
      }
      expect(enemy.isDead()).toBe(true);
    });

    it("neither moves nor attacks while stunned", function () {
      enemy.statuses.trigger("Mind");
      const x = enemy.pos.x;
      enemy.update(player, room);
      expect(enemy.pos.x).toBe(x);
      const shooter = new Enemy(100, 100, "DemonKnight");
      shooter.attackTimer = 0;
      shooter.statuses.trigger("Mind");
      expect(shooter.tryAttack(player, room)).toEqual([]);
      expect(shooter.state).toBe("idle");
    });
  });
});
