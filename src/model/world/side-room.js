// Sidescroller rooms: a room seen from the side, with gravity. It runs on its own while
// run.side is set; the top-down room waits underneath. No p5 drawing calls, so Jasmine can test it.
// Legend: # solid, = one-way platform, H ladder, ^ spikes, D way out (top of a ladder),
// P where the player lands, C treasure chest, g Grubbin, f Flitter, s Springer, . air.

const SIDE_GRAVITY = 0.25;
const SIDE_JUMP = 4.3; // a little over two tiles high
const SIDE_WALK = 1.6;
const SIDE_CLIMB = 1.2;
const SIDE_MAX_FALL = 5;
const SIDE_SWING_FRAMES = 14;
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
    this.swing = 0;
    this.attackHeld = false;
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
    return true;
  }

  // The sword's reach, while it is out.
  swordBox() {
    if (this.swing <= 0) return null;
    const b = this.body;
    return { x: this.facing === "right" ? b.x + b.w : b.x - 16, y: b.y, w: 16, h: b.h };
  }

  // One frame. move is the walk keys, attack is true while an attack key is held.
  update(player, move, attack) {
    const b = this.body;
    this.sounds = [];
    if (this.dashCooldown > 0) this.dashCooldown--;
    if (player.invulnFrames > 0) player.invulnFrames--;
    if (this.swing > 0) this.swing--;
    if (attack && !this.attackHeld && this.swing === 0 && player.getMeleeWeapon()) {
      this.swing = SIDE_SWING_FRAMES;
      this.sounds.push("swing");
      for (const e of this.enemies) e.struck = false;
    }
    this.attackHeld = attack;
    if (move.x !== 0 && this.swing === 0) this.facing = move.x > 0 ? "right" : "left";

    const onLadder = this.touches({ x: b.x + b.w / 2, y: b.y, w: 1, h: b.h }, "HD");
    if (onLadder && move.y !== 0) this.climbing = true;
    if (!onLadder) this.climbing = false;

    b.vx = Math.sign(move.x) * SIDE_WALK;
    if (this.dashFrames > 0) {
      this.dashFrames--;
      b.vx = (this.facing === "right" ? 1 : -1) * DASH_SPEED * 0.7;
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
    // a dash carries the player over spikes, and only ending in them hurts
    if (this.dashFrames === 0 && this.touches(b, "^")) {
      this.hurtPlayer(player);
      b.x = this.start.x;
      b.y = this.start.y;
      b.vy = 0;
    }
    this.updateEnemies(player);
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

  updateEnemies(player) {
    const sword = this.swordBox();
    const b = this.body;
    for (const e of this.enemies) {
      const type = SIDE_ENEMIES[e.kind];
      e.age++;
      if (e.hurt > 0) e.hurt--;
      if (sword && !e.struck && rectsOverlap(sword, e)) {
        e.struck = true;
        e.hurt = 12;
        e.health -= player.getMeleeWeapon().damage;
        this.sounds.push(e.health > 0 ? "hit" : "enemy_kill");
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
