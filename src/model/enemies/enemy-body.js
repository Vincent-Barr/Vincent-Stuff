// The enemy's shape in the world: its body segments, hitboxes, center and height off the ground.
// Part of the Enemy class: enemy.js holds the constructor and the basics, and loads first. These methods
// are added to Enemy by addEnemyMethods(), so they are used exactly as if they were written in the class.

class EnemyBodyMethods {
  // Tapers the body from the first segment to the tail, however many are left.
  sizeSegments() {
    const config = this.type.segments;
    if (!config) {
      return;
    }
    const last = this.segments.length - 1;
    this.segments.forEach((segment, i) => {
      segment.size = last <= 0 ? config.size : config.size + (config.tailSize - config.size) * (i / last);
    });
  }

  // Moves the body after the head: each segment eases toward the spot on the head's trail that is
  // spacing pixels farther back than the one in front. Call once per frame, after the head moves.
  updateSegments() {
    const config = this.type.segments;
    if (!config) {
      return;
    }
    const center = this.getCenter();
    const newest = this.trail[0];
    if (!newest || Math.hypot(center.x - newest.x, center.y - newest.y) >= SEGMENT_TRAIL_STEP) {
      this.trail.unshift({ x: center.x, y: center.y });
      const keep = Math.ceil((this.segmentsAtStart + 2) * config.spacing / SEGMENT_TRAIL_STEP) + 4;
      if (this.trail.length > keep) {
        this.trail.length = keep;
      }
    }
    this.segments.forEach((segment, i) => {
      const target = this.getTrailPoint((i + 1) * config.spacing, center);
      segment.x += (target.x - segment.x) * SEGMENT_FOLLOW;
      segment.y += (target.y - segment.y) * SEGMENT_FOLLOW;
      segment.hurtTimer = Math.max(0, segment.hurtTimer - 1);
    });
  }

  // The point on the head's trail this many pixels back along it, or its oldest point when the
  // trail is shorter. The trail starts at the head's present center.
  getTrailPoint(distance, center = this.getCenter()) {
    let from = center;
    let left = distance;
    for (const point of this.trail) {
      const step = Math.hypot(point.x - from.x, point.y - from.y);
      if (step >= left && step > 0) {
        const t = left / step;
        return { x: from.x + (point.x - from.x) * t, y: from.y + (point.y - from.y) * t };
      }
      left -= step;
      from = point;
    }
    return { x: from.x, y: from.y };
  }

  // Every box that can be hit or can hurt the player: the head, then each segment as { part, x, y,
  // w, h }. part is "head" or the segment's index.
  getHurtboxes() {
    const boxes = this.segments.map((segment, i) => ({
      part: i,
      x: segment.x - segment.size / 2,
      y: segment.y - segment.size / 2,
      w: segment.size,
      h: segment.size
    }));
    boxes.push({ part: "head", ...this.getBounds() });
    return boxes;
  }

  // Which part of the enemy a rectangle touches: a segment's index (the one nearest the head if it
  // touches several), "head", or null for a miss. A plain enemy is all head.
  hitPart(rect) {
    for (const box of this.getHurtboxes()) {
      if (rectsOverlap(box, rect)) {
        return box.part;
      }
    }
    return null;
  }

  getBounds() {
    return { x: this.pos.x, y: this.pos.y, w: this.length, h: this.width };
  }

  // The pound attack it is in the air for right now, or null. A pound is the enemy's own attack or
  // a slam attached to its shot.
  getPoundJump() {
    const attack = this.getAttack();
    const pound = attack && (attack.kind === "pound"
      ? attack
      : attack.slam && this.memory.activeAttack === "slam" ? attack.slam : null);
    return pound && this.state === "attack" ? pound : null;
  }

  // How far off the ground it is right now: ordinary hops and bounces, or a pound attack.
  getAirHeight() {
    const pound = this.getPoundJump();
    if (pound) {
      return poundHeight(pound, this.stateTimer);
    }
    const peak = this.type.hopHeight || 0;
    if (peak === 0) {
      return 0;
    }
    if (this.type.move === "hop" && this.state === "hop") {
      const total = this.type.hopFrames;
      return hopArc((total - this.stateTimer) / total, peak);
    }
    if (this.type.move === "bounce" && this.state === "bounce") {
      const period = this.type.bouncePeriod || 30;
      return hopArc((this.age % period) / period, peak);
    }
    return 0;
  }

  getCenter() {
    return new p5.Vector(this.pos.x + this.length / 2, this.pos.y + this.width / 2);
  }

  // The box the sword (or bolt) covers, on the side the enemy faces. It reaches `reach` pixels
  // from the enemy's center and is `thickness` wide, which is `reach` for a sword, so a sword
  // covers a square. Matches the four way swing art. `raise` lifts a box that points left or right
  // that many pixels, for an enemy whose hands are above its middle. `verticalRaise` does the same
  // for a box that points up or down: the whole box moves up that many pixels. `facing` is the side
  // to take the box for, the side the enemy faces unless another is given.
  getSwingBox(reach, thickness = reach, raise = 0, verticalRaise = 0, facing = this.facingDir) {
    const c = this.getCenter();
    if (facing === "left") {
      return { x: c.x - reach, y: c.y - thickness / 2 - raise, w: reach, h: thickness };
    }
    if (facing === "right") {
      return { x: c.x, y: c.y - thickness / 2 - raise, w: reach, h: thickness };
    }
    if (facing === "up") {
      return { x: c.x - thickness / 2, y: c.y - reach - verticalRaise, w: thickness, h: reach };
    }
    return { x: c.x - thickness / 2, y: c.y - verticalRaise, w: thickness, h: reach };
  }

  // The four sides' bolt boxes of a zap attack, keyed by side. They are the boxes meleeHit hurts
  // the player in, with the raises, so they are where a zap can land.
  getZapBoxes(attack) {
    const boxes = {};
    for (const side of ["right", "down", "left", "up"]) {
      boxes[side] = this.getSwingBox(attack.reach, attack.thickness, attack.sideRaise, attack.verticalRaise, side);
    }
    return boxes;
  }
}

addEnemyMethods(EnemyBodyMethods);
