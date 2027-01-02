// Reusable item definitions. These models contain no rendering or gameplay behavior.

const DEFAULT_MAX_STACK_SIZE = 99;
let nextItemInstanceId = 1;

function itemOptions(idOrOptions, name, value, maxStackSize) {
  if (typeof idOrOptions === "object" && idOrOptions !== null) {
    return { ...idOrOptions };
  }
  return { id: idOrOptions, name, value, maxStackSize };
}

function requireNonEmptyString(value, propertyName) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new TypeError(`${propertyName} must be a non-empty string`);
  }
}

function requireNonNegativeNumber(value, propertyName) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new TypeError(`${propertyName} must be a non-negative number`);
  }
}

class Item {
  constructor(idOrOptions, name, value = 0, maxStackSize = DEFAULT_MAX_STACK_SIZE) {
    const options = itemOptions(idOrOptions, name, value, maxStackSize);
    const resolvedValue = options.value === undefined ? 0 : options.value;
    const resolvedMax = options.maxStackSize === undefined
      ? DEFAULT_MAX_STACK_SIZE
      : options.maxStackSize;

    requireNonEmptyString(options.id, "id");
    requireNonEmptyString(options.name, "name");
    requireNonNegativeNumber(resolvedValue, "value");
    if (resolvedMax !== Infinity
        && (!Number.isInteger(resolvedMax) || resolvedMax < 1)) {
      throw new TypeError("maxStackSize must be a positive integer or Infinity");
    }

    this.id = options.id;
    this.name = options.name;
    this.value = resolvedValue;
    this.maxStackSize = resolvedMax;
    this.description = options.description === undefined ? "" : options.description;
    if (typeof this.description !== "string") {
      throw new TypeError("description must be a string");
    }
    this.instanceId = resolvedMax === 1 ? `item-instance-${nextItemInstanceId++}` : null;
    this.upgrades = []; // ids of the upgrades bought for this item at a weapon and gear station (item-upgrades.js)
  }

  hasUpgrade(upgradeId) {
    return this.upgrades.includes(upgradeId);
  }

  // Adds an upgrade. This does not charge anything: whoever sells it takes the experience first.
  // Returns false (and changes nothing) when the item has it already.
  addUpgrade(upgradeId) {
    if (this.hasUpgrade(upgradeId)) {
      return false;
    }
    this.upgrades.push(upgradeId);
    return true;
  }

  get stackable() {
    return this.maxStackSize > 1;
  }

  get isStackable() {
    return this.stackable;
  }

  isStackCompatible(other) {
    return this.stackable
      && other instanceof Item
      && other.stackable
      && this.constructor === other.constructor
      && this.id === other.id;
  }
}

class Weapon extends Item {
  constructor(options = {}) {
    const resolved = { ...options, maxStackSize: 1 };
    super(resolved);
    const damage = options.damage === undefined ? 0 : options.damage;
    requireNonNegativeNumber(damage, "damage");
    const elementalType = options.elementalType === undefined
      ? options.element
      : options.elementalType;
    if (elementalType !== undefined && elementalType !== null) {
      requireNonEmptyString(elementalType, "elementalType");
    }
    this.damage = damage;
    // How hard its hits shove, as a multiple of a normal shove. Each enemy's knockbackTaken scales it.
    const knockback = options.knockback === undefined ? 1 : options.knockback;
    requireNonNegativeNumber(knockback, "knockback");
    this.knockback = knockback;
    this.interrupts = options.interrupts !== false; // false leaves an enemy's windup or dash alone
    this.elementalType = elementalType === undefined ? null : elementalType;
    this.element = this.elementalType;
    this.attackType = options.attackType === undefined ? "Weapon" : options.attackType;
    requireNonEmptyString(this.attackType, "attackType");
    // Key into WEAPON_ART (view/weapon-art.js) for the icon, the shot or the slash effect.
    this.art = options.art === undefined ? null : options.art;
    if (this.art !== null) {
      requireNonEmptyString(this.art, "art");
    }
  }
}

class MeleeWeapon extends Weapon {
  // swing is { windup, reaches, recover, thickness }, frame counts and pixels. See SWORD_SWING in
  // weapons.js. Left out, the weapon cannot be swung.
  constructor(options = {}) {
    super({ ...options, attackType: options.attackType || "Melee" });
    this.swing = options.swing === undefined ? null : options.swing;
    // The spin attack: hold the attack key after a swing until the charge is full, let go to spin.
    // See SWORD_SPIN in weapons.js. Left out, the weapon cannot spin.
    this.spin = options.spin === undefined ? null : options.spin;
    // Optional special melee move, such as a charged stab or a charge-and-dash.
    this.chargeAttack = options.chargeAttack === undefined ? null : options.chargeAttack;
    this.repeatWhileHeld = options.repeatWhileHeld === true;
    // Walking into an enemy with the sword held out hurts and shoves both. See SWORD_RAM in
    // weapons.js. Left out, the weapon cannot ram.
    this.ram = options.ram === undefined ? null : options.ram;
  }
}

class ProjectileWeapon extends Weapon {
  constructor(options = {}) {
    super({ ...options, attackType: options.attackType || "Projectile" });
    const speed = options.projectileSpeed === undefined ? 5 : options.projectileSpeed;
    const cooldown = options.cooldown === undefined ? 15 : options.cooldown;
    requireNonNegativeNumber(speed, "projectileSpeed");
    requireNonNegativeNumber(cooldown, "cooldown");
    this.shotType = options.shotType || null; // "drop" for a bouncing shot
    this.fireSound = options.fireSound || null; // null plays the usual shot sound
    this.scatter = options.scatter || 0; // radians: each shot strays at random inside a cone this wide
    this.projectileSpeed = speed; // pixels per frame
    this.cooldown = cooldown; // frames after a shot before the next one can be charged
    const { range = 0, count = 1, spread = 0, pierce = 0 } = options;
    // range is in pixels (0 means no limit), count is shots per press, spread is the whole fan in
    // radians and pierce is how many enemies a shot passes through.
    Object.assign(this, { range, count, spread, pierce });
    requireNonNegativeNumber(range, "range");
    requireNonNegativeNumber(count, "count");
    requireNonNegativeNumber(spread, "spread");
    requireNonNegativeNumber(pierce, "pierce");
    // { frames, delay, effect }: a press shoots a normal shot at once. Holding the key on for more
    // than `delay` frames charges for up to `frames`, and letting go at a full charge shoots a
    // second shot with the `effect` (see CHARGE_EFFECTS in weapons.js). Null means no charging.
    this.charge = options.charge === undefined ? null : options.charge;
    if (this.charge !== null) {
      requireNonNegativeNumber(this.charge.frames, "charge.frames");
      this.charge = { delay: 0, ...this.charge };
      requireNonNegativeNumber(this.charge.delay, "charge.delay");
      requireNonEmptyString(this.charge.effect, "charge.effect");
    }
  }
}

class Armor extends Item {
  constructor(options = {}) {
    super({ ...options, maxStackSize: 1 });
  }
}

class Helmet extends Armor {}

class ChestArmor extends Armor {}

class LegArmor extends Armor {}

class Consumable extends Item {
  constructor(options = {}) {
    super(options);
    const healthRestore = options.healthRestore === undefined ? 0 : options.healthRestore;
    requireNonNegativeNumber(healthRestore, "healthRestore");
    this.healthRestore = healthRestore;
  }

  canUse(target) {
    return this.healthRestore > 0
      && target !== null
      && typeof target === "object"
      && typeof target.health === "number"
      && typeof target.maxHealth === "number"
      && target.health < target.maxHealth;
  }

  applyTo(target) {
    if (!this.canUse(target)) {
      return false;
    }
    target.health = Math.min(target.maxHealth, target.health + this.healthRestore);
    return true;
  }
}

// A heart berry makes max health bigger for good. It never goes in the bag: picking one up gives it to
// the player's profile at once (see pickupItemDrops), so a death before a checkpoint cannot take it. A
// regular berry is one new heart, and BERRIES_PER_HEART small ones make one (see Profile).
class HeartBerry extends Item {
  // options.small is true for a small berry. options.sourceKey names a fixed source, like "boss:MossWyrm";
  // the profile remembers it, so that source gives its berry only once.
  constructor(options = {}) {
    const small = options.small === true;
    super({
      id: small ? "small-heart-berry" : "heart-berry",
      name: small ? "Small Heart Berry" : "Heart Berry",
      maxStackSize: 1,
      description: small ? "Four of these make a new heart." : "Makes a new heart."
    });
    this.small = small;
    this.sourceKey = typeof options.sourceKey === "string" && options.sourceKey !== "" ? options.sourceKey : null;
  }

  // Gives the berry to a profile. Returns true when it counted, false when its source was found before.
  giveTo(profile) {
    if (this.sourceKey !== null && !profile.claimBerry(this.sourceKey)) {
      return false;
    }
    if (this.small) {
      profile.addSmallBerry();
    } else {
      profile.addHeartBerry();
    }
    return true;
  }
}

class Gold extends Item {
  constructor(options = {}) {
    super({
      name: "Gold",
      value: 1,
      ...options,
      id: "gold",
      maxStackSize: Infinity
    });
  }
}

// The colors a lock (and so a key) comes in. A locked chest (chest.js) opens only for a Key of its color.
const LOCK_COLORS = Object.freeze(["red", "blue", "green"]);

// A key held in the bag. It does nothing there until the player stands at a locked chest of its
// color, which uses it up (see locks.js). Keys of one color stack.
class Key extends Item {
  constructor(options = {}) {
    if (!LOCK_COLORS.includes(options.color)) {
      throw new TypeError("color must be one of " + LOCK_COLORS.join(", "));
    }
    super({ maxStackSize: 9, ...options });
    this.color = options.color;
  }
}
