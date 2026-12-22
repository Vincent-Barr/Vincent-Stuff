// One frame of the enemy: update() and the steps it is made of, falling into pits, keeping apart from other enemies and walking routes along the tiles.
// Part of the Enemy class: enemy.js holds the constructor and the basics, and loads first. These methods
// are added to Enemy by addEnemyMethods(), so they are used exactly as if they were written in the class.

class EnemyUpdateMethods {
  // Call once per frame. Counts the timers down and runs the type's move behavior. A frame goes to
  // the first of these that applies: dead, downed, burned to death, appearing, waking, frozen; any
  // other frame is a normal one (updateActive).
  update(player, room) {
    if (this.isDead()) {
      return;
    }
    if (this.isDowned()) {
      this.updateDowned();
      return;
    }
    this.age++;
    this.segmentPops = this.segmentPops.filter((pop) => ++pop.age < SEGMENT_POP_FRAMES);
    this.burnTick = this.statuses.update(); // what the burn took this frame, for the run to show
    if (this.burnTick > 0) {
      this.loseHealth(this.burnTick);
      if (this.isDead()) {
        return;
      }
    }
    if (this.isSpawning()) {
      this.spawnTimer--;
      this.walkFrames = 0;
      return;
    }
    if (this.isWaking()) {
      this.updateWaking(player, room);
      return;
    }
    if (this.hitStunTimer > 0) {
      this.updateHitStun(room);
      return;
    }
    this.countDownTimers();
    this.endSwingWhenDone();
    this.updateHeight();
    if (this.isFrozen()) {
      this.updateFrozen(room);
      return;
    }
    this.updateActive(player, room);
  }

  // Lying on the ground between lives (see goDownIfRevives): only the timers run, until it gets up.
  updateDowned() {
    this.burnTick = 0;
    this.age++;
    this.hurtTimer = Math.max(0, this.hurtTimer - 1);
    this.downedTimer--;
    if (this.downedTimer <= 0) {
      this.revive();
    }
  }

  // Waking from sleep. Only a spinner keeps its move running while it does.
  updateWaking(player, room) {
    const move = ENEMY_MOVES[this.getMoveName()];
    if (move.spinWhileWaking) {
      move.run(this, player, room);
    }
    this.wakeTimer--;
    this.walkFrames = 0;
  }

  // The timers that count down once a frame while the enemy is up and about. (stunTimer is counted
  // last, at the end of updateActive, so a stun of 20 frames holds the enemy for all 20 of them.)
  countDownTimers() {
    for (const timer of ["damageCooldown", "ramCooldown", "attackTimer", "hurtTimer", "blockTimer",
      "phaseFlashTimer", "recoverTimer", "stateTimer"]) {
      this[timer] = Math.max(0, this[timer] - 1);
    }
  }

  // A swing that has run its time ends, and the enemy faces the way it did before it.
  endSwingWhenDone() {
    if (this.state === "swing" && this.stateTimer === 0) {
      this.setState("idle", 0);
      this.facingDir = this.facingBeforeSwing;
    }
  }

  // A radish drops in from above once; everything else holds the height of what it is doing.
  updateHeight() {
    if (this.type.move === "radish") {
      if (!this.radishLanded && stepHeight(this)) {
        this.radishLanded = true;
      }
    } else {
      this.z = this.getAirHeight();
    }
  }

  // Frozen solid. A shoved one slides along its line and shatters on whatever it hits.
  updateFrozen(room) {
    this.frozenTimer--;
    if (this.slide) {
      const before = this.pos.copy();
      moveWithCollision(this, this.slide.x, this.slide.y, room);
      if (Math.abs(this.pos.x - before.x - this.slide.x) >= 0.01
          || Math.abs(this.pos.y - before.y - this.slide.y) >= 0.01) {
        this.shatter(); // it hit something
      }
    }
    if (this.frozenTimer === 0) {
      this.slide = null; // thawed
    }
    this.walkFrames = 0;
  }

  // A normal frame: sense the player, then be shoved or run the type's move, then animate.
  updateActive(player, room) {
    const moveName = this.getMoveName();
    if (this.lastMoveName !== null && moveName !== this.lastMoveName) {
      this.resetMoveState(); // a phase swapped the move, so the old state means nothing now
    }
    this.lastMoveName = moveName;
    const before = this.pos.copy();
    const aware = this.senseTarget(player, room);
    if (aware && this.state !== "attack" && !this.usesLineVision() && !this.facesTravel()) {
      this.faceToward(player); // the facing is locked while a swing is out
    }
    if (this.knockbackTimer > 0) {
      this.slideKnockback(room);
    } else if (this.canRunMove()) {
      ENEMY_MOVES[moveName].run(this, player, room);
      this.separate(room);
    }
    this.updateWalkFrames(moveName, before);
    this.updateSegments();
    this.fallIntoPit(room);
    this.stunTimer = Math.max(0, this.stunTimer - 1);
  }

  slideKnockback(room) {
    moveWithCollision(this, this.knockback.x, this.knockback.y, room);
    this.knockback.mult(ENEMY_KNOCKBACK_DECAY);
    this.knockbackTimer--;
  }

  // Stunned after hitting the player. It is shoved but does nothing else, and whatever it was in
  // the middle of (a windup, a swing, a cooldown) waits. Only the hit flashes keep counting down.
  updateHitStun(room) {
    this.hitStunTimer--;
    for (const timer of ["damageCooldown", "ramCooldown", "hurtTimer", "blockTimer"]) {
      this[timer] = Math.max(0, this[timer] - 1);
    }
    if (this.knockbackTimer > 0) {
      this.slideKnockback(room);
    }
    this.walkFrames = 0;
    this.updateSegments();
    this.fallIntoPit(room);
  }

  // False while it is stunned, recovering, planted or held by a status: then it only gets shoved.
  canRunMove() {
    return this.stunTimer === 0 && this.recoverTimer === 0 && !this.isPlanted() && !this.statuses.isStunned();
  }

  // Which frame of the walk or stomp animation it is on. before is where it stood at the start of the frame.
  updateWalkFrames(moveName, before) {
    if (moveName !== "stomp") {
      this.walkFrames = this.pos.dist(before) > 0.01 ? this.walkFrames + 1 : 0;
      return;
    }
    const period = this.type.stompFrames + this.type.stompRest;
    const phase = (this.age - 1) % period;
    if (phase < this.type.stompFrames) {
      const cycle = Math.floor((this.age - 1) / period) % 2;
      const sequenceFrame = Math.floor(phase * 4 / this.type.stompFrames);
      this.walkFrames = (sequenceFrame + cycle * 4) * ENEMY_STOMP_ANIMATION_FRAME_TIME;
    } else {
      this.walkFrames = 0;
    }
  }

  // A shove can carry it over a pit. Fliers and bosses stay up, and one in the air for a pound is
  // over the pit, not in it.
  fallIntoPit(room) {
    if (this.type.flies || this.type.boss || this.getPoundJump() || !room || typeof room.isPitAt !== "function") {
      return;
    }
    const center = this.getCenter();
    if (room.isPitAt(center.x, center.y)) {
      this.fall();
    }
  }

  // True while the enemy keeps out of pits. A flier crosses them, and a shoved enemy goes wherever
  // the shove takes it. moveWithCollision reads this.
  get avoidsPits() {
    return !this.type.flies && this.knockbackTimer <= 0 && !this.getPoundJump();
  }

  // Drops into a pit and dies there. The room treats it like any other kill.
  fall() {
    this.health = 0;
    this.fell = true;
    this.knockbackTimer = 0;
  }

  // Gives way to overlapping neighbors so a group does not collapse into one blob.
  // Turrets stay put, and a dash keeps its line.
  separate(room) {
    const move = ENEMY_MOVES[this.getMoveName()];
    if (!room || !room.enemies || move.stationary || (move.spinWhileWaking && !this.spinVelocity)
        || (move.dashState && this.state === move.dashState)) {
      return;
    }
    const mine = this.getCenter();
    for (const other of room.enemies) {
      if (other === this || other.isDead() || other.isDowned() || other.isSpawning()) {
        continue;
      }
      const theirs = other.getCenter();
      let dx = mine.x - theirs.x;
      let dy = mine.y - theirs.y;
      const minDist = ((this.length + other.length) / 2) * ENEMY_SEPARATION_FRACTION;
      if (dx * dx + dy * dy >= minDist * minDist) {
        continue;
      }
      if (dx === 0 && dy === 0) {
        dx = room.enemies.indexOf(this) > room.enemies.indexOf(other) ? 1 : -1; // exact overlap
      }
      const dist = Math.hypot(dx, dy);
      const push = Math.min(ENEMY_SEPARATION_SPEED, minDist - dist);
      moveWithCollision(this, (dx / dist) * push, (dy / dist) * push, room);
    }
  }

  // A label for the tile a pixel point is on, to tell whether a route's goal has moved.
  tileKey(point, room) {
    const ts = room.tileSize;
    return Math.floor((point.x - room.x) / ts) + "," + Math.floor((point.y - room.y) / ts);
  }

  // Follows the tiles toward the player while within range, then toward where they were last noticed.
  moveAlongTiles(player, room, speed = this.getSpeed()) {
    const target = this.getTarget(player, room);
    if (target) {
      this.walkTileRoute(target, room, speed);
    }
  }

  // Walks one frame toward a point along whole tiles, in straight horizontal and vertical lines
  // and around walls. The route is rebuilt every ENEMY_REPLAN_FRAMES frames, when the goal moves
  // to another tile, and after a shove. It first lines up with the row or column it is about to
  // run along, so it ends up on the tile grid.
  walkTileRoute(target, room, speed = this.getSpeed()) {
    if (this.isDead() || !target) {
      return;
    }
    if (!room || typeof room.findTilePath !== "function") {
      const step = target.copy().sub(this.getCenter()); // no tile map, so just head straight there
      if (step.magSq() >= 1) {
        step.setMag(speed);
        moveWithCollision(this, step.x, step.y, room);
      }
      return;
    }
    const ts = room.tileSize;
    const goal = this.tileKey(target, room);
    this.routeAge++;
    if (!this.route || goal !== this.routeGoal || this.routeAge >= ENEMY_REPLAN_FRAMES) {
      const startCol = Math.round((this.pos.x - room.x) / ts);
      const startRow = Math.round((this.pos.y - room.y) / ts);
      const fw = Math.ceil(this.length / ts);
      const fh = Math.ceil(this.width / ts);
      const found = room.findTilePath(startCol, startRow, fw, fh, target.x, target.y);
      if (found === null) {
        this.alertTimer = 0; // no way there, so stop hunting that spot
      }
      this.route = found || [];
      this.routeGoal = goal;
      this.routeAge = 0;
    }
    const tiny = 0.000001;
    let remaining = speed;
    while (remaining > tiny && this.route.length > 0) {
      const next = this.route[0];
      const dx = room.x + next.col * ts - this.pos.x;
      const dy = room.y + next.row * ts - this.pos.y;
      if (Math.abs(dx) < tiny && Math.abs(dy) < tiny) {
        this.route.shift();
        continue;
      }
      // Line up across the lane first, then run along it.
      const alongX = next.horizontal ? Math.abs(dy) < tiny : Math.abs(dx) >= tiny;
      const delta = alongX ? dx : dy;
      const move = Math.sign(delta) * Math.min(Math.abs(delta), remaining);
      const startX = this.pos.x;
      const startY = this.pos.y;
      moveWithCollision(this, alongX ? move : 0, alongX ? 0 : move, room);
      const moved = Math.abs(this.pos.x - startX) + Math.abs(this.pos.y - startY);
      if (moved < tiny) {
        this.routeAge = ENEMY_REPLAN_FRAMES; // blocked, so plan again next frame
        return;
      }
      remaining -= moved;
      if (this.usesLineVision() || this.facesTravel()) {
        this.faceDirection(alongX ? move : 0, alongX ? 0 : move); // look where it is going
      }
    }
  }

  // Moves straight toward the player while within range, then toward where they were last noticed.
  // Ignores the tile grid, for anything that flies or dashes.
  moveToward(player, room) {
    if (this.isDead()) {
      return;
    }
    const target = this.getTarget(player, room);
    if (!target) {
      return;
    }
    const step = target.sub(this.getCenter());
    if (step.magSq() < 1) {
      return; // already standing on the last known spot
    }
    step.setMag(this.getSpeed());
    moveWithCollision(this, step.x, step.y, room);
  }
}

addEnemyMethods(EnemyUpdateMethods);
