// What an elemental hit leaves on an enemy: Fire burns, Ice chills and Mind stuns. No p5 calls.
// Hitting again restarts the effect. The burn and the chill build up, to their caps: each burn stack
// adds to the damage, and a chill slows the enemy until the third one freezes it solid for a while.
// A thawed enemy cannot be frozen again straight away (it can still be chilled).

const STATUS_EFFECTS = Object.freeze({
  Fire: Object.freeze({ frames: 180, maxStacks: 3 }),
  Ice: Object.freeze({ frames: 120, maxStacks: 3 }),
  // shortcut: shorter than the 40 frame weapon cooldown so one Mind weapon cannot stun forever,
  // add a stun immunity window if faster Mind weapons appear.
  Mind: Object.freeze({ frames: 30, maxStacks: 1 })
});
const BURN_INTERVAL = 60; // frames between burn ticks
const BURN_DAMAGE = 0.25; // per stack, each tick
const SLOW_FACTOR = 0.5; // share of its speed a chilled enemy keeps
const FREEZE_FRAMES = 75; // how long a frozen enemy cannot move or act
const FREEZE_IMMUNITY = 150; // frames after a thaw when it can be chilled but not frozen again

class StatusEffects {
  constructor() {
    this.active = {}; // element -> { frames left, stacks, frames until the next burn tick, frames left frozen }
    this.freezeImmunity = 0; // frames left after a thaw when it cannot be frozen again
  }

  // Anything that is not an element is ignored. duration stretches how long it lasts.
  apply(element, duration = 1) {
    const effect = STATUS_EFFECTS[element];
    if (!effect) {
      return;
    }
    if (!this.active[element]) {
      // The tick timer is not restarted by a refresh, so rapid hits cannot hold the burn off.
      this.active[element] = { frames: 0, stacks: 0, tickTimer: BURN_INTERVAL, frozen: 0 };
    }
    const status = this.active[element];
    if (status.frozen > 0) {
      return; // already frozen solid: more cold changes nothing
    }
    status.frames = Math.round(effect.frames * duration);
    // Right after a thaw the chill can build up to just short of a freeze.
    const cap = element === "Ice" && this.freezeImmunity > 0 ? effect.maxStacks - 1 : effect.maxStacks;
    status.stacks = Math.min(status.stacks + 1, cap);
    if (element === "Ice" && status.stacks >= effect.maxStacks) {
      status.frozen = Math.round(FREEZE_FRAMES * duration);
      status.frames = Math.max(status.frames, status.frozen);
    }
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
    if (this.freezeImmunity > 0) {
      this.freezeImmunity--;
    }
    for (const element of Object.keys(this.active)) {
      const status = this.active[element];
      status.frames--;
      if (status.frozen > 0 && --status.frozen === 0) {
        delete this.active[element]; // thawed: the chill goes with the ice
        this.freezeImmunity = FREEZE_IMMUNITY;
        continue;
      }
      if (element === "Fire") {
        status.tickTimer--;
        if (status.tickTimer === 0) {
          damage = BURN_DAMAGE * status.stacks;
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
