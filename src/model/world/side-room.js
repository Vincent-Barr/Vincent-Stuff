// Sidescroller rooms: a room seen from the side, with gravity. It runs on its own while
// run.side is set; the top-down room waits underneath. No p5 drawing calls, so Jasmine can test it.
// Legend: # solid, = one-way platform, H ladder, ^ spikes, D way out (top of a ladder),
// P where the player lands, C treasure chest, g Grubbin, f Flitter, s Springer, . air.

const SIDE_GRAVITY = 0.25;
const SIDE_JUMP = 4.3; // a little over two tiles high
const SIDE_WALK = 1.6;
const SIDE_CLIMB = 1.2;
const SIDE_MAX_FALL = 5;
const SIDE_SPIKE_BOUNCE = 3.5;
const SIDE_TREASURE = 50; // gold in the chest

// Placeholder enemies, to be given real sprites later.
const SIDE_ENEMIES = Object.freeze({
  g: Object.freeze({ name: "Grubbin", w: 14, h: 10, health: 8, speed: 0.6 }), // walks, turns at ledges
  f: Object.freeze({ name: "Flitter", w: 12, h: 10, health: 4, speed: 0.8 }), // flies in a wave
  s: Object.freeze({ name: "Springer", w: 12, h: 12, health: 12, speed: 1.2 }) // hops at the player
});

const SIDE_TREASURE_ROWS = Object.freeze([
  "##############################",
  "#..........................D.#",
  "#..........................H.#",
  "#..........................H.#",
  "#..........................H.#",
  "#..........................H.#",
  "#..........................H.#",
  "#..........................H.#",
  "#..........................H.#",
  "#....C.....................H.#",
  "#..=====...................H.#",
  "#............f.............H.#",
  "#.......====...............H.#",
  "#..........................H.#",
  "#...........====...........H.#",
  "#..........................H.#",
  "#...............====.......H.#",
  "#.........^^.s...g........PH.#",
  "##############################",
  "##############################"
]);

class SideRoom {
  constructor(rows = SIDE_TREASURE_ROWS) {
    this.rows = rows;
    this.tile = 16;
    this.enemies = [];
    this.chest = null;
    this.start = { x: 16, y: 16 };
    rows.forEach((line, row) => [...line].forEach((ch, col) => {
      const x = col * 16;
      const bottom = (row + 1) * 16;
      if (ch === "P") {
        this.start = { x: x + 3, y: bottom - 14 };
      } else if (ch === "C") {
        this.chest = { x, y: bottom - 14, w: 16, h: 14, opened: false };
      } else if (SIDE_ENEMIES[ch]) {
        const type = SIDE_ENEMIES[ch];
        this.enemies.push({ kind: ch, x, y: bottom - type.h, w: type.w, h: type.h, health: type.health,
          homeY: bottom - type.h, vx: -type.speed, vy: 0, age: 0, hurt: 0 });
      }
    }));
    this.enter();
  }

  // Puts the player's body at the start. Enemies and the chest stay as they were left.
  enter() {
    this.body = { x: this.start.x, y: this.start.y, w: 10, h: 14, vx: 0, vy: 0 };
    this.facing = "right";
    this.onGround = false;
    this.climbing = false;
    this.shots = []; // the player's shots
    this.dashFrames = 0;
    this.dashCooldown = 0;
    this.walkFrames = 0;
    this.done = false; // true once the player has climbed out
    this.sounds = []; // names of the sounds this frame made (audio.js)
  }

  charAt(px, py) {
    return this.rows[Math.floor(py / 16)]?.[Math.floor(px / 16)] ?? "#";
  }

  // Whether a box covers any of these characters.
  touches(b, chars) {
    for (let y = b.y; ; y = Math.min(y + 16, b.y + b.h - 0.01)) {
      for (let x = b.x; ; x = Math.min(x + 16, b.x + b.w - 0.01)) {
        if (chars.includes(this.charAt(x, y))) return true;
        if (x >= b.x + b.w - 0.01) break;
      }
      if (y >= b.y + b.h - 0.01) break;
    }
    return false;
  }

  // Moves a box by its speed. Returns true when it ends up standing on something.
  moveBox(b, dropThrough = false) {
    b.x += b.vx;
    if (this.touches(b, "#")) {
      b.x = b.vx > 0 ? Math.floor((b.x + b.w) / 16) * 16 - b.w : (Math.floor(b.x / 16) + 1) * 16;
      b.vx = 0;
    }
    const feet = b.y + b.h;
    b.y += b.vy;
    if (b.vy < 0) {
      if (this.touches(b, "#")) {
        b.y = (Math.floor(b.y / 16) + 1) * 16;
        b.vy = 0;
      }
      return false;
    }
    const top = Math.floor((b.y + b.h - 0.01) / 16) * 16;
    const under = { x: b.x, y: top, w: b.w, h: 1 };
    // a platform only catches feet that were above it
    if (this.touches(under, "#") || (!dropThrough && feet <= top + 0.01 && this.touches(under, "="))) {
      b.y = top - b.h;
      b.vy = 0;
      return true;
    }
    return false;
  }

  jump() {
    if (this.onGround || this.climbing) {
      this.body.vy = -SIDE_JUMP;
      this.onGround = false;
      this.climbing = false;
    }
  }

  dash() {
    if (this.dashCooldown > 0) return false;
    this.dashFrames = DASH_FRAMES;
    this.dashCooldown = DASH_COOLDOWN;
    this.climbing = false;
    this.dashDir = this.facing === "left" ? -1 : 1;
    return true;
  }

  // What a shot asks of the room it flies through.
  collidesWithWall(box) {
    return this.touches(box, "#");
  }

  // Keeps the player's own position on the side body, so their weapons start from the right place.
  place(player) {
    const b = this.body;
    player.pos.set(b.x + b.w / 2 - player.length / 2, b.y + b.h - player.width);
  }

  // One frame. move is the walk keys. fire and melee are the attack input, the same as in the
  // top-down rooms, and the player's own weapons handle it.
  update(player, move, fire = new p5.Vector(0, 0), melee = false) {
    const b = this.body;
    this.sounds = [];
    player.countDownTimers();
    if (this.dashCooldown > 0) this.dashCooldown--;
    this.place(player);
    player.updateDashTrail(this.dashFrames > 0);
    if (this.dashFrames === 0) {
      const swinging = player.isSlashing();
      // side on, attacks only go left or right: up and down are ignored
      if (player.facing === "up" || player.facing === "down") player.faceToward({ x: this.facing === "left" ? -1 : 1, y: 0 });
      const shot = player.fire(new p5.Vector(Math.sign(fire.x), 0), melee);
      if (!swinging && player.isSlashing() && player.slashKind !== "flurry") this.sounds.push("swing");
      if (shot) {
        this.shots.push(...[].concat(shot));
        this.sounds.push("shoot");
      }
    }
    player.updateSlash();
    // walking turns the player, unless an attack is holding them one way
    if (move.x !== 0 && !player.isSlashing() && !player.holding) player.faceToward({ x: move.x, y: 0 });
    // a spin turns the player all the way round, but only its left and right hits count
    if (player.facing === "left" || player.facing === "right") this.facing = player.facing;

    const onLadder = this.touches({ x: b.x + b.w / 2, y: b.y, w: 1, h: b.h }, "HD");
    if (onLadder && move.y !== 0) this.climbing = true;
    if (!onLadder) this.climbing = false;

    b.vx = Math.sign(move.x) * SIDE_WALK;
    if (player.dashFrames > 0) { // a charged weapon that carries the player, like the Burn Ball
      player.dashFrames--;
      b.vx = player.dashVel.x;
      b.vy = player.dashVel.y || (this.onGround ? SIDE_GRAVITY : 0);
      this.climbing = false;
    } else if (this.dashFrames > 0) {
      this.dashFrames--;
      b.vx = this.dashDir * DASH_SPEED * 0.7;
      // on the floor, keep pressing down so the dash still counts as standing
      b.vy = this.onGround ? SIDE_GRAVITY : 0;
    } else if (this.climbing) {
      b.vy = Math.sign(move.y) * SIDE_CLIMB;
    } else {
      b.vy = Math.min(SIDE_MAX_FALL, b.vy + SIDE_GRAVITY);
    }
    this.onGround = this.moveBox(b, this.climbing || move.y > 0);
    this.walkFrames = move.x !== 0 && this.onGround ? this.walkFrames + 1 : 0;

    if (this.climbing && this.touches({ x: b.x + b.w / 2, y: b.y, w: 1, h: 1 }, "D")) {
      this.done = true;
      return;
    }
    // spikes hurt and bounce the player up; a dash carries them over
    if (this.dashFrames === 0 && this.touches(b, "^")) {
      this.hurtPlayer(player);
      b.vy = -SIDE_SPIKE_BOUNCE;
      this.onGround = false;
    }
    this.place(player);
    this.updateEnemies(player);
    this.updateShots();
    const chest = this.chest;
    if (chest && !chest.opened && rectsOverlap(b, chest)) {
      chest.opened = true;
      player.inventory.add(new Gold(), SIDE_TREASURE);
      player.heal(player.maxHealth);
      this.sounds.push("chest", "coin");
    }
  }

  // Dash cannot be hit, as in the top-down rooms.
  hurtPlayer(player) {
    if (this.dashFrames > 0) return;
    if (player.takeDamage(1)) {
      this.sounds.push(player.isDead() ? "death" : "hurt");
    }
    player.knockbackTimer = 0; // the top-down shove has no place here
  }

  strike(e, damage) {
    e.hurt = 12;
    e.health -= damage;
    this.sounds.push(e.health > 0 ? "hit" : "enemy_kill");
  }

  updateShots() {
    for (const p of this.shots) {
      p.update(this);
      for (const e of this.enemies) {
        if (!p.alive || e.health <= 0 || p.hitEnemies.includes(e) || !rectsOverlap(p.getBounds(), e)) continue;
        p.hitEnemies.push(e);
        this.strike(e, p.damage);
        if (p.pierce > 0) p.pierce--;
        else p.alive = false;
      }
    }
    this.shots = this.shots.filter((p) => p.alive);
  }

  updateEnemies(player) {
    const sideways = player.facing === "left" || player.facing === "right";
    const sword = sideways ? player.getSlashHitbox() : null;
    // a new swing (or the next beat of a held attack) can hit everyone again
    const newSwing = player.slashFrames <= 2
      || (player.slashKind === "flurry" && player.slashFrames % HOLD_HIT_INTERVAL === 0);
    const b = this.body;
    for (const e of this.enemies) {
      const type = SIDE_ENEMIES[e.kind];
      e.age++;
      if (e.hurt > 0) e.hurt--;
      if (newSwing) e.struck = false;
      if (sword && !e.struck && rectsOverlap(sword, e)) {
        e.struck = true;
        this.strike(e, player.getSlashDamage());
      }
      if (e.kind === "f") {
        e.x += e.vx;
        if (this.touches(e, "#")) {
          e.vx = -e.vx;
          e.x += e.vx;
        }
        e.y = e.homeY + Math.sin(e.age / 20) * 18;
      } else if (e.kind === "g") {
        const ahead = e.vx > 0 ? e.x + e.w + 1 : e.x - 1;
        if ("#^".includes(this.charAt(ahead, e.y + e.h - 1)) || !"#=".includes(this.charAt(ahead, e.y + e.h + 1))) {
          e.vx = -e.vx;
        }
        e.x += e.vx;
      } else {
        if (e.grounded && e.age % 70 === 0) {
          e.vy = -3.8;
          e.vx = Math.sign(b.x - e.x) * type.speed;
        }
        e.vy = Math.min(SIDE_MAX_FALL, e.vy + SIDE_GRAVITY);
        e.grounded = this.moveBox(e);
        if (e.grounded) e.vx = 0;
      }
      if (e.health > 0 && rectsOverlap(b, e)) this.hurtPlayer(player);
    }
    this.enemies = this.enemies.filter((e) => e.health > 0);
  }
}
