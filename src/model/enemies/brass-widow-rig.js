// V10 procedural animation and state machine. All geometry is room-local.
// No rendering, input or DOM dependencies; each instance owns its own simulation.
const BRASS_WIDOW_META = Object.freeze({
  image: "brass_widow_rotating_rig_sheet.png",
  width: 96,
  height: 48,
  frames: {
    body: { x: 0, y: 0, w: 48, h: 48, contentBounds: [7, 3, 40, 35], sourceOrigin: [5, 0] },
    head: { x: 48, y: 0, w: 15, h: 15, cell: { x: 48, y: 0, w: 16, h: 16 }, restOffsetOnBody: [16, 26] },
    chimney: { x: 68, y: 2, w: 8, h: 11, cell: { x: 64, y: 0, w: 16, h: 16 }, restOffsetOnBody: [13, 0] },
    upperLeg: { x: 53, y: 18, w: 5, h: 12, cell: { x: 48, y: 16, w: 16, h: 16 } },
    lowerLegGrapple: { x: 70, y: 20, w: 4, h: 8, cell: { x: 64, y: 16, w: 16, h: 16 } },
    claw: { x: 52, y: 36, w: 8, h: 8, cell: { x: 48, y: 32, w: 16, h: 16 } },
    kneeJoint: { x: 70, y: 38, w: 4, h: 4, cell: { x: 64, y: 32, w: 16, h: 16 } },
    hipRear: { x: 82, y: 2, w: 5, h: 5 },
    hipMiddle: { x: 82, y: 16, w: 6, h: 6 },
    hipFront: { x: 82, y: 30, w: 7, h: 7 }
  },
  hipCentersOnBody: {
    leftRear: [9.5, 10.5],
    rightRear: [37.5, 10.5],
    leftMiddle: [7.0, 18.0],
    rightMiddle: [40.0, 18.0],
    leftFront: [7.5, 26.5],
    rightFront: [39.5, 26.5]
  },
  notes:
    "Original body without baked hip joints. Separate rear, middle and front hip sprites. Original orientation and pixel art preserved."
});
// Everything you might tune about the fight. Times are in seconds, distances in game pixels.
const BRASS_WIDOW_TUNING = Object.freeze({
  // Health of each front claw and of the core, before room scaling
  legHealth: 16,
  coreHealth: 32,
  damage: Object.freeze({
    grapple: 4,
    grappleImpact: 1,
    sweep: 2,
    charge: 2,
    fire: 2,
    meltdownFire: 3,
    trail: 1
  }),

  // Walking. "Meltdown" is the last phase, after both claws break.
  meltdownWalkBoost: 1.48,
  turnSpeed: 4.7,

  // Picking an attack
  approachTime: 0.7,
  meltdownApproachTime: 0.32,
  fireStartRange: 66,
  grappleMinRange: 40,
  grappleRange: 86,
  chargeMinRange: 84,
  chargeRange: 124,
  meltdownFireRange: 64,
  meltdownChargeRange: 165,

  // Grapple: aim, launch a claw, then swing from the wall or hold the player
  aimTime: 0.38,
  oneLegAimTime: 0.3,
  clawSpeed: 500,
  swingWarningTime: 0.38,
  swingSpeed: 270,
  oneLegSwingSpeed: 320,
  stuckTime: 1.5,
  retractTime: 0.23,
  grabHoldTime: 0.95,
  grabDamageTimes: Object.freeze([0.3, 0.6]),

  // Charge
  chargeWindupTime: 0.72,
  chargeTime: 0.42,
  meltdownChargeTime: 0.34,

  // Fire burst
  fireWindupTime: 0.76,
  meltdownFireWindupTime: 0.62,
  fireRepeatGap: 0.82,
  fireSpeed: 210,
  meltdownFireSpeed: 244,
  fireTrailLife: 8,
  fireTrailRadius: 10,

  // How long it stands open after each attack
  openAfterGrapple: 0.24,
  openAfterFire: 0.35,
  openAfterMeltdownFire: 0.4,
  openAfterCharge: 0.32,
  openAfterMeltdownCharge: 0.4,
  openAfterClawBreaks: 0.4,
  openAfterSecondClawBreaks: 0.85,

  startupTime: 2.8
});

function createBrassWidowRig(enemy) {
  const TUNING = BRASS_WIDOW_TUNING;
  const META = BRASS_WIDOW_META;
  const TAU = Math.PI * 2,
    clamp = (n, a, b) => Math.min(b, Math.max(a, n)),
    mix = (a, b, t) => a + (b - a) * t,
    angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)),
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const HEAD_LIMIT =
    Math.min(
      Math.abs(
        Math.atan2(-(META.hipCentersOnBody.leftFront[0] - 23.5), META.hipCentersOnBody.leftFront[1] - 19.5)
      ),
      Math.abs(
        Math.atan2(-(META.hipCentersOnBody.rightFront[0] - 23.5), META.hipCentersOnBody.rightFront[1] - 19.5)
      )
    ) -
    Math.PI / 6;
  const ORIGIN = { x: 23.5, y: 19.5 },
    UPPER_LEG = 12,
    LOWER_LEG = 15,
    STEP_TIME = 0.115,
    STRIDE = 4.4,
    WALL_MARGIN = 48;
  let roomWidth = 384,
    roomHeight = 240,
    room = null,
    roomX = 0,
    roomY = 0,
    nativePlayer = null;
  let body,
    legs,
    target,
    group = 0,
    step = null,
    simClock = 0,
    metrics,
    player,
    ai;
  let walkAxis = null,
    frameAxis = null;
  const soundEvents = [],
    lastSoundAt = new Map();
  // Emit from simulation transitions, never from rendering or every animation frame.
  function emitSound(name, cooldown = 0) {
    if (simClock - (lastSoundAt.get(name) ?? -Infinity) < cooldown) return;
    lastSoundAt.set(name, simClock);
    soundEvents.push("widow_" + name);
  }
  function drainSounds() {
    return soundEvents.splice(0, soundEvents.length);
  }
  const stateSounds = {
    launch: "grapple_launch",
    warning: "wall_impact",
    sweep: "swing",
    grabbed: "grab",
    retract: "retract",
    chargeWindup: "dash_windup",
    charge: "dash",
    fireWindup: "fire_windup",
    fireRepeat: "fire_windup",
    fireBurst: "furnace_explosion",
    dead: "death"
  };
  const LEG_HP = TUNING.legHealth,
    CORE_HP = TUNING.coreHealth;
  const ATTACK_DAMAGE = TUNING.damage;
  let particles = [],
    pressureClock = 0,
    steam = [],
    lastVent = -1,
    fireTrail = [];
  const PRESSURE_PERIOD = 1.38,
    PRESSURE_TRAVEL = 0.56,
    PRESSURE_START = 0.12;
  const overheated = () => phase() === 3;
  const walkBoost = () => (overheated() ? TUNING.meltdownWalkBoost : 1);
  let headPhase = 0,
    headSpeed = 0,
    headBob = 0,
    headFrequency = 0.9,
    headTurn = 0;
  function makePoint(x, y) {
    return { x, y };
  }
  function world(v, pose = body) {
    const c = Math.cos(pose.a),
      s = Math.sin(pose.a);
    return makePoint(pose.x + v.x * c - v.y * s, pose.y + v.x * s + v.y * c);
  }
  function restFoot(leg, pose = body) {
    return world(leg.rest, pose);
  }
  function hip(leg) {
    return world(leg.hip);
  }

  // ===== Setup =====
  function initialize(center) {
    body = { x: center.x, y: center.y, a: 0, vx: 0, vy: 0, omega: 0 };
    target = makePoint(body.x, body.y);
    group = 0;
    step = null;
    simClock = 0;
    pressureClock = 0;
    steam = [];
    lastVent = -1;
    headPhase = 0;
    headSpeed = 0;
    headBob = 0;
    headFrequency = 0.85;
    headTurn = 0;
    metrics = { steps: 0, forced: 0, reach: 0 };
    legs = [];
    for (let i = 0; i < 3; i++) {
      for (let side of [-1, 1]) {
        const row = ["Rear", "Middle", "Front"][i],
          key = (side < 0 ? "left" : "right") + row,
          [x, y] = META.hipCentersOnBody[key];
        let leg = {
          name: key,
          side,
          row: i,
          group: (i + (side === 1 ? 1 : 0)) % 2,
          hip: makePoint(x - ORIGIN.x, y - ORIGIN.y),
          rest: makePoint(side * [25, 29, 26][i], [-20, -1, 21][i]),
          lift: 0,
          hp: i === 2 ? LEG_HP : null,
          broken: false
        };
        leg.foot = restFoot(leg);
        legs.push(leg);
      }
    }
    player = { x: center.x, y: center.y + 60, vx: 0, vy: 0 };
    ai = {
      state: "position",
      time: 0,
      elapsed: 0,
      leg: null,
      tip: null,
      anchor: null,
      curve: null,
      side: 0,
      attempts: 0,
      wallGrabs: 0,
      sweeps: 0,
      aimPoint: null,
      sweepHit: false,
      retreat: false,
      core: CORE_HP,
      won: false,
      fireBursts: 0,
      charges: 0,
      nonGrapples: 0,
      lastLeg: null,
      hit: false,
      attacks: 0,
      openFor: 0
    };
    particles = [];
    for (const leg of legs)
      if (leg.row === 2) {
        leg.maxHp = LEG_HP;
      }
    ai.coreMax = CORE_HP;
  }
  initialize(enemy.getCenter());
  function bind(nextRoom) {
    if (room === nextRoom) return;
    room = nextRoom;
    roomWidth = room.width;
    roomHeight = room.height;
    roomX = room.x;
    roomY = room.y;
    const c = enemy.getCenter();
    // Initial binding is before combat; preserve scaled health.
    body.x = c.x - roomX;
    body.y = c.y - roomY;
    target = makePoint(body.x, body.y);
    walkAxis = frameAxis = null;
    for (const leg of legs) leg.foot = restFoot(leg);
  }
  function resizeHealth(scale) {
    for (const leg of legs)
      if (leg.row === 2) {
        leg.maxHp = Math.max(1, Math.round(LEG_HP * scale));
        leg.hp = leg.maxHp;
        leg.broken = false;
      }
    ai.coreMax = Math.max(1, Math.round(CORE_HP * scale));
    ai.core = ai.coreMax;
    enemy.maxHealth = ai.coreMax + legs.filter((leg) => leg.row === 2).reduce((n, leg) => n + leg.maxHp, 0);
    syncHealth();
  }
  function syncHealth() {
    enemy.health = ai.core + legs.filter((leg) => leg.row === 2).reduce((n, leg) => n + leg.hp, 0);
  }
  function canPlace(p) {
    if (!room) return true;
    const b = {
      x: p.x + roomX - enemy.length / 2,
      y: p.y + roomY - enemy.width / 2,
      w: enemy.length,
      h: enemy.width
    };
    // Test all tiles, not only the four corners, to catch an interior pillar.
    for (let y = b.y; y < b.y + b.h; y += 8)
      for (let x = b.x; x < b.x + b.w; x += 8) if (room.isWallAt(x, y)) return false;
    if (room.collidesWithWall(b) || room.overlapsPit(b)) return false;
    return (
      p.x >= Math.min(WALL_MARGIN, body.x) &&
      p.x <= Math.max(roomWidth - WALL_MARGIN, body.x) &&
      p.y >= Math.min(WALL_MARGIN, body.y) &&
      p.y <= Math.max(roomHeight - WALL_MARGIN, body.y)
    );
  }
  function moveBody(p) {
    const start = makePoint(body.x, body.y),
      n = Math.max(1, Math.ceil(dist(start, p) / 2));
    for (let i = 1; i <= n; i++) {
      const q = makePoint(mix(start.x, p.x, i / n), mix(start.y, p.y, i / n));
      if (!canPlace(q)) break;
      body.x = q.x;
      body.y = q.y;
    }
  }
  function syncPlayer(p) {
    nativePlayer = p;
    const c = p.getCenter();
    player = { x: c.x - roomX, y: c.y - roomY, vx: p.vel.x * 60, vy: p.vel.y * 60 };
  }
  function releasePlayer() {
    if (nativePlayer) nativePlayer.clearStun(enemy);
  }
  function cancel() {
    releasePlayer();
    enemy.z = 0;
    if (ai.leg) {
      ai.leg.foot = restFoot(ai.leg);
      ai.leg.lift = 0;
    }
    ai.leg = null;
    ai.tip = null;
    ai.anchor = null;
    ai.curve = null;
    step = null;
    target = makePoint(body.x, body.y);
    body.vx = body.vy = body.omega = 0;
    for (const leg of legs) {
      leg.foot = restFoot(leg);
      leg.lift = 0;
    }
    fireTrail = [];
    if (!ai.won && ai.state !== "startup") setState("position");
  }

  // ===== Head and chimney steam =====
  function updateHead(dt) {
    // Smooth changes in actual walking speed, including the stop/start of the gait.
    const speed = Math.hypot(body.vx, body.vy);
    headSpeed = mix(headSpeed, speed, 1 - Math.exp(-dt * 8));
    const t = clamp(headSpeed / 60, 0, 1);
    headFrequency = (0.85 + 2.65 * t) * (overheated() ? 1.35 : 1);
    headPhase = (headPhase + TAU * headFrequency * dt) % TAU;
    const desired = clamp(
      angleDiff(Math.atan2(-(player.x - body.x), player.y - body.y), body.a),
      -HEAD_LIMIT,
      HEAD_LIMIT
    );
    headTurn = mix(headTurn, desired * startupHeadLift(), 1 - Math.exp(-dt * 13));
    headBob = Math.round(
      Math.sin(headPhase) * (0.65 + 1.55 * t) * (overheated() ? 1.25 : 1) * startupHeadLift()
    );
  }
  const PIPE_PIVOT = makePoint(5, 10.5),
    PIPE_MOUTH = makePoint(3, 0.5);
  function chimneyBase() {
    const f = META.frames.chimney;
    return world(
      makePoint(
        f.restOffsetOnBody[0] - ORIGIN.x + PIPE_PIVOT.x,
        f.restOffsetOnBody[1] - ORIGIN.y + PIPE_PIVOT.y
      ),
      { ...body, x: Math.round(body.x + bodyVisual().x), y: Math.round(body.y + bodyVisual().y), a: body.a }
    );
  }
  function chimneyMouth() {
    const b = chimneyBase();
    return makePoint(b.x + PIPE_MOUTH.x - PIPE_PIVOT.x, b.y + PIPE_MOUTH.y - PIPE_PIVOT.y);
  }
  function updateSteam(dt) {
    if (ai.state === "startup" && startupProgress() < 0.45) return;
    pressureClock += dt * (overheated() ? 2.35 : 1) * (1 + firePressure() * 1.4);

    const cycle = Math.floor(pressureClock / PRESSURE_PERIOD),
      phase = pressureClock - cycle * PRESSURE_PERIOD;
    if (phase >= PRESSURE_START + PRESSURE_TRAVEL && lastVent !== cycle) {
      lastVent = cycle;
      if (ai.state !== "startup") emitSound("steam", 0.55);
      const m = chimneyMouth();
      for (let i = 0; i < (overheated() ? 12 : 7); i++) {
        const hot = overheated();
        steam.push({
          x: m.x + (Math.random() - 0.5) * 2,
          y: m.y - 1,
          vx: (Math.random() - 0.5) * (hot ? 18 : 12) + body.vx * 0.07,
          vy: -(hot ? 15 : 9) - Math.random() * (hot ? 19 : 12),
          age: 0,
          life: 0.65 + Math.random() * 0.7,
          size: 2 + Math.random() * (hot ? 3 : 2),
          seed: Math.random() * 6.28,
          delay: i * (hot ? 0.012 : 0.025)
        });
      }
    }
    for (const p of steam) {
      p.age += dt;
      if (p.age < p.delay) continue;
      p.x += (p.vx + Math.sin(p.age * 5 + p.seed) * 2) * dt;
      p.y += p.vy * dt;
      p.vy += 3 * dt;
    }
    steam = steam.filter((p) => p.age - p.delay < p.life);
  }

  // ===== Legs and walking =====
  function lower(leg) {
    return leg.row === 1 ? 10 : LOWER_LEG;
  }
  function reachLimit(leg) {
    return UPPER_LEG + lower(leg);
  }
  function solve(leg) {
    const lowerLength = lower(leg),
      h = hip(leg),
      dx = leg.foot.x - h.x,
      dy = leg.foot.y - h.y,
      d0 = Math.hypot(dx, dy),
      d = clamp(d0, Math.abs(UPPER_LEG - lowerLength) + 0.001, UPPER_LEG + lowerLength - 0.001),
      ux = d0 > 1e-6 ? dx / d0 : leg.side,
      uy = d0 > 1e-6 ? dy / d0 : 0;
    const along = (UPPER_LEG * UPPER_LEG - lowerLength * lowerLength + d * d) / (2 * d),
      height = Math.sqrt(Math.max(0, UPPER_LEG * UPPER_LEG - along * along)); // mirrored knees bend away from the centerline
    const sign = leg.side * (leg.row === 0 ? 1 : -1);
    return {
      h,
      k: makePoint(h.x + ux * along - uy * height * sign, h.y + uy * along + ux * height * sign),
      f: makePoint(h.x + ux * d, h.y + uy * d),
      raw: d0
    };
  }
  function startStep(g) {
    const predict = {
      x: clamp(body.x + body.vx * 0.12, WALL_MARGIN, roomWidth - WALL_MARGIN),
      y: clamp(body.y + body.vy * 0.12, WALL_MARGIN, roomHeight - WALL_MARGIN),
      a: wrapAngle(body.a + body.omega * 0.1)
    };
    step = {
      g,
      t: 0,
      legs: legs
        .filter((leg) => leg.group === g && !leg.broken && leg !== ai.leg)
        .map((leg) => ({ l: leg, from: makePoint(leg.foot.x, leg.foot.y), to: restFoot(leg, predict) }))
    };
    metrics.steps++;
  }
  // Choose one axis for the entire native frame, including both IK substeps.
  function walkUpdate(dt) {
    let dx = target.x - body.x,
      dy = target.y - body.y,
      d = Math.hypot(dx, dy);
    let desired = facePlayer();
    let turn = clamp(
      angleDiff(desired, body.a),
      -TUNING.turnSpeed * dt * walkBoost(),
      TUNING.turnSpeed * dt * walkBoost()
    );
    let v =
      enemy.getSpeed() *
      60 *
      walkBoost() *
      (1 - 0.45 * Math.min(1, Math.abs(angleDiff(desired, body.a)) / 1.5));
    if (frameAxis === null) {
      const ax = Math.abs(dx),
        ay = Math.abs(dy);
      if (
        !walkAxis ||
        Math.abs(walkAxis === "x" ? dx : dy) < 0.01 ||
        (walkAxis === "x" ? ay > ax + 12 : ax > ay + 12)
      )
        walkAxis = ax >= ay ? "x" : "y";
      const other = walkAxis === "x" ? "y" : "x";
      const probe = (axis) =>
        makePoint(
          body.x + (axis === "x" ? Math.sign(dx) * Math.min(ax, v * dt) : 0),
          body.y + (axis === "y" ? Math.sign(dy) * Math.min(ay, v * dt) : 0)
        );
      if (!canPlace(probe(walkAxis)) && canPlace(probe(other))) walkAxis = other;
      frameAxis = walkAxis;
    }
    let vx = frameAxis === "x" ? Math.sign(dx) * Math.min(Math.abs(dx), v * dt) : 0;
    let vy = frameAxis === "y" ? Math.sign(dy) * Math.min(Math.abs(dy), v * dt) : 0;
    // Constrain body movement while planted feet are at the limit; feet never slide to satisfy IK.
    let factor = 1;
    for (let tries = 0; tries < 10; tries++) {
      let proposed = { x: body.x + vx * factor, y: body.y + vy * factor, a: body.a + turn * factor };
      let okay =
        canPlace(proposed) &&
        legs.every(
          (leg) =>
            leg.broken ||
            leg === ai.leg ||
            step?.g === leg.group ||
            dist(world(leg.hip, proposed), leg.foot) <= reachLimit(leg) - 0.3
        );
      if (okay) break;
      factor *= 0.5;
      if (tries === 9) factor = 0;
    }
    body.x += vx * factor;
    body.y += vy * factor;
    body.a = wrapAngle(body.a + turn * factor);
    body.vx = (vx * factor) / dt;
    body.vy = (vy * factor) / dt;
    body.omega = (turn * factor) / dt;
    if (step) {
      step.t = Math.min(1, step.t + dt / (overheated() ? 0.085 : STEP_TIME));
      let u = step.t * step.t * (3 - 2 * step.t);
      for (const s of step.legs) {
        const predicted = {
          x: clamp(body.x + body.vx * 0.12, WALL_MARGIN, roomWidth - WALL_MARGIN),
          y: clamp(body.y + body.vy * 0.12, WALL_MARGIN, roomHeight - WALL_MARGIN),
          a: wrapAngle(body.a + body.omega * 0.1)
        };
        s.to = restFoot(s.l, predicted);
        let foot = makePoint(mix(s.from.x, s.to.x, u), mix(s.from.y, s.to.y, u));
        let h = hip(s.l),
          r = dist(h, foot),
          max = reachLimit(s.l) - 0.3;
        if (r > max) foot = makePoint(h.x + ((foot.x - h.x) * max) / r, h.y + ((foot.y - h.y) * max) / r);
        s.l.foot = foot;
        s.l.lift = Math.sin(Math.PI * step.t) * 3.2;
      }
      if (step.t >= 1) {
        for (const s of step.legs) s.l.lift = 0;
        if (step.legs.length) emitSound("mechanical_footstep", 0.14);
        group = 1 - step.g;
        step = null;
      }
    }
    if (!step) {
      let drift = [0, 0],
        reach = [-100, -100];
      for (const leg of legs) {
        if (leg.broken || leg === ai.leg) continue;
        drift[leg.group] = Math.max(drift[leg.group], dist(leg.foot, restFoot(leg)));
        reach[leg.group] = Math.max(reach[leg.group], dist(leg.foot, hip(leg)) - reachLimit(leg));
      }
      let moving = d > 0.5 || Math.abs(turn) > 0.002;
      let chosen = group; // prefer alternating groups, unless the other group is near the reach limit
      if (reach[1 - group] > -2.5 && reach[1 - group] > reach[group] + 1) {
        chosen = 1 - group;
        metrics.forced++;
      }
      if (
        (moving && Math.max(...drift) > STRIDE) ||
        (!moving && Math.max(...drift) > 2.2) ||
        Math.max(...reach) > -2.5
      ) {
        if (drift[chosen] < 1.5 && drift[1 - chosen] > 2.2) chosen = 1 - chosen;
        startStep(chosen);
      }
    }
    for (const leg of legs) metrics.reach = Math.max(metrics.reach, dist(leg.foot, hip(leg)));
  }

  const GRAB_HOLD = TUNING.grabHoldTime,
    GRAB_TICKS = TUNING.grabDamageTimes,
    CHARGE_WINDUP = TUNING.chargeWindupTime,
    CHARGE_DURATION = TUNING.chargeTime;
  const STARTUP_DURATION = TUNING.startupTime,
    FIRE_REPEAT_GAP = TUNING.fireRepeatGap,
    TRAIL_LIFE = TUNING.fireTrailLife,
    TRAIL_RADIUS = TUNING.fireTrailRadius;

  // ===== Startup, lights and timing helpers =====
  const startupProgress = () => (ai.state === "startup" ? clamp(ai.time / STARTUP_DURATION, 0, 1) : 1);
  function startStartup() {
    cancel();
    ai.startupVent = false;
    ai.startupIgnited = false;
    ai.startupSound = false;
    headTurn = headBob = headSpeed = 0;
    pressureClock = 0;
    steam = [];
    setState("startup");
  }
  // Wake in distinct readable beats: dormant, ignition, unfolding, head lift, vent.
  const startupIgnition = () => (ai.state === "startup" ? smooth((startupProgress() - 0.19) / 0.53) : 1);
  const startupHeadLift = () => (ai.state === "startup" ? smooth((startupProgress() - 0.48) / 0.25) : 1);
  function updateStartup() {
    if (!ai.startupSound) {
      ai.startupSound = true;
      emitSound("startup");
    }
    if (!ai.startupIgnited && ai.time >= 0.66) {
      ai.startupIgnited = true;
      burst(makePoint(body.x, body.y + 14), "#ff9a40", 14);
    }
    if (!ai.startupVent && ai.time >= 2.02) {
      ai.startupVent = true;
      burst(chimneyMouth(), "#dcdcf0", 28);
      burst(makePoint(body.x, body.y), "#ffb450", 18);
      pressureClock = PRESSURE_START + PRESSURE_TRAVEL - 0.01;
    }
    if (ai.time >= STARTUP_DURATION) {
      setState("position");
      ai.elapsed = 0.18;
    }
  }
  const FIRE_RAYS = 120,
    FIRE_HALF_WIDTH = 6;
  // The darkness mask is larger than the visible orange glow. Match fire to the glow.
  const fireLightReach = () => (overheated() ? 135 : 92);
  const glowRadius = (r) => Math.floor(r * 0.7);
  const fireReach = () => glowRadius(fireLightReach());
  // Keep the initial blast solid; give the last quarter enough screen time to dissipate.
  const FIRE_FADE_START = 0.75,
    FIRE_FADE_SECONDS = 0.32;
  const fireWaveOpacity = () =>
    1 - smooth((ai.fireRadius / Math.max(1, ai.fireMax) - FIRE_FADE_START) / (1 - FIRE_FADE_START));
  function fireWaveSpoke(i) {
    if (ai.state !== "fireBurst" || !ai.fireOrigin) return null;
    const r = Math.max(0, ai.fireRadius - FIRE_HALF_WIDTH),
      a = (i * TAU) / FIRE_RAYS;
    const ux = Math.cos(a),
      uy = Math.sin(a),
      limit = ai.fireLimits[i];
    if (r - FIRE_HALF_WIDTH > limit) return null;
    const rr = Math.min(r, Math.max(0, limit - 3));
    return { x: ai.fireOrigin.x + ux * rr, y: ai.fireOrigin.y + uy * rr, ux, uy, rr };
  }
  // The gold weak-point markers stay readable even at the far end of a cable.
  function weakPointLights() {
    if (enemy.isDead() || vulnerable() !== "leg") return [];
    const { h, k, f } = visualLeg(ai.leg),
      lights = [];
    const pulse = 0.75 + 0.25 * Math.sin(simClock * (ai.state === "stuck" ? 18 : 10));
    for (const [a, b] of [
      [h, k],
      [k, f]
    ]) {
      const count = Math.max(1, Math.ceil(dist(a, b) / 20));
      for (let i = 0; i <= count; i++) {
        if (a === k && i === 0) continue;
        const t = i / count;
        lights.push({
          x: mix(a.x, b.x, t) + roomX,
          y: mix(a.y, b.y, t) + roomY,
          r: 12 + 3 * pulse,
          glowRadius: 9 + 2 * pulse,
          color: [255, 170, 45],
          glowAlpha: 10 + 7 * pulse,
          strength: 0.42
        });
      }
    }
    return lights;
  }
  function hazardLights() {
    if (enemy.isDead()) return [];
    const lights = [],
      boost = overheated() ? 1.15 : 1;
    if (ai.state === "fireBurst" && ai.fireOrigin) {
      const fade = fireWaveOpacity(),
        r = Math.max(0, ai.fireRadius - FIRE_HALF_WIDTH);
      // Adjacent tongues share a small light; space samples by arc length to avoid
      // painting 120 overlapping circles at the centre of a newly emitted wave.
      const count = Math.max(1, Math.min(24, Math.ceil((TAU * r) / 15)));
      for (let j = 0; j < count; j++) {
        const i = Math.floor((j * FIRE_RAYS) / count),
          p = fireWaveSpoke(i);
        if (!p || fade <= 0) continue;
        const flick = 0.88 + 0.12 * Math.sin(simClock * 21 + i * 2.39);
        const reach = (7 + 10 * fade) * boost * flick;
        lights.push({
          x: p.x + roomX,
          y: p.y + roomY,
          r: reach,
          glowRadius: reach * 0.7,
          color: [255, 145, 45],
          glowAlpha: 16 * fade * boost * flick,
          strength: 0.48 * fade
        });
      }
    }
    for (const p of fireTrail) {
      const life = clamp(1 - p.age / TRAIL_LIFE, 0, 1);
      if (life <= 0) continue;
      const flick = 0.9 + 0.1 * Math.sin(simClock * 19 + p.x * 0.73 + p.y * 0.31);
      const reach = (5 + 15 * life) * flick;
      lights.push({
        x: p.x + roomX,
        y: p.y + roomY,
        r: reach,
        glowRadius: reach * 0.7,
        color: [255, 112, 30],
        glowAlpha: 9 * life * flick,
        strength: 0.28 * life
      });
    }
    return lights;
  }
  const fireWindup = () => (overheated() ? TUNING.meltdownFireWindupTime : TUNING.fireWindupTime);
  const firePressure = () =>
    ai.state === "fireWindup"
      ? smooth(ai.time / fireWindup())
      : ai.state === "fireRepeat"
        ? smooth(ai.time / FIRE_REPEAT_GAP)
        : ai.state === "fireBurst"
          ? 1 - smooth(ai.time / 0.18)
          : 0;
  const smooth = (t) => {
    t = clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  };
  function chargeAnticipation() {
    if (ai.state === "chargeWindup") return smooth(ai.time / 0.36);
    if (ai.state === "charge") return 1 - smooth(ai.time / 0.09);
    return 0;
  }
  function chargeDirection() {
    return ai.chargeStart && ai.chargeEnd
      ? unit(ai.chargeStart, ai.chargeEnd)
      : makePoint(-Math.sin(body.a), Math.cos(body.a));
  }

  // ===== Damage, both ways =====
  function facePlayer() {
    if (
      [
        "startup",
        "aim",
        "launch",
        "warning",
        "sweep",
        "stuck",
        "grabbed",
        "retract",
        "chargeWindup",
        "charge",
        "fireWindup",
        "fireRepeat",
        "fireBurst"
      ].includes(ai.state)
    )
      return ai.lockedAngle ?? body.a;
    const dx = player.x - body.x,
      dy = player.y - body.y;
    return Math.atan2(-dx, dy);
  }
  function unit(a, b) {
    let dx = b.x - a.x,
      dy = b.y - a.y,
      d = Math.hypot(dx, dy) || 1;
    return makePoint(dx / d, dy / d);
  }
  function segmentDistance(p, a, b) {
    const dx = b.x - a.x,
      dy = b.y - a.y,
      t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
  }
  const PLAYER_R = 6;
  function hurt(attack) {
    if (
      !nativePlayer ||
      nativePlayer.isDead() ||
      nativePlayer.isFalling() ||
      nativePlayer.isUntouchable() ||
      nativePlayer.z >= 8
    )
      return false;
    const before = nativePlayer.health;
    const dir = unit(body, player);
    nativePlayer.takeDamage(ATTACK_DAMAGE[attack], new p5.Vector(dir.x, dir.y), { bypassArmor: true });
    return nativePlayer.health < before;
  }
  function setState(state) {
    ai.state = state;
    ai.time = 0;
    if (stateSounds[state]) emitSound(stateSounds[state]);
  }
  function intact() {
    return legs.filter((leg) => leg.row === 2 && !leg.broken);
  }
  function phase() {
    return 3 - intact().length;
  }
  function burst(p, color, n = 12) {
    for (let i = 0; i < n; i++) {
      let a = Math.random() * TAU,
        v = 18 + Math.random() * 60;
      particles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 0.25 + Math.random() * 0.35,
        age: 0,
        color
      });
    }
  }
  function updateFx(dt) {
    for (const leg of legs) {
      leg.flash = Math.max(0, (leg.flash || 0) - dt);
      leg.hurtFlash = Math.max(0, (leg.hurtFlash || 0) - dt);
    }
    for (const key of [
      "coreFlash",
      "headFlash",
      "coreBlockFlash",
      "headBlockFlash",
      "allFlash",
      "armorBreakFlash"
    ])
      ai[key] = Math.max(0, (ai[key] || 0) - dt);
    for (const p of particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.age += dt;
    }
    particles = particles.filter((p) => p.age < p.life);
  }
  function vulnerable() {
    if (ai.state === "startup") return null;
    const extended = ai.leg && ai.tip && !ai.leg.broken && dist(hip(ai.leg), ai.tip) >= 22;
    return extended &&
      (["launch", "warning", "stuck", "grabbed"].includes(ai.state) || (ai.state === "aim" && ai.time >= 0.2))
      ? "leg"
      : phase() === 3 && !ai.won
        ? "core"
        : null;
  }
  function bodyVisual() {
    let x = 0,
      y = 0;
    if (ai.state === "startup") {
      const t = startupProgress(),
        rise = smooth((t - 0.34) / 0.39);
      y = 15 * (1 - rise);
      // The chassis coughs twice on ignition, then rises with the legs.
      const cough =
        t > 0.2 && t < 0.44 ? Math.sin(ai.time * 43) * 2.5 * Math.sin((Math.PI * (t - 0.2)) / 0.24) : 0;
      x = cough;
      y += Math.abs(cough) * 0.65;
    } else if (ai.state === "fireWindup" || ai.state === "fireRepeat") {
      const t = firePressure();
      y = 5 * t;
      x = Math.sin(ai.time * 61) * t * 1.5;
    } else if (ai.state === "fireBurst") {
      y = -4 * (1 - smooth(ai.time / 0.16));
      x = Math.sin(ai.time * 74) * firePressure();
    } else if (ai.state === "chargeWindup" || ai.state === "charge") {
      const u = chargeDirection(),
        t = chargeAnticipation(),
        shake = ai.state === "chargeWindup" && ai.time > 0.36 ? Math.sin(ai.time * 75) * 1.35 * t : 0;
      x = -u.x * 12 * t - u.y * shake;
      y = -u.y * 12 * t + 5 * t + u.x * shake;
    } else if (ai.state === "warning" && ai.curve) {
      const u = unit(ai.curve.start, ai.curve.control),
        t = clamp(ai.time / TUNING.swingWarningTime, 0, 1);
      x = u.x * 5 * t;
      y = u.y * 5 * t;
    } else if (ai.state === "grabbed") {
      const u = unit(body, player),
        t = Math.sin(ai.time * 36) * 1.1;
      x = -u.x * t;
      y = -u.y * t;
    } else if (ai.state === "stuck") {
      x = Math.round(Math.sin(ai.time * 39) * 1.3);
      y = Math.round(Math.cos(ai.time * 32));
    } else if (ai.state === "sweep") {
      y = -3;
    } else if (ai.state === "recover" && phase() === 3) {
      y = 3;
    }
    return makePoint(x, y);
  }
  function visualLeg(leg) {
    let pose = leg === ai.leg && ai.tip ? grapplePose(leg) : solve(leg);
    const v = bodyVisual(),
      z = 0,
      h = makePoint(pose.h.x + v.x, pose.h.y + v.y);
    let k = makePoint(pose.k.x + v.x * 0.5, pose.k.y + (v.y + z) * 0.5 - z),
      f = makePoint(pose.f.x, pose.f.y - z);
    if (leg !== ai.leg) {
      let spread = 0;
      if (ai.state === "fireWindup" || ai.state === "fireRepeat" || ai.state === "fireBurst")
        spread = 6 * firePressure();
      else if (ai.state === "chargeWindup" || ai.state === "charge") spread = 5 * chargeAnticipation();
      else if (ai.state === "warning") spread = 4 * clamp(ai.time / TUNING.swingWarningTime, 0, 1);
      else if (ai.state === "recover" && phase() === 3) spread = 2;
      if (spread) {
        const u = unit(body, pose.f);
        f.x += u.x * spread;
        f.y += u.y * spread;
        k.x += u.x * spread * 0.5;
        k.y += u.y * spread * 0.5;
      }
      if (ai.state === "chargeWindup") {
        // feet brace against the recoil; rear knees compress, front feet plant wide.
        const u = chargeDirection(),
          t = chargeAnticipation();
        k.x -= u.x * 3 * t;
        k.y -= u.y * 3 * t;
      }
    }
    if (ai.state === "startup") {
      const t = smooth((startupProgress() - 0.27 - leg.row * 0.085) / 0.36);
      const tuckedK = world(makePoint(leg.hip.x + leg.side * 4, leg.hip.y - 5), {
        ...body,
        x: body.x + v.x,
        y: body.y + v.y
      });
      const tuckedF = world(makePoint(leg.hip.x - leg.side * 5, leg.hip.y + 4), {
        ...body,
        x: body.x + v.x,
        y: body.y + v.y
      });
      k.x = mix(tuckedK.x, k.x, t);
      k.y = mix(tuckedK.y, k.y, t);
      f.x = mix(tuckedF.x, f.x, t);
      f.y = mix(tuckedF.y, f.y, t) - Math.sin(t * Math.PI) * 5;
    }
    return { ...pose, h, k, f };
  }
  function closestOn(p, a, b) {
    const x = b.x - a.x,
      y = b.y - a.y,
      t = clamp(((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1), 0, 1);
    return makePoint(a.x + x * t, a.y + y * t);
  }
  // A positive hit is applied to exactly one part. Health is a sum, never an independent pool.
  function applyPartDamage(part, point, amount, element = null, options = {}) {
    // Reject any self-originating damage before HP, burn stacks or hit flashes change.
    if (options.source === enemy || options.hazard === "fire") return 0;
    const oldPhase = phase(),
      oldHealth = enemy.health;
    const isCore = part === "core",
      leg = typeof part === "object" && part;
    const struckHead = options.visualPart === "head";
    if (ai.state === "startup") {
      emitSound("armor_block", 0.12);
      ai[struckHead ? "headBlockFlash" : "coreBlockFlash"] = ENEMY_BLOCK_FRAMES / 60;
      burst(point, "#dcdcf0", 7);
      return 0;
    }
    if (!isCore && !leg) {
      emitSound("armor_block", 0.12);
      ai[struckHead ? "headBlockFlash" : "coreBlockFlash"] = ENEMY_BLOCK_FRAMES / 60;
      burst(point, "#dcdcf0", 9);
      return 0;
    }
    if ((isCore && (phase() !== 3 || ai.won)) || (leg && leg.broken)) return 0;
    amount = Math.max(0, amount * getElementMultiplier(enemy.type, element));
    if (amount <= 0) return 0;
    if (leg) {
      leg.hp = Math.max(0, leg.hp - amount);
      leg.flash = 0.16;
      leg.hurtFlash = ENEMY_HURT_FRAMES / 60;
      burst(point, "#fff096", 14);
      burst(point, "#ff8c28", 8);
      if (leg.hp <= 0) {
        leg.broken = true;
        emitSound(phase() === 3 ? "meltdown" : "claw_break");
        burst(hip(leg), "#ffad45", 25);
        if (ai.leg === leg || phase() === 3) {
          releasePlayer();
          ai.leg = null;
          ai.tip = null;
          ai.anchor = null;
          ai.curve = null;
          ai.openFor = phase() === 3 ? TUNING.openAfterSecondClawBreaks : TUNING.openAfterClawBreaks;
          setState("recover");
        }
      }
    } else {
      ai.core = Math.max(0, ai.core - amount);
      ai[struckHead ? "headFlash" : "coreFlash"] = ENEMY_HURT_FRAMES / 60;
      ai.allFlash = ENEMY_HURT_FRAMES / 60;
      burst(point, "#ff9a40", 16);
      if (ai.core <= 0) {
        ai.won = true;
        fireTrail = [];
        releasePlayer();
        setState("dead");
        burst(point, "#ffb450", 60);
      }
    }
    syncHealth();
    const dealt = oldHealth - enemy.health;
    if (dealt > 0) {
      enemy.hurtTimer = ENEMY_HURT_FRAMES;
      const status = options.statusElement === undefined ? element : options.statusElement,
        duration = options.duration ?? 1;
      // The furnace chassis resists direct Fire damage and cannot acquire burning.
      if (status === "Mind") {
        if (enemy.statuses.apply(status, duration, options.favored))
          enemy.stun(Math.max(1, Math.round(STATUS_EFFECTS.Mind.frames * duration)));
      } else if (status === "Ice") enemy.statuses.apply(status, duration, options.favored);
    }
    if (phase() !== oldPhase) {
      enemy.phaseFlashTimer = ENEMY_PHASE_FLASH_FRAMES;
      if (phase() === 3) {
        ai.armorBreakFlash = 1.2;
        burst(makePoint(body.x, body.y), "#ff8c28", 32);
        burst(makePoint(body.x, body.y), "#fff096", 18);
      }
    }
    return dealt;
  }
  function headHitCenter() {
    const f = META.frames.head,
      v = bodyVisual();
    return world(
      makePoint(
        f.restOffsetOnBody[0] - ORIGIN.x + f.w / 2,
        f.restOffsetOnBody[1] - ORIGIN.y + f.h / 2 - 11 * (1 - startupHeadLift())
      ),
      { x: Math.round(body.x + v.x), y: Math.round(body.y + v.y) + headBob, a: body.a + headTurn }
    );
  }
  function coreHitCenters() {
    return [makePoint(body.x, body.y), headHitCenter()];
  }
  // A grounded radial pressure release. The wave is a single moving annulus.

  // ===== Attacks: fire, charge, grapple =====
  function beginFire() {
    ai.attacks++;
    ai.fireBursts++;
    ai.nonGrapples++;
    ai.lastAttack = "fire";
    ai.lockedAngle = body.a;
    ai.hit = false;
    ai.fireOrigin = null;
    ai.fireRadius = 0;
    ai.fireMax = fireReach();
    ai.fireSpeed = overheated() ? TUNING.meltdownFireSpeed : TUNING.fireSpeed;
    ai.fireLimits = [];
    ai.fireWave = 1;
    target = makePoint(body.x, body.y);
    setState("fireWindup");
  }
  function releaseFire() {
    ai.fireOrigin = makePoint(body.x, body.y);
    ai.fireLimits = Array.from({ length: FIRE_RAYS }, (_, i) => {
      const a = (i * TAU) / FIRE_RAYS;
      return dist(ai.fireOrigin, wallRay(ai.fireOrigin, makePoint(Math.cos(a), Math.sin(a))));
    });
    burst(ai.fireOrigin, "#ffae42", 42);
    burst(ai.fireOrigin, "#fff096", 20);
    setState("fireBurst");
  }
  function advanceFire(dt) {
    const previous = ai.fireRadius;
    const fadeAt = ai.fireMax * FIRE_FADE_START;
    // Advance at the original speed until the fade begins. Then slow the front,
    // letting it shrink and darken for ~19 rendered frames instead of ~5.
    const fastTime = fadeAt / ai.fireSpeed;
    ai.fireRadius = Math.min(
      ai.fireMax,
      ai.time <= fastTime
        ? ai.time * ai.fireSpeed
        : fadeAt + ((ai.fireMax - fadeAt) * (ai.time - fastTime)) / FIRE_FADE_SECONDS
    );
    const d = dist(player, ai.fireOrigin);
    if (
      !ai.hit &&
      d + PLAYER_R >= Math.max(0, previous - 2 * FIRE_HALF_WIDTH) &&
      d - PLAYER_R <= ai.fireRadius &&
      d <= ai.fireMax
    ) {
      const wall = wallRay(ai.fireOrigin, unit(ai.fireOrigin, player));
      if (d <= dist(ai.fireOrigin, wall) + 0.01 && hurt(overheated() ? "meltdownFire" : "fire"))
        ai.hit = true;
    }
    if (ai.fireRadius >= ai.fireMax) {
      if (overheated() && ai.fireWave === 1) {
        ai.fireWave = 2;
        setState("fireRepeat");
      } else recover(overheated() ? TUNING.openAfterMeltdownFire : TUNING.openAfterFire);
    }
  }
  function beginCharge() {
    ai.attacks++;
    ai.charges++;
    ai.nonGrapples++;
    ai.lastAttack = "charge";
    ai.hit = false;
    ai.chargeStart = makePoint(body.x, body.y);
    const dx = player.x + player.vx * 0.12 - body.x,
      dy = player.y + player.vy * 0.12 - body.y;
    const u = Math.abs(dx) >= Math.abs(dy) ? makePoint(Math.sign(dx), 0) : makePoint(0, Math.sign(dy));
    ai.lockedAngle = Math.atan2(-u.x, u.y);
    const length = clamp(Math.abs(u.x ? dx : dy) + 24, 82, 165);
    ai.chargeEnd = makePoint(
      u.x ? clamp(body.x + u.x * length, WALL_MARGIN, roomWidth - WALL_MARGIN) : body.x,
      u.y ? clamp(body.y + u.y * length, WALL_MARGIN, roomHeight - WALL_MARGIN) : body.y
    );
    setState("chargeWindup");
  }
  function recover(seconds) {
    ai.openFor = seconds;
    ai.curve = null;
    ai.anchor = null;
    setState("recover");
  }
  function layFireTrail(from, to) {
    if (!overheated() || dist(from, to) < 0.01) return;
    const n = Math.max(1, Math.ceil(dist(from, to) / 4));
    for (let i = 1; i <= n; i++) {
      const q = makePoint(mix(from.x, to.x, i / n), mix(from.y, to.y, i / n));
      const last = fireTrail[fireTrail.length - 1];
      if (!last || dist(last, q) >= 5) fireTrail.push({ ...q, age: 0 });
    }
  }
  function updateFireTrail(dt) {
    for (const p of fireTrail) p.age += dt;
    fireTrail = fireTrail.filter((p) => p.age < TRAIL_LIFE);
    if (
      fireTrail.some(
        (p) =>
          p.age < TRAIL_LIFE - 0.25 &&
          dist(p, player) <= TRAIL_RADIUS * (1 - (0.5 * p.age) / TRAIL_LIFE) + PLAYER_R
      )
    ) {
      // Player-only hazard: never enumerate room enemies or damage the owner.
      // Native i-frames limit repeated hits; a jump over the flames is safe.
      hurt("trail");
    }
  }
  function chargeMove(dt) {
    let prev = makePoint(body.x, body.y),
      t = clamp(ai.time / (overheated() ? TUNING.meltdownChargeTime : CHARGE_DURATION), 0, 1),
      u = 1 - (1 - t) ** 2;
    moveBody(makePoint(mix(ai.chargeStart.x, ai.chargeEnd.x, u), mix(ai.chargeStart.y, ai.chargeEnd.y, u)));
    layFireTrail(prev, body);
    body.vx = (body.x - prev.x) / dt;
    body.vy = (body.y - prev.y) / dt;
    step = null;
    for (const leg of legs) {
      leg.foot = restFoot(leg);
      leg.lift = Math.sin(t * Math.PI) * 3;
    }
    if (!ai.hit && segmentDistance(player, prev, body) < 26 + PLAYER_R) {
      if (hurt("charge")) ai.hit = true;
    }
    if (t >= 1) {
      for (const leg of legs) leg.lift = 0;
      recover(phase() === 3 ? TUNING.openAfterMeltdownCharge : TUNING.openAfterCharge);
    }
  }

  const APPROACH_TIME = TUNING.approachTime,
    GRAPPLE_RANGE = TUNING.grappleRange,
    CHARGE_MIN = TUNING.chargeMinRange,
    CHARGE_RANGE = TUNING.chargeRange;
  const MELTDOWN_MELEE_RANGE = TUNING.meltdownFireRange,
    MELTDOWN_CHARGE_RANGE = TUNING.meltdownChargeRange;
  function preferred() {
    // Prefer cardinal firing lanes, and choose a nearer reachable lane using Manhattan cost.
    const candidates = [],
      distance = dist(body, player);
    const ranges = overheated()
      ? [80, 100, 120]
      : distance >= CHARGE_MIN && ai.nonGrapples === 0
        ? [92, 104, 112]
        : [52, 60, 68];
    for (const r of ranges)
      for (const u of [makePoint(0, -1), makePoint(1, 0), makePoint(0, 1), makePoint(-1, 0)]) {
        const p = makePoint(
          clamp(player.x + u.x * r, WALL_MARGIN, roomWidth - WALL_MARGIN),
          clamp(player.y + u.y * r, WALL_MARGIN, roomHeight - WALL_MARGIN)
        );
        if (canPlace(p) && dist(p, player) >= 43) candidates.push(p);
      }
    if (!candidates.length) return makePoint(body.x, body.y);
    const score = (p) =>
      Math.abs(body.x - p.x) +
      Math.abs(body.y - p.y) +
      Math.min(Math.abs(p.x - player.x), Math.abs(p.y - player.y)) * 3 +
      Math.abs(dist(p, player) - ranges[1]) * 0.35;
    return candidates.sort((a, b) => score(a) - score(b))[0];
  }
  function wallRay(origin, dir) {
    // First actual solid tile (including locked doors), not the prototype canvas edge.
    for (let t = 1; t <= Math.hypot(roomWidth, roomHeight) + 32; t++) {
      const p = makePoint(origin.x + dir.x * t, origin.y + dir.y * t);
      if (
        room.isWallAt(p.x + roomX, p.y + roomY) ||
        p.x < 0 ||
        p.x >= roomWidth ||
        p.y < 0 ||
        p.y >= roomHeight
      )
        return p;
    }
    return origin;
  }
  function beginAim() {
    ai.attempts++;
    ai.attacks++;
    ai.nonGrapples = 0;
    ai.lastAttack = "grapple";
    ai.lockedAngle = body.a;
    const pool = intact();
    ai.leg = pool.find((leg) => leg !== ai.lastLeg) || pool[0];
    ai.lastLeg = ai.leg;
    ai.aimPoint = makePoint(
      clamp(player.x + player.vx * 0.11, 15, roomWidth - 15),
      clamp(player.y + player.vy * 0.11, 15, roomHeight - 15)
    );
    ai.origin = hip(ai.leg);
    ai.dir = unit(ai.origin, ai.aimPoint);
    ai.anchor = wallRay(ai.origin, ai.dir);
    ai.tip = makePoint(ai.leg.foot.x, ai.leg.foot.y);
    ai.startTip = { ...ai.tip };
    ai.curve = null;
    ai.sweepHit = false;
    target = makePoint(body.x, body.y);
    setState("aim");
  }
  function release() {
    if (ai.state === "grabbed") releasePlayer();
    ai.retractFrom = { ...ai.tip };
    setState("retract");
  }
  function makeCurve() {
    const start = makePoint(body.x, body.y),
      end = makePoint(clamp(ai.anchor.x, 78, roomWidth - 78), clamp(ai.anchor.y, 78, roomHeight - 78));
    const d = unit(start, end),
      perp = makePoint(-d.y, d.x),
      mid = makePoint((start.x + end.x) / 2, (start.y + end.y) / 2);
    const side = (player.x - mid.x) * perp.x + (player.y - mid.y) * perp.y >= 0 ? 1 : -1;
    const bend = Math.min(112, dist(start, end) * 0.75);
    const control = makePoint(
      clamp(mid.x + perp.x * side * bend, WALL_MARGIN, roomWidth - WALL_MARGIN),
      clamp(mid.y + perp.y * side * bend, WALL_MARGIN, roomHeight - WALL_MARGIN)
    );
    ai.curve = { start, control, end };
    ai.wallGrabs++;
    setState("warning");
  }
  function curveAt(t) {
    const { start: a, control: b, end: c } = ai.curve,
      u = 1 - t;
    return makePoint(
      u * u * a.x + 2 * u * t * b.x + t * t * c.x,
      u * u * a.y + 2 * u * t * b.y + t * t * c.y
    );
  }
  function sweepMove(dt) {
    let prev = makePoint(body.x, body.y),
      t = clamp(ai.time / ai.sweepDuration, 0, 1),
      p = curveAt(t * t * (3 - 2 * t));
    moveBody(p);
    body.vx = (body.x - prev.x) / dt;
    body.vy = (body.y - prev.y) / dt;
    body.omega = 0;
    step = null; // airborne legs follow the chassis while the anchor drags it.
    for (const leg of legs) {
      let spread = leg === ai.leg ? 0 : 4 * Math.sin(t * Math.PI);
      let r = world(makePoint(leg.rest.x + leg.side * spread, leg.rest.y));
      leg.foot = makePoint(r.x, r.y);
      leg.lift = leg === ai.leg ? 0 : 2 + Math.sin(t * Math.PI) * 3;
    }
    if (!ai.sweepHit && segmentDistance(player, prev, p) <= 28 + PLAYER_R) {
      if (hurt("sweep")) ai.sweepHit = true;
    }
    if (t >= 1) {
      ai.sweeps++;
      for (const leg of legs) leg.lift = 0;
      burst(ai.anchor, "#ffae50", 18);
      setState("stuck");
    }
  }

  // ===== State machine =====
  function updateAI(dt) {
    ai.time += dt;
    ai.elapsed += dt;
    switch (ai.state) {
      case "startup":
        updateStartup();
        break;
      case "position": {
        const dx = player.x - body.x,
          dy = player.y - body.y,
          d = Math.hypot(dx, dy),
          aligned = Math.abs(angleDiff(Math.atan2(-dx, dy), body.a)) < 0.48;
        const core = phase() === 3;
        // Distinct ranges: fire burst at close targets, charge at distant targets, grapple in between.
        // Before the core opens, at most one non-grapple attack between claw opportunities.
        if (ai.time >= (core ? TUNING.meltdownApproachTime : APPROACH_TIME)) {
          if (core) {
            // Melee-range defense only; otherwise actively line up a cardinal dash.
            if (d <= MELTDOWN_MELEE_RANGE) {
              beginFire();
              break;
            }
            if (
              d <= MELTDOWN_CHARGE_RANGE &&
              Math.min(Math.abs(dx), Math.abs(dy)) <= 18 &&
              (aligned || ai.time > 1.3)
            ) {
              beginCharge();
              break;
            }
          } else {
            if (d <= TUNING.fireStartRange && ai.nonGrapples === 0) {
              beginFire();
              break;
            }
            if (aligned || ai.time > 1.3) {
              if (
                d >= CHARGE_MIN &&
                d <= CHARGE_RANGE &&
                Math.min(Math.abs(dx), Math.abs(dy)) <= 18 &&
                ai.nonGrapples === 0
              ) {
                beginCharge();
                break;
              }
              if (d >= TUNING.grappleMinRange && d <= GRAPPLE_RANGE) {
                beginAim();
                break;
              }
            }
          }
        }
        if (ai.time < 0.04 || ai.elapsed >= 0.12) {
          target = preferred();
          ai.elapsed = 0;
        }
        break;
      }
      case "aim": {
        target = makePoint(body.x, body.y);
        const h = hip(ai.leg),
          ready = makePoint(h.x + ai.dir.x * 30, h.y + ai.dir.y * 30),
          t = clamp(ai.time / 0.15, 0, 1);
        ai.tip = makePoint(mix(ai.startTip.x, ready.x, t), mix(ai.startTip.y, ready.y, t));
        if (ai.time >= (phase() === 2 ? TUNING.oneLegAimTime : TUNING.aimTime)) {
          setState("launch");
        }
        break;
      }
      case "launch": {
        const prev = { ...ai.tip },
          d = dist(ai.tip, ai.anchor),
          v = unit(ai.tip, ai.anchor),
          advance = Math.min(d, TUNING.clawSpeed * dt);
        ai.tip = makePoint(ai.tip.x + v.x * advance, ai.tip.y + v.y * advance);
        if (segmentDistance(player, prev, ai.tip) < PLAYER_R + 5 && hurt("grappleImpact")) {
          ai.tip = makePoint(player.x, player.y);
          if (!nativePlayer.isDead()) nativePlayer.applyStun(Math.round(GRAB_HOLD * 60) + 1, enemy);
          player.vx = player.vy = 0;
          ai.grabTick = 0;
          burst(ai.tip, "#fff096", 14);
          setState("grabbed");
          break;
        }
        if (d <= advance + 0.01) {
          ai.tip = { ...ai.anchor };
          burst(ai.anchor, "#ffbe50", 22);
          makeCurve();
        }
        break;
      }
      case "warning":
        if (ai.time >= TUNING.swingWarningTime) {
          ai.sweepDuration = clamp(
            dist(ai.curve.start, ai.curve.end) /
              (phase() === 2 ? TUNING.oneLegSwingSpeed : TUNING.swingSpeed),
            0.32,
            1.05
          );
          setState("sweep");
        }
        break;
      case "sweep":
        break;
      case "grabbed": {
        if (nativePlayer.isDead() || !nativePlayer.isStunned() || nativePlayer.stunSource !== enemy) {
          release();
          break;
        }
        ai.tip = makePoint(player.x, player.y);
        while (ai.grabTick < GRAB_TICKS.length && ai.time >= GRAB_TICKS[ai.grabTick]) {
          ai.grabTick++;
          if (nativePlayer.takeHeldDamage(ATTACK_DAMAGE.grapple, enemy)) {
            emitSound("crush");
            burst(ai.tip, "#ff9a40", 12);
            burst(ai.tip, "#fff096", 6);
          }
          if (nativePlayer.isDead()) {
            release();
            break;
          }
        }
        if (ai.state === "grabbed" && ai.time >= GRAB_HOLD) release();
        break;
      }
      case "stuck":
        if (ai.time >= TUNING.stuckTime) release();
        break;
      case "retract": {
        let r = restFoot(ai.leg),
          t = clamp(ai.time / TUNING.retractTime, 0, 1);
        ai.tip = makePoint(mix(ai.retractFrom.x, r.x, t), mix(ai.retractFrom.y, r.y, t));
        if (t >= 1) {
          ai.leg.foot = r;
          ai.leg = null;
          ai.tip = null;
          recover(TUNING.openAfterGrapple);
        }
        break;
      }
      case "chargeWindup":
        if (ai.time >= CHARGE_WINDUP) {
          const u = chargeDirection();
          burst(makePoint(body.x - u.x * 18, body.y - u.y * 18), "#c8beb4", 22);
          setState("charge");
        }
        break;
      case "charge":
        break;
      case "fireWindup":
        if (ai.time >= fireWindup()) releaseFire();
        break;
      case "fireBurst":
        advanceFire(dt);
        break;
      case "fireRepeat":
        if (ai.time >= FIRE_REPEAT_GAP) {
          ai.fireRadius = 0;
          ai.hit = false;
          releaseFire();
        }
        break;
      case "recover":
        if (ai.time >= ai.openFor) {
          ai.elapsed = 0.18;
          setState("position");
        }
        break;
    }
  }
  function grapplePose(leg) {
    const h = hip(leg),
      u = unit(h, ai.tip),
      d = dist(h, ai.tip);
    return {
      h,
      k: makePoint(h.x + u.x * Math.min(UPPER_LEG, d * 0.65), h.y + u.y * Math.min(UPPER_LEG, d * 0.65)),
      f: ai.tip,
      raw: d
    };
  }

  // ===== Per frame, lights and what the view reads =====
  function advance(p, nextRoom) {
    bind(nextRoom);
    syncPlayer(p);
    if (enemy.isDead()) return;
    const dt = 1 / 120;
    frameAxis = null;
    for (let i = 0; i < 2; i++) {
      if (p.isDead()) {
        cancel();
        break;
      }
      simClock += dt;
      updateAI(dt);
      if (ai.state === "sweep") sweepMove(dt);
      else if (ai.state === "charge") chargeMove(dt);
      else if (["startup", "fireWindup", "fireRepeat", "fireBurst"].includes(ai.state)) {
        body.vx = body.vy = body.omega = 0;
      } else {
        if (ai.state !== "position") target = makePoint(body.x, body.y);
        walkUpdate(dt);
      }
      updateHead(dt);
      updateSteam(dt);
      updateFx(dt);
      updateFireTrail(dt);
    }
    enemy.pos.set(body.x + roomX - enemy.length / 2, body.y + roomY - enemy.width / 2);
    enemy.z = 0;
    enemy.state = ai.state;
  }
  function idleEffects(p, nextRoom) {
    bind(nextRoom);
    syncPlayer(p);
    for (let i = 0; i < 2; i++) {
      simClock += 1 / 120;
      updateHead(1 / 120);
      updateSteam(1 / 120);
      updateFx(1 / 120);
    }
  }
  // A moving light at the actual drawn furnace, including recoil and fire pressure.
  function furnaceLight() {
    const v = bodyVisual(),
      open = phase() === 3,
      angle = body.a;
    // Keep the illuminated boundary fixed until the flame front has passed.
    const pressure = ["fireBurst", "fireRepeat"].includes(ai.state) ? 1 : firePressure();
    const actual = world(makePoint(0, open ? 1 : 0), { x: body.x + v.x, y: body.y + v.y, a: angle });
    const p = makePoint(mix(actual.x, body.x, pressure), mix(actual.y, body.y, pressure));
    const flicker = 0.65 * Math.sin(simClock * 9) + 0.35 * Math.sin(simClock * 17 + 0.6);
    const ignition = 0.035 + 0.965 * startupIgnition();
    const r = mix(open ? 100 + flicker * 9 : 57 + flicker * 4, fireLightReach(), pressure) * ignition;
    return {
      x: p.x + roomX,
      y: p.y + roomY,
      r,
      glowRadius: glowRadius(r),
      color: open ? [255, 161, 65] : [255, 118, 42],
      glowAlpha: ((open ? 35 + flicker * 5 : 19 + flicker * 3) + firePressure() * 23) * ignition
    };
  }
  function viewState() {
    return {
      META,
      ORIGIN,
      TAU,
      clamp,
      mix,
      dist,
      pt: makePoint,
      world,
      body,
      legs,
      ai,
      particles,
      steam,
      simClock,
      pressureClock,
      headBob,
      headTurn,
      PIPE_PIVOT,
      PRESSURE_PERIOD,
      PRESSURE_START,
      PRESSURE_TRAVEL,
      FIRE_RAYS,
      FIRE_HALF_WIDTH,
      firePressure,
      fireWaveOpacity,
      fireWaveSpoke,
      startupProgress,
      startupIgnition,
      startupHeadLift,
      fireTrail,
      TRAIL_LIFE,
      TRAIL_RADIUS,
      overheated,
      phase,
      bodyVisual,
      chimneyBase,
      chimneyMouth,
      chargeDirection,
      chargeAnticipation,
      vulnerable,
      visualLeg,
      grapplePose,
      ox: roomX,
      oy: roomY
    };
  }
  return {
    bind,
    advance,
    idleEffects,
    cancel,
    startStartup,
    drainSounds,
    resizeHealth,
    syncHealth,
    phase,
    vulnerable,
    applyPartDamage,
    headHitCenter,
    viewState,
    furnaceLight,
    hazardLights,
    weakPointLights,
    worldPoint: (p) => makePoint(p.x + roomX, p.y + roomY),
    localPoint: (p) => makePoint(p.x - roomX, p.y - roomY),
    get ai() {
      return ai;
    },
    get legs() {
      return legs;
    }
  };
}
