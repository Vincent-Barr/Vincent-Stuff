// The attack behaviors (ENEMY_ATTACKS) and the helpers they use, looked up by name from enemy-types.js.
// Model code: no p5 drawing calls. The movement behaviors are in enemy-moves.js, which loads first.

const ENEMY_MAX_LEAD_FRAMES = 45; // a shot never leads the player by more than this many frames

// The vector from the enemy to where a shot should go.
function shootAim(enemy, player, attack) {
  const center = enemy.getCenter();
  const point = player.getCenter();
  if (attack.lead && player.vel) {
    const flight = Math.min(point.dist(center) / attack.speed, ENEMY_MAX_LEAD_FRAMES);
    point.add(player.vel.copy().mult(flight * attack.lead));
  }
  const aim = point.sub(center);
  if (attack.aimSteps && aim.magSq() > 0) {
    // Snap to the nearest of aimSteps evenly spaced directions (8 gives the cardinals and diagonals).
    const step = (2 * Math.PI) / attack.aimSteps;
    const angle = Math.round(Math.atan2(aim.y, aim.x) / step) * step;
    return new p5.Vector(Math.cos(angle), Math.sin(angle)).mult(aim.mag());
  }
  return aim;
}

const ENEMY_LINE_MARGIN = 2; // pixels a player must be well inside the shot's path, not just brushing it

// True when a shot flown from the enemy along aim would hit the player: the player's middle is
// within the width of the shot and the player of the line the shot flies along. For attack.inLine.
function playerInShotLine(enemy, player, aim) {
  const toPlayer = player.getCenter().sub(enemy.getCenter());
  const dir = aim.copy().normalize();
  const across = Math.abs(toPlayer.x * dir.y - toPlayer.y * dir.x);
  const lane = (player.getBounds().w + PROJECTILE_WIDTH) / 2 - ENEMY_LINE_MARGIN;
  return across <= lane;
}

// The { count, spread } of the next volley. An attack with attack.volleys goes through the list
// in turn and starts over at the end. Any other attack always fires attack.count and spread.
function nextVolley(enemy, attack) {
  if (!attack.volleys) {
    return { count: attack.count || 1, spread: attack.spread || 0 };
  }
  const turn = enemy.memory.volleyTurn || 0;
  enemy.memory.volleyTurn = turn + 1;
  return attack.volleys[turn % attack.volleys.length];
}

// The i-th entry of a volley's list, going round, or the fallback when it has no list.
function volleyEntry(list, i, fallback) {
  if (!list) {
    return fallback;
  }
  return list[i % list.length];
}

// Builds the projectiles for one volley along aim.
function fireShots(enemy, aim, attack) {
  const center = enemy.getCenter();
  const volley = nextVolley(enemy, attack);
  const count = volley.count;
  const step = (volley.spread * Math.PI) / 180;
  const shots = [];
  let symbol = enemy.lastSymbol;
  // Orbs alternate the two colors, starting on either, so the order gives nothing away.
  const firstKind = attack.reflect && !volley.kinds ? Math.floor(enemy.rng() * 2) : 0;
  // A two-sided enemy always aims one orb straight at the player, not always of the same color.
  const middle = enemy.type.flips ? Math.floor(enemy.rng() * count) : (count - 1) / 2;
  for (let i = 0; i < count; i++) {
    if (volley.gap && Math.abs(i - (count - 1) / 2) < volley.gap / 2) {
      continue; // the opening in a ring, on the line to the player so there is always a way through
    }
    const dir = aim.copy();
    dir.rotate((i - middle) * step);
    let shot = null;
    if (attack.reflect) {
      // a volley can give each orb its own speed and kind, so they arrive apart and look apart
      const speed = volleyEntry(volley.speeds, i, attack.speed);
      const kind = volleyEntry(volley.kinds, i, MIRROR_ORB_KINDS[(firstKind + i) % 2]);
      shot = new MirrorOrb(center.x, center.y, dir, attack.damage, speed, enemy, attack.reflect,
        kind);
    } else if (attack.projectile === "boulder") {
      shot = new BoulderProjectile(center.x, center.y, dir, attack.damage, attack.speed);
    } else {
      shot = new Projectile(center.x, center.y, dir, attack.damage, attack.speed);
    }
    shot.attackElement = attack.element;
    shot.color = attack.color.slice(); // a copy, so the table is never shared
    shot.shooter = enemy.typeName; // the view looks up this type's shot art, and animates it from shot.age
    if (attack.shotHeight !== undefined) {
      shot.height = attack.shotHeight; // taller than the player can jump, or lower
    }
    if (attack.symbols) {
      // never the one before, so a volley and the next volley are all different
      const n = attack.symbols.length;
      let index = Math.floor(enemy.rng() * n);
      if (n > 1 && attack.symbols[index] === symbol) {
        index = (index + 1) % n;
      }
      symbol = attack.symbols[index];
      shot.symbol = symbol;
    }
    shots.push(shot);
  }
  enemy.lastSymbol = symbol;
  return shots;
}

function randomRoomFloorSpots(room, type) {
  const tileSize = room.tileSize;
  const cols = Math.floor(room.width / tileSize);
  const rows = Math.floor(room.height / tileSize);
  const spots = [];
  for (let row = 1; row < rows - 1; row++) {
    for (let col = 1; col < cols - 1; col++) {
      if (room.getTile(col, row) !== TILE.FLOOR) {
        continue;
      }
      if (room.canStandAt && !room.canStandAt(col, row)) {
        continue;
      }
      spots.push({
        x: room.x + col * tileSize + (tileSize - type.length) / 2,
        y: room.y + row * tileSize + (tileSize - type.width) / 2
      });
    }
  }
  return spots;
}

// Every summon.every-th shot, calls summon.count minions, as long as fewer than summon.max of its
// own are alive. Most fade in around the shooter; special attacks can scatter them across the room.
function summonMinions(enemy, summon, room) {
  if (!room) {
    return;
  }
  enemy.summonTurn = (enemy.summonTurn || 0) + 1;
  if (enemy.summonTurn % summon.every !== 0) {
    return;
  }
  // The cap counts only this kind, so phase 2's bats do not stop phase 3 calling skeletons.
  enemy.minions = (enemy.minions || []).filter((m) => !m.isDead());
  const alive = () => enemy.minions.filter((m) => m.typeName === summon.minion).length;
  const center = enemy.getCenter();
  const type = ENEMY_TYPES[summon.minion];
  const spots = summon.spawnAnywhere ? randomRoomFloorSpots(room, type) : null;
  for (let i = 0; i < summon.count && alive() < summon.max; i++) {
    let x;
    let y;
    if (spots) {
      if (spots.length === 0) {
        break;
      }
      const spot = spots.splice(Math.floor(enemy.rng() * spots.length), 1)[0];
      x = spot.x + type.length / 2;
      y = spot.y + type.width / 2;
    } else {
      const angle = enemy.summonTurn * 1.3 + i * Math.PI; // a different side each time
      x = center.x + Math.cos(angle) * 72;
      y = center.y + Math.sin(angle) * 72;
      const col = Math.floor((x - room.x) / room.tileSize);
      const row = Math.floor((y - room.y) / room.tileSize);
      if (typeof room.getTile === "function" && room.getTile(col, row) !== TILE.FLOOR) {
        continue;
      }
    }
    const minion = createEnemy(
      summon.minion,
      x - type.length / 2,
      y - type.width / 2,
      summon.spawnEffect !== false
    );
    minion.summoned = true;
    if (minion.type.move === "radish") {
      minion.z = summon.dropHeight || 64;
      minion.vz = -1.8;
      minion.radishLanded = false;
    }
    enemy.minions.push(minion);
    room.enemies.push(minion);
  }
}

// Calls strikes.count lightning bolts down with the volley: the first on the spot the player
// stands on, the rest around it. Each only marks its spot for strikes.delay frames.
function callStrikes(enemy, player, strikes, attack) {
  const spot = player.getCenter();
  const bolts = [];
  for (let i = 0; i < strikes.count; i++) {
    const angle = (enemy.summonTurn || 0) * 0.9 + i * 2.1;
    const x = spot.x + (i === 0 ? 0 : Math.cos(angle) * 60);
    const y = spot.y + (i === 0 ? 0 : Math.sin(angle) * 60);
    const bolt = new LightningStrike(x, y, attack.damage, strikes.delay, strikes.active, strikes.size);
    bolt.shooter = enemy.typeName;
    bolt.attackElement = enemy.getAttack().element;
    bolts.push(bolt);
  }
  return bolts;
}

// Ends an attack's windup or aftermath: goes to the "recover" state for attack.recover frames
// (the art shows its follow-through then, and the enemy stays put), or straight to idle.
function finishAttack(enemy, attack) {
  if (attack.recover > 0) {
    enemy.setState("recover", attack.recover);
  } else {
    enemy.setState("idle", 0);
  }
}

// Once the "recover" state has run out, goes back to idle. True while it is still going.
function stillRecovering(enemy) {
  if (enemy.state === "recover" && enemy.stateTimer === 0) {
    enemy.setState("idle", 0);
  }
  return enemy.state === "recover";
}

// Turns an enemy that faces the way it walks (type.facing "travel") toward where it is about to
// attack, the nearest of the four sides. Enemies that always face the player need no help.
function faceAttackDirection(enemy, dx, dy) {
  if (enemy.facesTravel() && (dx !== 0 || dy !== 0)) {
    enemy.faceDirection(dx, dy);
  }
}

// A pound is a jump with three parts. The enemy rises and flies to the spot where the player stood
// when it took off (the first air - lock frames), hangs over that spot for a moment, and then
// drops. It never steers toward the player in the air, so the player can walk out from under it.
const POUND_DROP_FRAMES = 8; // the last frames of the jump are the straight drop

function poundHeight(pound, timer) {
  const travel = Math.max(1, pound.air - pound.lock);
  const elapsed = pound.air - timer;
  if (elapsed <= 0 || timer <= 0) {
    return 0;
  }
  if (elapsed < travel) {
    const t = elapsed / travel;
    return pound.peak * (1 - (1 - t) * (1 - t)); // eases up to the peak
  }
  const drop = Math.min(POUND_DROP_FRAMES, pound.lock);
  if (timer > drop) {
    return pound.peak; // hanging over the spot
  }
  const fall = timer / drop;
  return pound.peak * (1 - (1 - fall) * (1 - fall));
}

// Where a pound may land: the spot where the player stood, unless that is over a pit. A pit
// would swallow the enemy, so then it lands on the nearest ground on the way back to where it
// took off from. The jump itself flies over pits.
function poundLandingSpot(enemy, target, room) {
  if (!room || typeof room.isPitAt !== "function" || !room.isPitAt(target.x, target.y)) {
    return target;
  }
  const start = enemy.getCenter();
  const length = start.dist(target);
  for (let walked = 4; walked < length; walked += 4) {
    const spot = p5.Vector.lerp(target, start, walked / length);
    if (!room.isPitAt(spot.x, spot.y) && !room.isWallAt(spot.x, spot.y)) {
      return spot;
    }
  }
  return start;
}

// An attack is an object:
//   run(enemy, player, room)  runs once per frame and returns an array of new projectiles, often empty
//   interrupt(enemy, attack)  what a hit does to the enemy while it is winding the attack up
const ENEMY_ATTACKS = Object.freeze({
  pound: {
    run: function (enemy, player, room, attackOverride) {
      const attack = attackOverride || enemy.getAttack();
      const memory = enemy.memory;
      if (stillRecovering(enemy)) {
        return [];
      }
      if (enemy.state === "attack") {
        if (enemy.stateTimer > attack.lock) {
          // Flying to the spot picked at takeoff: the target never follows the player.
          const step = memory.poundTarget.copy().sub(enemy.getCenter()).div(enemy.stateTimer - attack.lock);
          if (room) {
            moveWithCollision(enemy, step.x, step.y, room);
          } else {
            enemy.pos.add(step);
          }
          return [];
        }
        if (enemy.stateTimer > 0) {
          return []; // hanging over the spot, then dropping
        }
        const center = enemy.getCenter();
        const zone = new StompZone(center.x, center.y, attack.damage, attack.size);
        zone.shooter = enemy.typeName;
        zone.attackElement = attack.element;
        enemy.setState("recover", attack.recover);
        return [zone];
      }
      if (enemy.state === "windup") {
        if (enemy.stateTimer > 0) {
          return [];
        }
        memory.poundTarget = poundLandingSpot(enemy, player.getCenter(), room);
        enemy.setState("attack", attack.air);
        return [];
      }
      if (enemy.state !== "idle" || enemy.attackTimer > 0 || !enemy.canSee(player, room)) {
        return [];
      }
      if (enemy.getCenter().dist(player.getCenter()) > attack.range) {
        return [];
      }
      enemy.attackTimer = attack.cooldown;
      enemy.setState("windup", attack.windup);
      return [];
    },

    interrupt: function () {}
  },

  hypnosis: {
    run: function (enemy, player, room) {
      const attack = enemy.getAttack();
      const memory = enemy.memory;
      const sendRing = () => {
        const toPlayer = player.getCenter().x - enemy.getCenter().x;
        memory.hypnoSide = Math.abs(toPlayer) >= 1 ? Math.sign(toPlayer) : (memory.hypnoSide || 1);
        const center = enemy.getCenter();
        const ring = new HypnoRingProjectile(center.x + memory.hypnoSide * enemy.length / 2, center.y,
          memory.hypnoSide, attack.speed, attack.duration);
        ring.attackElement = attack.element;
        ring.shooter = enemy.typeName;
        return ring;
      };
      if (stillRecovering(enemy)) {
        const elapsed = attack.recover - enemy.stateTimer;
        if (enemy.stateTimer > HYPNO_REVERSE_FRAMES && elapsed > 0 && elapsed % attack.interval === 0) {
          return [sendRing()];
        }
        return [];
      }
      if (enemy.state === "windup") {
        if (enemy.stateTimer > 0) {
          return [];
        }
        finishAttack(enemy, attack);
        return [sendRing()];
      }
      if (enemy.state !== "idle" || enemy.attackTimer > 0) {
        return [];
      }
      const toPlayer = player.getCenter().sub(enemy.getCenter());
      if (Math.abs(toPlayer.x) < 1 || Math.abs(toPlayer.x) > attack.range
          || Math.abs(toPlayer.y) > attack.reach || !enemy.canSee(player, room)) {
        return [];
      }
      enemy.attackTimer = attack.cooldown;
      memory.hypnoSide = Math.sign(toPlayer.x);
      enemy.setState("windup", attack.windup);
      return [];
    },

    interrupt: function (enemy, attack) {
      enemy.setState("idle", 0);
      enemy.memory.hypnoSide = 0;
      enemy.attackTimer = Math.max(enemy.attackTimer, Math.ceil(attack.cooldown / 2));
    }
  },

  // Guardener: telegraphs a ground slam, then sends out one expanding ground ring and summons radishes.
  guardenerSlam: {
    run: function (enemy, player, room) {
      const attack = enemy.getAttack();
      if (enemy.state === "recover") {
        const waves = enemy.memory.guardenerWaves || [];
        const minions = enemy.memory.guardenerRadishes || [];
        const wavesGone = waves.every((wave) => !wave.alive);
        const radishesLanded = minions.every((radish) => radish.isDead() || radish.radishLanded);
        if (wavesGone && radishesLanded) {
          enemy.setState("idle", 0);
          enemy.memory.guardenerWaves = [];
          enemy.memory.guardenerRadishes = [];
        }
        return [];
      }
      if (enemy.state === "windup") {
        if (enemy.stateTimer > 0) {
          return [];
        }
        finishAttack(enemy, attack);
        const center = enemy.getCenter();
        const wave = new GuardenerShockwave(
          center.x,
          center.y + enemy.width / 2,
          attack.damage,
          2.5
        );
        const waves = [wave];
        waves.forEach((wave) => wave.shooter = enemy.typeName);
        enemy.memory.guardenerWaves = waves;
        if (attack.summon) {
          summonMinions(enemy, attack.summon, room);
        }
        enemy.memory.guardenerRadishes = enemy.minions ? enemy.minions.filter((radish) =>
          radish.typeName === "Radish" && !radish.isDead()
        ) : [];
        return waves;
      }
      if (enemy.attackTimer > 0 || (room && enemy.canSee && !enemy.canSee(player, room))) {
        return [];
      }
      enemy.attackTimer = attack.cooldown;
      enemy.setState("windup", attack.windup);
      return [];
    },
    interrupt: function (enemy, attack) {
      enemy.setState("idle", 0);
      enemy.attackTimer = Math.max(enemy.attackTimer, Math.ceil(attack.cooldown / 2));
    }
  },

  // A ring of shots each time Ballrog's charge hits a wall.
  ballrogBurst: {
    run: function (enemy, player, room) {
      if (!enemy.memory.burst) {
        return [];
      }
      enemy.memory.burst = false;
      const aim = player.getCenter().sub(enemy.getCenter());
      return fireShots(enemy, aim, enemy.getAttack());
    },
    interrupt: function () {} // hits do not stop it
  },

  // Fires count projectiles at the player, spread degrees apart, once the cooldown is over.
  // Needs a clear line of sight. Optional attack.windup frames telegraph the shot (the enemy
  // shakes and the aim is locked when the windup starts), attack.lead from 0 to 1 aims ahead of
  // a walking player, attack.aimSteps snaps the aim to that many directions, and attack.stare
  // makes it wait until the player has stayed in sight that long.
  // Stop, open wide, then several fans of fireballs, each aimed afresh. Fans alternate between
  // count and count - 1 shots, so the gaps move and no one spot stays safe.
  breath: {
    run: function (enemy, player, room) {
      const attack = enemy.getAttack();
      const memory = enemy.memory;
      if (enemy.state === "windup") {
        if (enemy.stateTimer === 0) {
          memory.breathsLeft = attack.volleys;
          enemy.setState("attack", 0);
        }
        return [];
      }
      if (enemy.state === "attack") {
        if (enemy.stateTimer > 0) {
          return [];
        }
        const count = attack.count - ((attack.volleys - memory.breathsLeft) % 2);
        const aim = shootAim(enemy, player, attack);
        const shots = aim.magSq() === 0 ? [] : fireShots(enemy, aim, { ...attack, volleys: undefined, count });
        memory.breathsLeft--;
        if (memory.breathsLeft > 0) {
          enemy.setState("attack", attack.interval);
        } else {
          enemy.setState("recover", attack.recover);
        }
        return shots;
      }
      if (stillRecovering(enemy)) {
        return [];
      }
      // Only from well inside the room, so the fire never comes from off the screen.
      const c = enemy.getCenter();
      const inside = !room || (c.x > room.x + 32 && c.x < room.x + room.width - 32
        && c.y > room.y + 32 && c.y < room.y + room.height - 32);
      if (enemy.attackTimer > 0 || !inside || enemy.memory.serpent?.lane || !enemy.canSee(player, room)) {
        return [];
      }
      enemy.attackTimer = attack.cooldown;
      enemy.facingAngle = Math.atan2(player.getCenter().y - c.y, player.getCenter().x - c.x);
      enemy.setState("windup", attack.windup);
      return [];
    },
    interrupt: function () {}
  },

  shoot: {
    run: function (enemy, player, room) {
      const attack = enemy.getAttack();
      const memory = enemy.memory;
      if (attack.slam && memory.activeAttack === "slam") {
        if (stillRecovering(enemy)) {
          return []; // landed, and getting up
        }
        if (enemy.state === "idle") {
          // The pound is over (it started on an earlier frame, so idle means it finished). It must
          // end here whatever attackTimer says: a pound can outlast its own cooldown, and a ready
          // timer would start another pound, and another, without ever shooting again. Letting
          // pound.run see the end of the recovery itself would start the next pound at once.
          memory.activeAttack = null;
          enemy.attackTimer = Math.max(enemy.attackTimer, Math.ceil(attack.slam.cooldown / 2));
        } else {
          return ENEMY_ATTACKS.pound.run(enemy, player, room, attack.slam);
        }
      }
      if (attack.slam && enemy.state === "idle" && enemy.attackTimer === 0
          && memory.nextAttack === "slam" && enemy.canSee(player, room)
          && enemy.getCenter().dist(player.getCenter()) <= attack.slam.range) {
        memory.activeAttack = "slam";
        memory.nextAttack = "shoot";
        memory.shotsSinceSlam = 0;
        return ENEMY_ATTACKS.pound.run(enemy, player, room, attack.slam);
      }
      if (enemy.state === "windup" && !(attack.windup > 0)) {
        enemy.setState("idle", 0); // a phase swapped to an attack with no windup
      }
      if (stillRecovering(enemy)) {
        return []; // the follow-through after a shot
      }
      if (enemy.state === "windup") {
        if (enemy.stateTimer > 0) {
          return [];
        }
        const locked = memory.aimDir;
        memory.aimDir = null;
        finishAttack(enemy, attack);
        if (attack.summon) {
          summonMinions(enemy, attack.summon, room);
        }
        if (!(locked && locked.magSq() > 0)) {
          return [];
        }
        const volley = fireShots(enemy, locked, attack);
        if (attack.strikes) {
          volley.push(...callStrikes(enemy, player, attack.strikes, attack));
        }
        return volley;
      }
      // A dash mover that also shoots never starts a shot in the middle of a dash.
      const dash = ENEMY_MOVES[enemy.getMoveName()].dashState;
      if (dash && enemy.state === dash) {
        return [];
      }
      const sees = enemy.canSee(player, room);
      if (attack.stare) {
        memory.stareFrames = sees ? (memory.stareFrames || 0) + 1 : 0; // starts over when sight is lost
      }
      if (enemy.attackTimer > 0 || !sees) {
        return [];
      }
      if (attack.stare && (memory.stareFrames || 0) < attack.stare) {
        return [];
      }
      const aim = shootAim(enemy, player, attack);
      if (aim.magSq() === 0) {
        return []; // no direction to aim, and a zero vector would give NaN
      }
      if (attack.inLine && !playerInShotLine(enemy, player, aim)) {
        return []; // not lined up yet: wait, and shoot the moment the player steps into the line
      }
      enemy.attackTimer = attack.cooldown;
      if (attack.slam) {
        // The pound comes up only after slam.every shots (default 1: after every shot), so it is
        // rarer than the shooting. If the player is out of range when it is due, it stays due.
        memory.shotsSinceSlam = (memory.shotsSinceSlam || 0) + 1;
        if (memory.shotsSinceSlam >= (attack.slam.every || 1)) {
          memory.nextAttack = "slam";
        }
      }
      memory.stareFrames = 0;
      faceAttackDirection(enemy, aim.x, aim.y);
      if (attack.windup > 0) {
        memory.aimDir = aim;
        enemy.countdownToFlip();
        enemy.setState("windup", attack.windup);
        return [];
      }
      const shots = fireShots(enemy, aim, attack);
      finishAttack(enemy, attack);
      if (attack.summon) {
        summonMinions(enemy, attack.summon, room);
      }
      return shots;
    },

    // A hit breaks the telegraphed shot, and the shooter waits a while before the next.
    interrupt: function (enemy, attack) {
      if (enemy.memory.activeAttack === "slam" && attack.slam) {
        ENEMY_ATTACKS.pound.interrupt(enemy, attack.slam);
        return;
      }
      enemy.setState("idle", 0);
      enemy.memory.aimDir = null;
      enemy.attackTimer = Math.max(enemy.attackTimer, Math.ceil(attack.cooldown / 2));
    }
  },

  // Melee does not fire anything. Enemy.meleeHit hurts the player during the attack state.
  melee: {
    run: function (enemy, player) {
      return [];
    },

    // A broken swing leaves the enemy open.
    interrupt: function (enemy, attack) {
      enemy.setState("recover", attack.recover);
    }
  },

  // Short range lightning. Once the player is in sight (and close, which the type's
  // detectionRange decides) it turns to the nearest of the four sides toward them, winds up, then
  // for attack.active frames (default ENEMY_SWING_FRAMES) there is a bolt attack.reach long in
  // front of it that hurts a player standing in it (Enemy.meleeHit does that part). It fires
  // nothing, like melee. The state goes windup, attack, recover, idle. With attack.inLine it only
  // starts when the player is already inside the bolt box on the side it would turn to, so it never
  // zaps at nothing.
  zap: {
    run: function (enemy, player, room) {
      const attack = enemy.getAttack();
      if (enemy.state === "windup" && enemy.stateTimer === 0) {
        enemy.setState("attack", attack.active || ENEMY_SWING_FRAMES);
        enemy.swingHit = false;
      } else if (enemy.state === "attack" && enemy.stateTimer === 0) {
        enemy.setState("recover", attack.recover);
      }
      if (stillRecovering(enemy) || enemy.state === "windup" || enemy.state === "attack") {
        return [];
      }
      if (enemy.attackTimer > 0 || !enemy.canSee(player, room)) {
        return [];
      }
      if (attack.inLine && !enemy.playerInZapLine(player, attack)) {
        return []; // not in any of the four bolts yet: wait, and zap the moment the player steps in
      }
      const toPlayer = enemy.directionTo(player);
      enemy.faceDirection(toPlayer.x, toPlayer.y); // the nearest of the four sides
      enemy.attackTimer = attack.cooldown;
      enemy.setState("windup", attack.windup);
      return [];
    },

    // A hit while it is winding up breaks the bolt.
    interrupt: function (enemy, attack) {
      enemy.setState("idle", 0);
      enemy.attackTimer = Math.max(enemy.attackTimer, Math.ceil(attack.cooldown / 2));
    }
  },

  // Calls lightning down from the sky. When the windup is over, a LightningStrike appears on the
  // spot where the player is standing. It only marks the spot for attack.delay frames, then
  // hurts whoever is there for attack.active frames. It is a projectile, so the run keeps it in
  // enemyProjectiles with the shots.
  strike: {
    run: function (enemy, player, room) {
      const attack = enemy.getAttack();
      if (stillRecovering(enemy)) {
        return [];
      }
      if (enemy.state === "windup") {
        if (enemy.stateTimer > 0) {
          return [];
        }
        finishAttack(enemy, attack);
        const spot = player.getCenter();
        const bolt = new LightningStrike(spot.x, spot.y, attack.damage, attack.delay, attack.active, attack.size);
        bolt.shooter = enemy.typeName; // the view looks up this type's lightning art
        bolt.attackElement = attack.element;
        return [bolt];
      }
      if (enemy.attackTimer > 0 || !enemy.canSee(player, room)) {
        return [];
      }
      const toPlayer = enemy.directionTo(player);
      enemy.faceDirection(toPlayer.x, toPlayer.y); // the calling pose faces the player
      enemy.attackTimer = attack.cooldown;
      enemy.setState("windup", attack.windup);
      return [];
    },

    // A hit while it is calling the lightning breaks the spell.
    interrupt: function (enemy, attack) {
      enemy.setState("idle", 0);
      enemy.attackTimer = Math.max(enemy.attackTimer, Math.ceil(attack.cooldown / 2));
    }
  }
});
