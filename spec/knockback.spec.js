describe("Weapon knockback against enemy knockbackTaken", function () {
  const right = () => new p5.Vector(1, 0);
  const shoveOf = (name, push) => {
    const enemy = new Enemy(100, 100, name);
    enemy.takeDamage(1, right(), null, { push });
    return enemy.knockbackTimer > 0 ? enemy.knockback.mag() : 0;
  };

  it("multiplies the hit's push by what the enemy takes", function () {
    for (const name of ["Ghoul", "Bat", "BigJelly"]) {
      const taken = ENEMY_TYPES[name].knockbackTaken;
      expect(shoveOf(name, 2)).withContext(name).toBeCloseTo(ENEMY_KNOCKBACK_SPEED * 2 * taken, 5);
    }
  });

  it("does not move an enemy that takes none", function () {
    expect(shoveOf("Bouncer", 2)).toBe(0);
    expect(shoveOf("DemonKnight", 2)).toBe(0);
  });

  it("gives every weapon a knockback of its own", function () {
    for (const name of Object.keys(WEAPON_DEFS)) {
      const options = WEAPON_DEFS[name].options;
      if (options.interrupts === false) {
        expect(options.knockback).withContext(name).toBe(0); // rapid-fire: no shove, no stunlock
      } else {
        expect(options.knockback).withContext(name).toBeGreaterThan(0);
      }
    }
    for (const base of WEAPON_BASES) {
      expect(base.knockback).withContext(base.id).toBeGreaterThan(0);
    }
  });

  it("lets an enemy carry on through a rapid-fire punch", function () {
    const fist = createWeapon("BrainstormFist");
    const enemy = new Enemy(100, 100, "Bouncer");
    spyOn(enemy, "interrupt");
    spyOn(enemy, "applyKnockback").and.callThrough();
    const area = new Hitbox({ owner: null });
    Object.assign(area, { rect: enemy.getBounds(), dir: right(), damage: 1, knockback: fist.knockback,
      element: fist.element, statusElement: fist.element, interrupts: fist.interrupts, life: 1 });
    area.resolve([enemy]);
    expect(enemy.interrupt).not.toHaveBeenCalled();
    expect(enemy.knockbackTimer || 0).toBe(0);
  });

  it("carries a weapon's knockback on its shots and swings", function () {
    const player = new Player(200, 200);
    const freezer = createWeapon("Freezer");
    expect(player.makeShot(right(), freezer).knockback).toBe(freezer.knockback);
    const sword = createWeapon("IceSpike");
    player.inventory.add(sword);
    player.inventory.equip(sword);
    expect(player.getSlashKnockback()).toBe(sword.knockback);
  });

  it("shoves with a shot as hard as the shot says", function () {
    const enemy = new Enemy(100, 100, "Ghoul");
    const shot = new Projectile(108, 108, right(), 1);
    shot.knockback = 0.5;
    enemy.damageFromProjectile(shot);
    expect(enemy.knockback.mag()).toBeCloseTo(ENEMY_KNOCKBACK_SPEED * 0.5, 5);
  });
});
