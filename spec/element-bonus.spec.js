describe("Class-match bonus", function () {
  const fire = new Player(0, 0, "Fire");

  it("lengthens the effect time for the class element, and leaves damage alone", function () {
    expect(fire.getDamage(2, "Fire")).toBe(2);
    const shot = fire.makeShot(new p5.Vector(1, 0), fire.getRangedWeapon());
    expect(shot.statusBonus).toBe(CLASS_DURATION_BONUS);
    const enemy = new Enemy(shot.pos.x, shot.pos.y);
    enemy.health = 100;
    for (let i = 0; i < BUILDUP_HITS; i++) {
      enemy.damageFromProjectile(new Player(0, 0, "Fire").makeShot(new p5.Vector(1, 0), fire.getRangedWeapon()));
    }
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

  it("applies each elemental status effect for any mage, and the mage's own element lasts longer", function () {
    const weapons = { Fire: "Fireballer", Ice: "Freezer", Mind: "Dreamcatcher" };
    for (const mageClass of Object.keys(weapons)) {
      for (const element of Object.keys(weapons)) {
        const player = new Player(100, 100, mageClass);
        const shot = player.makeShot(new p5.Vector(1, 0), createWeapon(weapons[element]));
        const enemy = new Enemy(shot.pos.x, shot.pos.y);
        enemy.health = 100;
        for (let i = 0; i < BUILDUP_HITS; i++) {
          expect(enemy.damageFromProjectile(player.makeShot(new p5.Vector(1, 0), createWeapon(weapons[element]))))
            .toBe(true);
        }
        expect(enemy.statuses.has(element)).toBe(true, mageClass + " with " + element);
        const bonus = mageClass === element ? CLASS_DURATION_BONUS : 1;
        expect(enemy.statuses.active[element].frames).toBe(Math.round(STATUS_EFFECTS[element].frames * bonus));
      }
    }
  });
});
