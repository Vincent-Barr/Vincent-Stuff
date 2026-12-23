describe("Fountains and the glass", function () {
  const player = () => {
    const made = new Player(100, 100, "Fire");
    return made;
  };
  const roomAt = (who, drink) => ({ fountains: [{ drink, ...who.getCenter() }] });

  it("gives every dungeon one fountain room, and no shrines", function () {
    for (let seed = 1; seed <= 10; seed++) {
      const dungeon = generateDungeonFor(2, { seed });
      expect(dungeon.rooms.filter((r) => r.role === "fountain").length).toBe(1);
      expect(dungeon.rooms.filter((r) => r.shrine).length).toBe(0);
    }
  });

  it("fills the glass, and a new drink replaces what is left", function () {
    const who = player();
    expect(useFountain(who, roomAt(who, "heart"))).not.toBeNull();
    const glass = carriedGlass(who.inventory);
    expect([glass.drink, glass.count]).toEqual(["heart", GLASS_CAPACITY]);
    useFountain(who, roomAt(who, "fury"));
    expect([glass.drink, glass.count]).toEqual(["fury", GLASS_CAPACITY]);
  });

  it("is emptied by drinking and stays in the bag", function () {
    const who = player();
    useFountain(who, roomAt(who, "swift"));
    for (let i = 0; i < GLASS_CAPACITY; i++) {
      expect(who.inventory.consume("glass", who)).toBeTrue();
    }
    expect(who.shrineBuff.kind).toBe("swiftness");
    expect(who.inventory.consume("glass", who)).toBeFalse();
    expect(carriedGlass(who.inventory).count).toBe(0);
  });

  it("does not waste juice at full health", function () {
    const who = player();
    useFountain(who, roomAt(who, "heart"));
    expect(who.inventory.consume("glass", who)).toBeFalse();
    who.health -= 2;
    expect(who.inventory.consume("glass", who)).toBeTrue();
    expect(who.health).toBe(who.maxHealth);
  });
});
