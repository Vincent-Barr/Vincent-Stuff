// Checks that a table of enemy types is well formed: validateEnemyTypes() returns a list of problems (empty when
// the table is good). Spec/enemy-contract.spec.js runs it on every type, so a new row needs no new spec.
// The rows it checks are in enemy-types.js and its parts; what each field means is listed there.

function isNumberAtLeast(value, min) {
  return typeof value === "number" && value >= min;
}

function isColor(value) {
  return Array.isArray(value) && value.length === 3 && value.every((c) => isNumberAtLeast(c, 0));
}

// The numbers each kind of attack must have, all above 0.
const ENEMY_ATTACK_KEYS = Object.freeze({
  shoot: ["cooldown", "damage", "speed"],
  breath: ["cooldown", "damage", "speed", "windup", "volleys", "interval", "count", "spread", "recover"],
  melee: ["cooldown", "damage", "reach", "windup", "recover"],
  zap: ["cooldown", "damage", "reach", "windup", "recover"],
  strike: ["cooldown", "damage", "windup", "delay", "active"],
  guardenerSlam: ["cooldown", "damage", "windup", "recover"],
  hypnosis: ["cooldown", "speed", "windup", "recover", "range", "reach", "duration", "interval"],
  pound: ["cooldown", "damage", "windup", "air", "lock", "peak", "recover", "range", "size"]
});

// The extra numbers of a zap or a strike.
function checkZapOrStrike(attack, bad) {
  if (attack.kind === "zap" || attack.kind === "strike") {
    for (const key of ["thickness", "active", "size"]) {
      if (attack[key] !== undefined && !isNumberAtLeast(attack[key], 1)) {
        bad("attack." + key + " must be a number of at least 1");
      }
    }
    if (attack.recover !== undefined && !isNumberAtLeast(attack.recover, 0)) {
      bad("attack.recover must be at least 0");
    }
  }
}

// A shot the player can knock back.
function checkReflect(attack, bad) {
  if (attack.reflect !== undefined) {
    const reflect = attack.reflect;
    if (attack.kind !== "shoot" || !reflect || !isNumberAtLeast(reflect.damage, 0.01)
        || !isNumberAtLeast(reflect.speed, 0.01) || !isNumberAtLeast(reflect.heal, 0.01)) {
      bad("attack.reflect must be { damage, speed, heal } above 0, and only a shoot has one");
    }
    for (const volley of attack.volleys || []) {
      const kinds = volley.kinds || [];
      const speeds = volley.speeds || [];
      if (!kinds.every((k) => MIRROR_ORB_KINDS.includes(k)) || !speeds.every((v) => v > 0)) {
        bad("a volley's kinds must be blue or cursed, and its speeds above 0");
      }
    }
  }
}

// What a shot (or the Guardener's slam) can also have.
function checkShot(attack, bad) {
  if (attack.kind === "shoot" || attack.kind === "guardenerSlam") {
    if (attack.shotHeight !== undefined && !isNumberAtLeast(attack.shotHeight, 0)) {
      bad("attack.shotHeight must be at least 0 or left out");
    }
    if (attack.windup !== undefined && !isNumberAtLeast(attack.windup, 0)) {
      bad("attack.windup must be at least 0");
    }
    if (attack.recover !== undefined && !isNumberAtLeast(attack.recover, 0)) {
      bad("attack.recover must be at least 0");
    }
    if (attack.volleys !== undefined) {
      const good =
        Array.isArray(attack.volleys) &&
        attack.volleys.length > 0 &&
        attack.volleys.every((v) => v && isNumberAtLeast(v.count, 1) && isNumberAtLeast(v.spread, 0));
      if (!good) {
        bad("attack.volleys must be a non-empty list of { count, spread }");
      }
      const badGap = (attack.volleys || []).some((v) => v.gap !== undefined
        && !(Number.isInteger(v.gap) && v.gap >= 0 && v.gap < v.count));
      if (badGap) {
        bad("a volley gap must be a whole number from 0 up to below its count");
      }
    }
    if (attack.lead !== undefined && !(isNumberAtLeast(attack.lead, 0) && attack.lead <= 1)) {
      bad("attack.lead must be between 0 and 1");
    }
    if (attack.aimSteps !== undefined && !(Number.isInteger(attack.aimSteps) && attack.aimSteps >= 2)) {
      bad("attack.aimSteps must be a whole number of at least 2");
    }
    if (attack.inLine !== undefined && (typeof attack.inLine !== "boolean" || attack.aimSteps === undefined)) {
      bad("attack.inLine must be true or false, and needs aimSteps");
    }
    const strikes = attack.strikes;
    if (strikes !== undefined) {
      const good = strikes && isNumberAtLeast(strikes.count, 1) && isNumberAtLeast(strikes.delay, 1)
        && isNumberAtLeast(strikes.active, 1) && isNumberAtLeast(strikes.size, 1);
      if (!good) {
        bad("attack.strikes must be { count, delay, active, size }");
      }
    }
    const summon = attack.summon;
    if (summon !== undefined) {
      const good = summon && naturalEnemyTypeNames().includes(summon.minion)
        && isNumberAtLeast(summon.count, 1) && isNumberAtLeast(summon.max, 1)
        && isNumberAtLeast(summon.every, 1);
      if (!good) {
        bad("attack.summon must be { minion (an enemy type), count, max, every }");
      }
    }
    if (attack.symbols !== undefined
        && !(Array.isArray(attack.symbols) && attack.symbols.length > 0
          && attack.symbols.every((s) => typeof s === "string" && s !== ""))) {
      bad("attack.symbols must be a list of names, at least one");
    }
    if (attack.stare !== undefined && !isNumberAtLeast(attack.stare, 1)) {
      bad("attack.stare must be a number of at least 1");
    }
    if (!isColor(attack.color)) {
      bad("attack.color must be [r, g, b]");
    }
  }
}

// Checks one attack table, used for the base attack and for each phase attack.
function checkEnemyAttack(attackTable, bad) {
  const attack = attackTable || {};
  if (!Object.keys(ENEMY_ATTACKS).includes(attack.kind)) {
    bad("attack.kind is not in ENEMY_ATTACKS: " + attack.kind);
  }
  const attackKeys = ENEMY_ATTACK_KEYS[attack.kind] || ENEMY_ATTACK_KEYS.shoot;
  for (const key of attackKeys) {
    if (!isNumberAtLeast(attack[key], 0.01)) {
      bad("attack." + key + " must be a number above 0");
    }
  }
  if (attack.every !== undefined && (attack.kind !== "pound" || !isNumberAtLeast(attack.every, 1))) {
    bad("attack.every must be a number from 1, on a pound attack");
  }
  if (attack.count !== undefined && !isNumberAtLeast(attack.count, 1)) {
    bad("attack.count must be at least 1");
  }
  if (attack.spread !== undefined && !isNumberAtLeast(attack.spread, 0)) {
    bad("attack.spread must be at least 0");
  }
  checkZapOrStrike(attack, bad);
  checkReflect(attack, bad);
  if (attack.sideRaise !== undefined && (attack.kind !== "zap" || !isNumberAtLeast(attack.sideRaise, 0))) {
    bad("attack.sideRaise must be a number of at least 0, and only a zap has one");
  }
  if (attack.verticalRaise !== undefined && (attack.kind !== "zap" || !isNumberAtLeast(attack.verticalRaise, 0))) {
    bad("attack.verticalRaise must be a number of at least 0, and only a zap has one");
  }
  if (attack.kind === "zap" && attack.inLine !== undefined && typeof attack.inLine !== "boolean") {
    bad("attack.inLine must be true or false");
  }
  if (attack.inLine !== undefined && attack.kind !== "shoot" && attack.kind !== "zap") {
    bad("attack.inLine is only for a shoot or a zap");
  }
  checkShot(attack, bad);
  if (attack.slam !== undefined) {
    if (attack.kind !== "shoot" || !attack.slam || typeof attack.slam !== "object") {
      bad("attack.slam must be a pound attack attached to a shoot attack");
    } else if (attack.slam.kind !== "pound") {
      bad("attack.slam.kind must be pound");
    } else {
      checkEnemyAttack(attack.slam, (message) => bad("attack.slam " + message));
    }
  }
}

// Checks a phases list: below values between 0 and 1 and falling, plus the optional overrides.
function checkEnemyPhases(phases, bad) {
  if (!Array.isArray(phases) || phases.length === 0) {
    bad("phases must be a non-empty list");
    return;
  }
  const phaseBad = (message) => bad("phase " + message);
  let lastBelow = 1;
  for (const phase of phases) {
    if (typeof phase !== "object" || phase === null) {
      bad("each phase must be an object");
      continue;
    }
    if (!(typeof phase.below === "number" && phase.below > 0 && phase.below < 1)) {
      phaseBad("below must be a number above 0 and below 1");
    } else if (phase.below >= lastBelow) {
      phaseBad("below values must get smaller down the list");
    } else {
      lastBelow = phase.below;
    }
    if (phase.move !== undefined && !Object.keys(ENEMY_MOVES).includes(phase.move)) {
      phaseBad("move is not in ENEMY_MOVES: " + phase.move);
    }
    if (phase.speed !== undefined && !isNumberAtLeast(phase.speed, 0)) {
      phaseBad("speed must be a number of at least 0");
    }
    if (phase.attack !== undefined && phase.attack !== null) {
      checkEnemyAttack(phase.attack, phaseBad);
    }
  }
}

// True for "follow", or for a list of at least one { dx, dy } whole-number tile offset where some
// offset is not 0, 0.
function isPatrolPath(path) {
  return (
    path === "follow" ||
    Array.isArray(path) &&
    path.length > 0 &&
    path.every((p) => p && Number.isInteger(p.dx) && Number.isInteger(p.dy)) &&
    path.some((p) => p.dx !== 0 || p.dy !== 0)
  );
}

// Size, health, speed and how it moves.
function checkEnemyBasics(type, bad) {
  if (!isNumberAtLeast(type.length, 1) || !isNumberAtLeast(type.width, 1)) {
    bad("length and width must be numbers of at least 1");
  }
  if (!isNumberAtLeast(type.maxHealth, 1)) {
    bad("maxHealth must be a number of at least 1");
  }
  for (const key of ["speed", "detectionRange", "contactDamage"]) {
    if (!isNumberAtLeast(type[key], 0)) {
      bad(key + " must be a number of at least 0");
    }
  }
  if (typeof type.boss !== "boolean") {
    bad("boss must be true or false");
  }
  if (!Object.keys(ENEMY_MOVES).includes(type.move)) {
    bad("move is not in ENEMY_MOVES: " + type.move);
  }
  if (type.move === "wanderChase" && !isNumberAtLeast(type.wanderSpeed, 0.01)) {
    bad("wanderChase needs wanderSpeed above 0");
  }
}

// How it sees and faces.
function checkEnemySight(type, bad) {
  if (type.vision !== undefined && type.vision !== "line") {
    bad('vision must be "line" or left out');
  }
  if (type.sightSpeed !== undefined && !isNumberAtLeast(type.sightSpeed, type.speed)) {
    bad("sightSpeed must be at least speed");
  }
  if (type.sightAccel !== undefined && !isNumberAtLeast(type.sightAccel, 0.01)) {
    bad("sightAccel must be above 0");
  }
  if (type.facing !== undefined && type.facing !== "travel") {
    bad('facing must be "travel" or left out');
  }
}

// Weaknesses, shields and what can hurt it.
function checkEnemyDefense(type, bad) {
  if (type.element !== undefined && !ENEMY_ELEMENTS.includes(type.element)) {
    bad("element must be one of " + ENEMY_ELEMENTS.join(", "));
  }
  for (const key of ["weakTo", "resists"]) {
    const list = type[key];
    if (list !== undefined
        && (!Array.isArray(list) || list.some((e) => !ENEMY_ELEMENTS.includes(e)))) {
      bad(key + " must be a list of elements or left out");
    }
  }
  if (Array.isArray(type.weakTo) && Array.isArray(type.resists)
      && type.weakTo.some((e) => type.resists.includes(e))) {
    bad("an element cannot be in both weakTo and resists");
  }
  if (type.blocksFront !== undefined && typeof type.blocksFront !== "boolean") {
    bad("blocksFront must be true or false");
  }
  if (type.blocksFront && type.facing !== "travel") {
    bad('blocksFront needs facing "travel", or the shield would turn to the player');
  }
  if (type.editorOnly !== undefined && typeof type.editorOnly !== "boolean") {
    bad("editorOnly must be true or false");
  }
  if (type.reflectOnly !== undefined
      && (type.reflectOnly !== true || !type.attack || !type.attack.reflect)) {
    bad("reflectOnly must be true, and needs an attack with reflect or nothing could hurt it");
  }
  if (!isNumberAtLeast(type.knockbackTaken, 0)) {
    bad("knockbackTaken must be a number of at least 0");
  }
  if (type.damageResist !== undefined
      && !(typeof type.damageResist === "number" && type.damageResist >= 0 && type.damageResist <= 0.9)) {
    bad("damageResist must be a number from 0 to 0.9");
  }
  if (type.deflects !== undefined && typeof type.deflects !== "boolean") {
    bad("deflects must be true or false");
  }
  if (type.deflects === true && !isNumberAtLeast(type.swingFrames, 1)) {
    bad("deflects needs swingFrames of at least 1");
  } else if (type.swingFrames !== undefined && !isNumberAtLeast(type.swingFrames, 1)) {
    bad("swingFrames must be a number of at least 1 or left out");
  }
  if (type.explodes !== undefined && typeof type.explodes !== "boolean") {
    bad("explodes must be true or false");
  }
  if (type.damageOnlyFrom !== undefined && type.damageOnlyFrom !== "wallSpikes") {
    bad('damageOnlyFrom must be "wallSpikes" or left out');
  }
}

// The numbers its way of moving needs.
function checkEnemyMoveNeeds(type, bad) {
  if (type.move === "patrol" && !isPatrolPath(type.patrol)) {
    bad('patrol needs "follow" or a patrol list of { dx, dy } tile offsets, not all zero');
  }
  if (type.move === "keepDistance" && !isNumberAtLeast(type.keepRange, 1)) {
    bad("keepDistance needs keepRange above 0");
  }
  for (const key of ["height", "hopHeight"]) {
    if (type[key] !== undefined && !isNumberAtLeast(type[key], 0)) {
      bad(key + " must be a number of at least 0 or left out");
    }
  }
}

// Body segments, reviving and bouncing.
function checkEnemyBody(type, bad) {
  if (type.segments !== undefined) {
    const seg = type.segments;
    const good = seg && typeof seg === "object" && Number.isInteger(seg.count) && seg.count >= 1
      && isNumberAtLeast(seg.size, 1) && isNumberAtLeast(seg.tailSize, 1)
      && isNumberAtLeast(seg.spacing, 1) && isNumberAtLeast(seg.health, 0.01)
      && typeof seg.headArmor === "number" && seg.headArmor >= 0 && seg.headArmor <= 1
      && (seg.speedup === undefined || isNumberAtLeast(seg.speedup, 0));
    if (!good) {
      bad("segments must be { count (a whole number), size, tailSize, spacing, health, headArmor (0 to 1), speedup }");
    } else if (!(type.maxHealth > seg.count * seg.health)) {
      bad("maxHealth must be more than segments.count * segments.health, so the head has some");
    }
  }
  if (type.revives !== undefined) {
    const rev = type.revives;
    if (!rev || typeof rev !== "object" || !isNumberAtLeast(rev.frames, 1)
        || typeof rev.health !== "number" || !(rev.health > 0 && rev.health <= 1)) {
      bad("revives must be { frames (at least 1), health (above 0, up to 1) }");
    }
    for (const key of ["segments", "splitOnDeath", "explodes", "freezes"]) {
      if (type[key]) {
        bad("revives cannot go with " + key);
      }
    }
  }
  if (type.bouncePeriod !== undefined && !isNumberAtLeast(type.bouncePeriod, 2)) {
    bad("bouncePeriod must be a number of at least 2 or left out");
  }
  if (typeUsesMove(type, "hop")) {
    for (const key of ["hopRest", "hopFrames", "hopSpeed"]) {
      if (!isNumberAtLeast(type[key], 0.01)) {
        bad(type.move + " needs " + key + " above 0");
      }
    }
  }
  if (typeUsesMove(type, "stomp")) {
    for (const key of ["stompFrames", "stompRest"]) {
      if (!isNumberAtLeast(type[key], 1)) {
        bad(type.move + " needs " + key + " of at least 1");
      }
    }
  }
  if (type.move === "guardener") {
    for (const key of ["guardenerStepFrames", "guardenerRestFrames"]) {
      if (!isNumberAtLeast(type[key], 1)) {
        bad(type.move + " needs " + key + " of at least 1");
      }
    }
  }
  if (type.move === "bounce") {
    if (!(type.attack && type.attack.kind === "melee")) {
      bad("bounce needs a melee attack");
    }
    if (!isNumberAtLeast(type.speed, 0.01)) {
      bad("bounce needs speed above 0");
    }
  }
  if (type.move === "fuse") {
    for (const key of ["chaseFrames", "slowFrames", "stopFrames"]) {
      if (!isNumberAtLeast(type[key], 1)) {
        bad("fuse needs " + key + " of at least 1");
      }
    }
    if (type.explodes !== true) {
      bad("fuse needs explodes true");
    }
  }
}

// Freezing, splitting, phases and loot. types is the table, for the minion it splits into.
function checkEnemyExtras(type, types, bad) {
  if (type.freezes !== undefined && type.freezes !== true) {
    bad("freezes must be true when given");
  }
  if (type.freezes === true) {
    const shatter = type.shatter;
    if (!shatter || typeof shatter.damage !== "number" || shatter.damage < 0
        || typeof shatter.speed !== "number" || shatter.speed <= 0) {
      bad("freezes needs shatter { damage, speed }");
    }
  }
  if (type.splitOnDeath !== undefined) {
    const split = type.splitOnDeath;
    if (!split || typeof split !== "object" || Array.isArray(split)
        || !naturalEnemyTypeNames(types).includes(split.minion)
        || !Number.isInteger(split.count) || split.count < 1) {
      bad("splitOnDeath must be { minion (an enemy type), count }");
    }
  }
  if (type.phases !== undefined) {
    checkEnemyPhases(type.phases, bad);
  }
  if (type.lootTable !== undefined) {
    if (typeof type.lootTable !== "string" || type.lootTable === "") {
      bad("lootTable must be a non-empty string");
    } else if (typeof LOOT_TABLES === "object" && !(type.lootTable in LOOT_TABLES)) {
      bad("lootTable " + type.lootTable + " is not in LOOT_TABLES");
    }
  }
}

function typeUsesMove(type, name) {
  return type.move === name || Array.isArray(type.phases) && type.phases.some((phase) => phase && phase.move === name);
}

// Returns a list of problems with an enemy table. An empty list means it is valid.
function validateEnemyTypes(types = ENEMY_TYPES) {
  const problems = [];
  for (const name of Object.keys(types)) {
    const type = types[name];
    const bad = (message) => problems.push(name + ": " + message);

    checkEnemyBasics(type, bad);
    checkEnemySight(type, bad);
    checkEnemyDefense(type, bad);
    checkEnemyMoveNeeds(type, bad);
    checkEnemyBody(type, bad);
    if (type.attack !== null) {
      checkEnemyAttack(type.attack, bad);
    }
    checkEnemyExtras(type, types, bad);
  }
  return problems;
}
