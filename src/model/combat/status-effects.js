// What elemental hits leave on an enemy: Fire burns, Ice slows and Mind stuns. No p5 calls.
// Weapon hits build up: the effect starts on the BUILDUP_HITS-th hit of that element. A burn or a
// slow is then kept going by further hits. A stun is not, and hits during it do not count.
// Skills skip the buildup (trigger), and only freeze() holds an enemy solid: weapon Ice just slows.

const STATUS_EFFECTS = Object.freeze({
  Fire: Object.freeze({ frames: 180 }),
  Ice: Object.freeze({ frames: 120 }),
  Mind: Object.freeze({ frames: 30 })
});
const BUILDUP_HITS = 6; // weapon hits of one element before its effect starts
const CLASS_BUILDUP_HITS = 5; // the same, for the element of the attacking player's class
const BUILDUP_WINDOW = 180; // frames without a hit before the buildup is lost
const BURN_INTERVAL = 60; // frames between burn ticks
const BURN_DAMAGE = 0.75; // each tick
const SLOW_FACTOR = 0.5; // share of its speed a chilled enemy keeps
class StatusEffects {
  constructor() {
    this.active = {}; // element -> { frames left, frames until the next burn tick, frames left frozen }
    this.buildup = {}; // element -> { hits so far, frames left before they are lost }
  }

  // One weapon hit. Anything that is not an element is ignored. duration stretches how long the
  // effect lasts. favored is true for the attacker's class element, which needs fewer hits.
  // Returns true when this hit started the effect.
  apply(element, duration = 1, favored = false) {
    if (!STATUS_EFFECTS[element]) {
      return false;
    }
    if (this.has(element)) {
      if (element !== "Mind") {
        this.trigger(element, duration); // keeps a burn or a slow going
      }
      return false;
    }
    const meter = this.buildup[element] || { hits: 0, timer: 0 };
    meter.hits++;
    meter.timer = BUILDUP_WINDOW;
    this.buildup[element] = meter;
    if (meter.hits < (favored ? CLASS_BUILDUP_HITS : BUILDUP_HITS)) {
      return false;
    }
    this.trigger(element, duration);
    return true;
  }

  // Starts (or restarts) an effect at once, with no buildup.
  trigger(element, duration = 1) {
    const effect = STATUS_EFFECTS[element];
    if (!effect) {
      return;
    }
    delete this.buildup[element];
    if (!this.active[element]) {
      // The tick timer is not restarted by a refresh, so rapid hits cannot hold the burn off.
      this.active[element] = { frames: 0, tickTimer: BURN_INTERVAL, frozen: 0 };
    }
    const status = this.active[element];
    status.frames = Math.max(status.frames, Math.round(effect.frames * duration));
  }

  // Holds the enemy solid for this many frames. It stays slowed for a while after it thaws.
  freeze(frames) {
    this.trigger("Ice");
    const status = this.active.Ice;
    status.frozen = Math.max(status.frozen, frames);
    status.frames = Math.max(status.frames, frames + STATUS_EFFECTS.Ice.frames);
  }

  has(element) {
    return this.active[element] !== undefined;
  }

  isFrozen() {
    return this.has("Ice") && this.active.Ice.frozen > 0;
  }

  getSpeedFactor() {
    if (this.isFrozen()) {
      return 0;
    }
    if (this.has("Ice")) {
      return SLOW_FACTOR;
    }
    return 1;
  }

  // One element that has an effect running, for tinting, or null.
  getTintElement() {
    const elements = Object.keys(this.active);
    if (elements.length === 0) {
      return null;
    }
    return elements[elements.length - 1];
  }

  isStunned() {
    return this.has("Mind") || this.isFrozen();
  }

  // Call once per frame. Returns the burn damage due this frame, usually 0.
  update() {
    let damage = 0;
    for (const element of Object.keys(this.buildup)) {
      if (--this.buildup[element].timer <= 0) {
        delete this.buildup[element];
      }
    }
    for (const element of Object.keys(this.active)) {
      const status = this.active[element];
      status.frames--;
      if (status.frozen > 0) {
        status.frozen--;
      }
      if (element === "Fire") {
        status.tickTimer--;
        if (status.tickTimer === 0) {
          damage = BURN_DAMAGE;
          status.tickTimer = BURN_INTERVAL;
        }
      }
      if (status.frames <= 0) {
        delete this.active[element];
      }
    }
    return damage;
  }
}
