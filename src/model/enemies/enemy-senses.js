// What the enemy can see and which way it faces: line of sight, sight lanes, awareness of the player and the target it hunts.
// Part of the Enemy class: enemy.js holds the constructor and the basics, and loads first. These methods
// are added to Enemy by addEnemyMethods(), so they are used exactly as if they were written in the class.

class EnemySensesMethods {
  // The speed while the player is in sight: type.sightSpeed when it has one, else the normal speed.
  getSightSpeed() {
    const sightSpeed = (this.type.sightSpeed || 0) * this.statuses.getSpeedFactor();
    return Math.max(this.getSpeed(), sightSpeed);
  }

  // True when the player is inside detection range and, if a room is given, no wall is between.
  // Works on plain numbers because it runs several times per enemy per frame.
  canSee(player, room) {
    if (this.usesLineVision()) {
      return this.seesAlongFacing(player, room);
    }
    const ex = this.pos.x + this.length / 2;
    const ey = this.pos.y + this.width / 2;
    const px = player.pos.x + player.length / 2;
    const py = player.pos.y + player.width / 2;
    const dx = px - ex;
    const dy = py - ey;
    if (dx * dx + dy * dy > this.detectionRange * this.detectionRange) {
      return false;
    }
    if (room && !this.isDirectMover() && typeof room.hasLineOfSight === "function") {
      return room.hasLineOfSight(ex, ey, px, py);
    }
    return true;
  }

  // True for enemies that only see along the row or column of tiles they face (type.vision).
  usesLineVision() {
    return this.type.vision === "line";
  }

  // Line vision: true when the player stands in the same tile row or column the enemy faces, ahead
  // of it, within detection range, with no wall in between.
  seesAlongFacing(player, room) {
    const ts = room ? room.tileSize : TILE_SIZE;
    const originX = room ? room.x : 0;
    const originY = room ? room.y : 0;
    const from = this.getCenter();
    const to = player.getCenter();
    const ahead = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[this.facingDir];
    const horizontal = ahead[1] === 0;
    const myLane = Math.floor(((horizontal ? from.y : from.x) - (horizontal ? originY : originX)) / ts);
    const theirLane = Math.floor(((horizontal ? to.y : to.x) - (horizontal ? originY : originX)) / ts);
    if (myLane !== theirLane) {
      return false;
    }
    const distance = horizontal ? (to.x - from.x) * ahead[0] : (to.y - from.y) * ahead[1];
    if (distance <= 0 || distance > this.detectionRange) {
      return false;
    }
    if (!room || typeof room.hasLineOfSight !== "function") {
      return true;
    }
    return horizontal
      ? room.hasLineOfSight(from.x, from.y, to.x, from.y)
      : room.hasLineOfSight(from.x, from.y, from.x, to.y);
  }

  // How far a straight line from `from` toward (dx, dy), a unit direction, runs before it meets a
  // wall, up to the detection range. Checks the same way Room.hasLineOfSight does.
  sightRayLength(room, from, dx, dy) {
    const range = this.detectionRange;
    if (!room || typeof room.isWallAt !== "function") {
      return range;
    }
    const step = room.tileSize / 4;
    for (let d = step; d <= range; d += step) {
      if (room.isWallAt(from.x + dx * d, from.y + dy * d)) {
        return d - step;
      }
    }
    return range;
  }

  // The strips this enemy can actually see or shoot along, for the debug overlay. Each strip is a
  // list of four { x, y } corners. Two kinds of enemy have them:
  //  - line vision (type.vision "line"): the tile row or column it faces, ahead of it, up to the
  //    detection range or the first wall (the same test as seesAlongFacing).
  //  - an inLine shooter (attack.inLine with aimSteps): one strip along each direction it can aim,
  //    as wide as the player has to be inside for the shot to hit (the same test as
  //    playerInShotLine). playerWidth is the player's hitbox width.
  //  - an inLine zap: the four bolt boxes (the same test as playerInZapLine).
  // Any other enemy has none, and sees in a circle of detection range.
  getSightLanes(room, playerWidth = TILE_SIZE) {
    const from = this.getCenter();
    const lanes = [];
    if (this.usesLineVision()) {
      const ts = room ? room.tileSize : TILE_SIZE;
      const ahead = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[this.facingDir];
      const horizontal = ahead[1] === 0;
      const length = this.sightRayLength(room, from, ahead[0], ahead[1]);
      const origin = room ? (horizontal ? room.y : room.x) : 0;
      const across = horizontal ? from.y : from.x;
      const start = origin + Math.floor((across - origin) / ts) * ts; // edge of the tile row or column
      const near = horizontal ? from.x : from.y;
      const far = near + (horizontal ? ahead[0] : ahead[1]) * length;
      lanes.push(
        horizontal
          ? [{ x: near, y: start }, { x: far, y: start }, { x: far, y: start + ts }, { x: near, y: start + ts }]
          : [{ x: start, y: near }, { x: start + ts, y: near }, { x: start + ts, y: far }, { x: start, y: far }]
      );
    }
    const attack = this.getAttack();
    if (attack && attack.kind === "zap" && attack.inLine) {
      const boxes = this.getZapBoxes(attack);
      for (const side of ["right", "down", "left", "up"]) {
        const b = boxes[side];
        lanes.push([{ x: b.x, y: b.y }, { x: b.x + b.w, y: b.y }, { x: b.x + b.w, y: b.y + b.h }, { x: b.x, y: b.y + b.h }]);
      }
    }
    if (attack && attack.kind === "shoot" && attack.inLine && attack.aimSteps) {
      const half = (playerWidth + PROJECTILE_WIDTH) / 2 - ENEMY_LINE_MARGIN;
      for (let k = 0; k < attack.aimSteps; k++) {
        const angle = (k * 2 * Math.PI) / attack.aimSteps;
        const dx = Math.cos(angle);
        const dy = Math.sin(angle);
        const length = this.sightRayLength(room, from, dx, dy);
        const nx = -dy * half; // sideways, across the strip
        const ny = dx * half;
        lanes.push([
          { x: from.x + nx, y: from.y + ny },
          { x: from.x + dx * length + nx, y: from.y + dy * length + ny },
          { x: from.x + dx * length - nx, y: from.y + dy * length - ny },
          { x: from.x - nx, y: from.y - ny }
        ]);
      }
    }
    return lanes;
  }

  // True when the player is inside detection range, walls or not. An enemy hears the player
  // through a wall and walks around it. Shooting and sight speed still need canSee. Line vision
  // enemies are only ever aware of a player they can see along their facing.
  isAware(player, room) {
    if (this.usesLineVision()) {
      return this.canSee(player, room);
    }
    const dx = player.pos.x + player.length / 2 - (this.pos.x + this.length / 2);
    const dy = player.pos.y + player.width / 2 - (this.pos.y + this.width / 2);
    return dx * dx + dy * dy <= this.detectionRange * this.detectionRange;
  }

  // Remembers where the player was while within range, and counts the memory down once the player
  // is out of range. Returns whether the enemy is aware of the player right now.
  senseTarget(player, room) {
    if (this.isAware(player, room)) {
      this.alertTimer = this.usesLineVision() ? ENEMY_LINE_ALERT_FRAMES : ENEMY_ALERT_FRAMES;
      this.lastKnown = player.getCenter();
      return true;
    }
    if (this.alertTimer > 0) {
      this.alertTimer--;
      const spot = this.lastKnown;
      // Arrived when the walk along the tile route to the spot's tile is finished, or, with no tile
      // map to route over, when it is standing close enough to the spot.
      const routeDone =
        spot && room && this.route !== null && this.route.length === 0 && this.routeGoal === this.tileKey(spot, room);
      const closeEnough = spot && spot.dist(this.getCenter()) < Math.max(2, this.getSpeed());
      if (routeDone || closeEnough) {
        this.alertTimer = 0;
      }
    }
    if (this.alertTimer === 0) {
      this.lastKnown = null;
    }
    return false;
  }

  // The point to move toward: the player while within range, else the last place they were
  // noticed, else null.
  getTarget(player, room) {
    if (this.isAware(player, room)) {
      return player.getCenter();
    }
    if (this.alertTimer > 0 && this.lastKnown) {
      return this.lastKnown.copy();
    }
    return null;
  }

  // Direction from this enemy to the player, never zero.
  directionTo(player) {
    const dir = player.getCenter().sub(this.getCenter());
    if (dir.magSq() === 0) {
      return p5.Vector.fromAngle(this.facingAngle);
    }
    return dir;
  }

  // Remembers which way the player is. The art picks its direction from these.
  faceToward(player) {
    const toPlayer = player.getCenter().sub(this.getCenter());
    this.faceDirection(toPlayer.x, toPlayer.y);
  }

  // Turns to face the way (dx, dy) points. Used for walking and for looking at the player.
  faceDirection(dx, dy) {
    this.facingLeft = dx < 0;
    this.facingAngle = Math.atan2(dy, dx);
    this.facingDir = this.sideToward(dx, dy);
  }

  // Which of the four sides ("up", "down", "left" or "right") the way (dx, dy) points toward most.
  // Changes nothing: faceDirection turns the enemy to it, and a zap checks it before turning.
  sideToward(dx, dy) {
    if (Math.abs(dy) > Math.abs(dx)) {
      return dy > 0 ? "down" : "up";
    }
    return dx < 0 ? "left" : "right";
  }
}

addEnemyMethods(EnemySensesMethods);
