describe("Class-match bonus", function () {
  const fire = new Player(0, 0, "Fire");

  it("lengthens the effect time for the class element, and leaves damage alone", function () {
    expect(fire.getDamage(2, "Fire")).toBe(2);
    const shot = fire.makeShot(new p5.Vector(1, 0), fire.getRangedWeapon());
    expect(shot.statusBonus).toBe(CLASS_DURATION_BONUS);
    const enemy = new Enemy(shot.pos.x, shot.pos.y);
    enemy.damageFromProjectile(shot);
    expect(enemy.statuses.active.Fire.frames)
      .toBe(Math.round(STATUS_EFFECTS.Fire.frames * CLASS_DURATION_BONUS));
  });

  it("gives a mismatched or plain weapon no longer effect, and every weapon the same damage", function () {
    for (const element of ["Ice", "Mind", null]) {
      expect(fire.getDamage(2, element)).toBe(2);
      expect(fire.getStatusBonus(element)).toBe(1);
    }
    expect(new Player(0, 0).getStatusBonus(null)).toBe(1);
  });

  it("applies each elemental status effect only for a matching mage", function () {
    const weapons = { Fire: "Fireballer", Ice: "Freezer", Mind: "Dreamcatcher" };
    for (const element of Object.keys(weapons)) {
      const player = new Player(100, 100, element);
      const shot = player.makeShot(new p5.Vector(1, 0), createWeapon(weapons[element]));
      const enemy = new Enemy(shot.pos.x, shot.pos.y);
      expect(enemy.damageFromProjectile(shot)).toBe(true);
      expect(enemy.statuses.has(element)).toBe(true, element);
    }

    for (const [mageClass, element, weaponName] of [
      ["Fire", "Ice", "Freezer"],
      ["Ice", "Mind", "Dreamcatcher"],
      ["Mind", "Fire", "Fireballer"]
    ]) {
      const player = new Player(100, 100, mageClass);
      const shot = player.makeShot(new p5.Vector(1, 0), createWeapon(weaponName));
      const enemy = new Enemy(shot.pos.x, shot.pos.y);
      const startingHealth = enemy.health;
      expect(enemy.damageFromProjectile(shot)).toBe(true);
      expect(enemy.health).toBeLessThan(startingHealth);
      expect(enemy.statuses.has(element)).toBe(false, mageClass + " with " + element);
    }
  });
});
