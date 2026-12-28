// A shot the player can send back. A sword swing that touches it turns it round, and it flies
// home and hurts whoever fired it (see Run.reflectShots). Model code: no drawing.
// Load it after projectile.js.
const MIRROR_ORB_SCALE = 4; // a 32x32 orb
const MIRROR_ORB_REACH = 40; // pixels from the player's middle: farther out, a swing only whiffs
const MIRROR_ORB_KINDS = Object.freeze(["pink", "purple"]);
const MIRROR_ORB_TURN = 0.25; // radians per frame a sent back orb can curve toward its owner

class MirrorOrb extends Projectile {
  // owner is the enemy that fired it. reflect is { damage, speed, heal }: what the right orb does to
  // the owner, how fast it flies once sent back, and how much the wrong one heals the owner
  // instead. kind is "pink" or "purple": the right one matches the side the owner shows.
  constructor(x, y, dir, damage, speed, owner, reflect, kind = "pink") {
    super(x, y, dir, damage, speed);
    this.owner = owner;
    this.kind = kind;
    this.reflect = reflect;
    this.reflectable = true;
    this.reflected = false;
    this.wrong = false; // decided by the swing, so a later flip cannot change the answer
    this.resize(MIRROR_ORB_SCALE);
  }

  // A sent back orb no longer hurts the player.
  canHurt() {
    return !this.reflected;
  }

  // True when the orb is close enough to the player for a swing to catch it.
  isInReach(playerCenter) {
    const mine = this.getCenter();
    return Math.hypot(mine.x - playerCenter.x, mine.y - playerCenter.y) <= MIRROR_ORB_REACH;
  }

  // Turns the orb round toward its owner, faster than it came. Does nothing a second time.
  sendBack() {
    if (this.reflected || !this.alive) {
      return false;
    }
    const mine = this.getCenter();
    const theirs = this.owner.getCenter();
    this.vel.set(theirs.x - mine.x, theirs.y - mine.y);
    if (this.vel.magSq() === 0) {
      this.vel.set(0, 1); // right on top of it: any way will do
    }
    this.vel.setMag(this.reflect.speed);
    this.homing = MIRROR_ORB_TURN;
    this.reflected = true;
    holdStill(this.owner); // so it does not teleport away from the orb coming back
    this.wrong = this.kind !== this.owner.faceColor;
    return true;
  }

  getCenter() {
    return { x: this.pos.x + this.length / 2, y: this.pos.y + this.width / 2 };
  }

  update(room) {
    if (this.reflected && this.alive) {
      this.steerToward(this.owner.getCenter());
    }
    super.update(room);
    if (!this.reflected || !this.alive || this.owner.isDead()) {
      return;
    }
    if (rectsOverlap(this.getBounds(), this.owner.getBounds())) {
      if (this.wrong) {
        this.owner.health = Math.min(this.owner.maxHealth, this.owner.health + this.reflect.heal);
      } else {
        this.owner.takeDamage(this.reflect.damage, this.vel, null, { reflected: true });
      }
      this.alive = false;
    }
  }
}
