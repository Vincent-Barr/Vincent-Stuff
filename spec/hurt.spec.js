describe("Getting hit", function () {
  let room, player, enemy;
  beforeEach(function () {
    room = new NormalRoom(0, 0, 640, 400);
    player = new Player(300, 200, "Fire");
    enemy = new Enemy(290, 200, "Ghoul");
  });
  const step = (frames) => {
    for (let i = 0; i < frames; i++) {
      player.update(room);
      enemy.update(player, room);
    }
  };

  it("throws both the same distance", function () {
    const playerStart = player.pos.x;
    const enemyStart = enemy.pos.x;
    expect(enemy.damagePlayer(player)).toBe(true);
    step(PLAYER_KNOCKBACK_FRAMES);
    expect(player.pos.x - playerStart).toBeCloseTo(enemyStart - enemy.pos.x, 5);
    expect(player.pos.x).toBeGreaterThan(playerStart);
  });

  it("stuns both for as long as the hurt pose", function () {
    enemy.damagePlayer(player);
    step(PLAYER_HURT_FRAMES - 1);
    expect(player.isHurt()).toBe(true);
    expect(enemy.hitStunTimer).toBe(1);
    expect(player.jump()).toBe(false);
    expect(player.fire(new p5.Vector(1, 0))).toBeNull();
    step(1);
    expect(player.isHurt()).toBe(false);
    expect(enemy.hitStunTimer).toBe(0);
    expect(player.jump()).toBe(true);
  });

  it("leaves the player safe for a while afterwards", function () {
    enemy.damagePlayer(player);
    step(PLAYER_HURT_FRAMES);
    const health = player.health;
    expect(player.takeDamage(1, new p5.Vector(1, 0))).toBe(false);
    expect(player.health).toBe(health);
    step(PLAYER_IFRAMES - PLAYER_HURT_FRAMES);
    expect(player.takeDamage(1, new p5.Vector(1, 0))).toBe(true);
  });

  it("stuns an enemy that cannot be moved without moving it", function () {
    enemy = new Enemy(290, 200, "Bouncer");
    enemy.damagePlayer(player);
    expect(enemy.hitStunTimer).toBe(PLAYER_HURT_FRAMES);
    expect(enemy.knockbackTimer).toBe(0);
  });

  it("shows the hurt row for the way the player faces", function () {
    enemy.damagePlayer(player);
    for (const facing of ["down", "up", "right", "left"]) {
      player.facing = facing;
      expect(getPlayerFrame(player)).toEqual({ row: PLAYER_ART[player.modelName].hurtRow, col: FACING_ROW[facing] });
    }
  });
});

describe("Getting KO'd", function () {
  let player;
  beforeEach(function () {
    player = new Player(100, 100, "Fire");
    player.takeDamage(player.maxHealth);
  });
  const run = (frames) => {
    for (let i = 0; i < frames; i++) player.update();
  };

  it("spins through all four hurt poses, then sits in the KO'd frame", function () {
    const model = PLAYER_ART[player.modelName];
    const seen = new Set();
    for (let i = 0; i < DEATH_SPIN_FRAMES; i++) {
      expect(getPlayerFrame(player).row).toBe(model.hurtRow);
      seen.add(getPlayerFrame(player).col);
      run(1);
    }
    expect(seen.size).toBe(4);
    expect(getPlayerFrame(player)).toEqual({ row: model.koRow, col: 0 });
  });

  it("stays sitting for a while before the death screen", function () {
    run(DEATH_FRAMES - 1);
    expect(player.showDeathScreen()).toBe(false);
    run(1);
    expect(player.showDeathScreen()).toBe(true);
    expect(getPlayerFrame(player).row).toBe(PLAYER_ART[player.modelName].koRow);
  });
});
