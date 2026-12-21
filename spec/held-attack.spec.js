describe("Held attack and two weapon slots", function () {
  const right = new p5.Vector(1, 0);
  const none = new p5.Vector(0, 0);
  let player;

  function frame(dir) {
    player.fire(dir);
    player.updateSlash();
  }

  beforeEach(function () {
    player = new Player(100, 100, "Mind");
    player.inventory.replaceEquipped(createWeapon("BrainstormFist"));
    player.activeSlot = "melee";
  });

  it("is one continuous attack for as long as the key is held", function () {
    for (let i = 0; i < 100; i++) {
      frame(right);
      expect(player.isSlashing()).toBe(true);
      expect(player.getSlashHitbox()).not.toBeNull();
    }
    frame(none);
    expect(player.isSlashing()).toBe(false);
  });

  it("still hits once on a tap", function () {
    frame(right);
    frame(none);
    expect(player.getSlashHitbox()).not.toBeNull();
  });

  it("cannot attack with empty hands", function () {
    player.inventory.removeEquipped("melee");
    player.inventory.removeEquipped("projectile");
    expect(player.fire(right)).toBeNull();
    expect(player.fire(none, true)).toBeNull();
    expect(player.isSlashing()).toBe(false);
  });

  it("lets two ranged weapons be held and switched between", function () {
    const freezer = createWeapon("Freezer");
    player.inventory.removeEquipped("melee");
    player.inventory.add(freezer);
    player.inventory.equip(freezer);
    const other = player.inventory.getEquipped("projectile");
    expect(player.getActiveWeapon()).toBe(freezer);
    expect(player.switchWeapon()).toBe(true);
    expect(player.getRangedWeapon()).toBe(other);
    expect(player.getMeleeWeapon()).toBeNull();
  });
});
