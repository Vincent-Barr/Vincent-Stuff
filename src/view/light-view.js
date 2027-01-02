// Draws the room's light (light-model.js): a small picture of the light level, stretched over the
// room and multiplied into it, a colored glow added on top, and a bloom around bright lights.
// Moving things light the walls and floor around them: shots, blasts, strikes, the dash and
// enemies winding up an attack.

const PLAYER_LIGHT_RADIUS = 70; // pixels the player's own light reaches
const PLAYER_LIGHT_STRENGTH = 0.6;
const SHOT_COLOR = [255, 220, 80];
const ENEMY_SHOT_COLOR = [255, 90, 70];
const EMBER_COLOR = [255, 120, 40];
const OVERLAY_STRENGTH = 0.7; // how hard lit stone is brightened and tinted
const GLOW_STRENGTH = 0.12; // a little of the light's color added on top
const SIMPLE_STEPS = 8; // rings per light in the simple look: more is a softer edge

let lightField = null; // the light of the room being drawn, reused every frame
let levelLayer = null; // one pixel per cell: what to multiply the room by
let glowLayer = null; // one pixel per cell: what to add
let overlayLayer = null; // one pixel per cell: what to overlay (grey is no change)
let simpleLayer = null; // the simple look's darkness, as big as the room
let wallLayer = null; // one pixel per cell over a tall-walled room: what to multiply the walls by
const TORCH_HEIGHT = 14; // pixels up the wall a torch's flame sits

function makeLight(x, y, r, color, intensity, extra = {}) {
  return { x, y, r, color, intensity, flicker: 0, seed: 0, isStatic: false, glow: true, ...extra };
}

// Every light in the room this frame, as light objects in world pixels. Quiet things are static.
function collectLights(run, frame) {
  const room = run.room;
  const ts = room.tileSize;
  const c = run.player.getCenter();
  const lights = [makeLight(c.x, c.y, PLAYER_LIGHT_RADIUS, [255, 235, 205], PLAYER_LIGHT_STRENGTH, { glow: false })];
  if (run.player.isDashing()) {
    lights.push(makeLight(c.x, c.y, 80, [120, 220, 255], 0.9));
  }
  for (const torch of room.torches) {
    // set on the wall's lower edge, so the light comes out into the room
    const x = room.x + (torch.col + 0.5) * ts;
    const y = room.y + (torch.row + 1) * ts + 3;
    lights.push(makeLight(x, y, 110, room.area.light, 1.1, { flicker: 0.3, seed: torch.col, isStatic: true, z: TORCH_HEIGHT }));
  }
  if (room.shrine && !room.shrine.used) {
    const color = SHRINE_COLORS[room.shrine.kind] || [255, 255, 255];
    lights.push(makeLight(room.shrine.x, room.shrine.y - 8, 64, color, 0.9,
      { flicker: 0.15, seed: 3, isStatic: true }));
  }
  for (const decal of room.decals) {
    if (decal.kind === "ember" && room.getTile(decal.col, decal.row) === TILE.FLOOR) {
      const x = room.x + decal.col * ts + 4 + decal.dx * 8;
      const y = room.y + decal.row * ts + 4 + decal.dy * 8;
      lights.push(makeLight(x, y, 30, EMBER_COLOR, 0.7, { flicker: 0.4, seed: decal.col + decal.row, isStatic: true }));
    }
  }
  for (const trap of room.traps) {
    trap.tiles.forEach(({ col, row }, i) => {
      if (trap.kind === "fire" && trapPhase(trap, i, room.hazardFrame || 0) === "active") {
        const x = room.x + (col + 0.5) * ts;
        lights.push(makeLight(x, room.y + (row + 0.5) * ts, 60, EMBER_COLOR, 1,
          { flicker: 0.35, seed: col * 7 + row, isStatic: true }));
      }
    });
  }
  addShotLights(lights, run.projectiles, null);
  addShotLights(lights, run.enemyProjectiles, ENEMY_SHOT_COLOR);
  for (const enemy of room.enemies) {
    if (enemy.state === "windup" && !enemy.isDead()) {
      const e = enemy.getCenter();
      const pulse = 0.55 + 0.35 * Math.sin(frame * 0.5); // faster and brighter as it winds up
      lights.push(makeLight(e.x, e.y, 60, [255, 100, 60], pulse));
    }
  }
  for (const enemy of room.enemies) {
    if (!enemy.isDead() && enemy.rig?.furnaceLight) {
      const rigLights = [enemy.rig.furnaceLight(), ...(enemy.rig.hazardLights?.() || []), ...(enemy.rig.weakPointLights?.() || [])];
      for (const l of rigLights) {
        lights.push(makeLight(l.x, l.y, l.r, l.color, l.strength ?? 1));
      }
    }
  }
  for (const effect of run.effects.list) {
    const left = 1 - effect.age / EFFECT_FRAMES[effect.kind];
    if (effect.kind === "blast") {
      lights.push(makeLight(effect.x, effect.y, 125, [255, 170, 80], 1.6 * left));
    } else if (effect.kind === "spark") {
      lights.push(makeLight(effect.x, effect.y, 46, [255, 245, 200], 1.2 * left));
    } else if (effect.kind === "poof") {
      lights.push(makeLight(effect.x, effect.y, 36, [220, 220, 255], 0.5 * left, { glow: false }));
    }
  }
  return lights.filter(isUsableLight);
}

// A light for each shot. A strike only marks its spot red until the bolt lands, then flashes.
function addShotLights(lights, shots, fallback) {
  for (const p of shots) {
    const b = p.getBounds();
    const x = b.x + b.w / 2;
    const y = b.y + b.h / 2;
    if (p.isStrike && p.isStriking()) {
      lights.push(makeLight(x, y, 130, [210, 225, 255], 1.8));
    } else if (p.isStrike) {
      lights.push(makeLight(x, y, 36, [255, 70, 70], 0.5));
    } else {
      const color = getElementColor(p.element) || fallback || SHOT_COLOR;
      lights.push(makeLight(x, y, 42 * p.scale, color, 0.9, { z: Math.max(0, p.z || 0) }));
    }
  }
}

// Moonlight: how an overworld is lit after dark.
const NIGHT_AREA = Object.freeze({ darkness: 160, shade: Object.freeze([12, 18, 52]), light: Object.freeze([255, 200, 120]) });

// Lights up the room. Rooms without a theme (houses, and the overworld by day) are left alone.
function drawLighting(run) {
  const room = run.room;
  const area = room.area || (room.isOverworld && run.isNight() ? NIGHT_AREA : null);
  if (!area) {
    return;
  }
  const saved = currentSettings();
  const mode = lightingMode(saved);
  const glow = glowEnabled(saved);
  if (mode !== "off") {
    const lights = collectLights(run, frameCount);
    if (mode === "simple") {
      drawSimpleLighting(room, area, lights);
    } else {
      drawFullLighting(room, area, lights, glow);
    }
  }
}

// The game's settings, or undefined before they are loaded (and in specs).
function currentSettings() {
  if (typeof settings === "undefined") {
    return undefined;
  }
  return settings;
}

function makeLayer(old, w, h) {
  if (old !== null && old.width === w && old.height === h) {
    return old;
  }
  if (old !== null) {
    old.remove();
  }
  const g = createGraphics(w, h);
  g.pixelDensity(1);
  return g;
}

function drawFullLighting(room, area, lights, glow) {
  if (lightField === null || lightField.room !== room) {
    lightField = new LightField(room);
  }
  lightField.compute(lights.map(raisedLight), area, frameCount);
  levelLayer = makeLayer(levelLayer, lightField.cols, lightField.rows);
  glowLayer = makeLayer(glowLayer, lightField.cols, lightField.rows);
  overlayLayer = makeLayer(overlayLayer, lightField.cols, lightField.rows);
  levelLayer.loadPixels();
  lightField.writeLevels(levelLayer.pixels);
  levelLayer.updatePixels();
  overlayLayer.loadPixels();
  lightField.writeOverlay(overlayLayer.pixels, OVERLAY_STRENGTH);
  overlayLayer.updatePixels();
  glowLayer.loadPixels();
  lightField.writeGlow(glowLayer.pixels, GLOW_STRENGTH);
  glowLayer.updatePixels();
  push();
  smooth(); // stretched up soft, so light fades instead of showing its cells
  blendMode(MULTIPLY);
  // with tall walls, the floor's light stops at the foot of the walls, which are lit by height
  const inset = wallPadding(room) > 0 ? room.tileSize : 0;
  const floorImage = (layer) => image(layer, room.x + inset, room.y + inset, room.width - 2 * inset,
    room.height - 2 * inset, inset / LIGHT_CELL, inset / LIGHT_CELL,
    layer.width - 2 * inset / LIGHT_CELL, layer.height - 2 * inset / LIGHT_CELL);
  floorImage(levelLayer);
  blendMode(OVERLAY);
  floorImage(overlayLayer);
  if (inset > 0) {
    blendMode(MULTIPLY);
    drawWallLighting(room, area, lights);
  }
  blendMode(ADD);
  floorImage(glowLayer);
  if (glow) {
    drawBloom(room, lights);
  }
  pop();
}

// Tall walls are 2 tiles deep on screen, and that depth is their height: the inner edge is the foot.
// Each cell of the wall band is lit as a point that far up the wall.
function drawWallLighting(room, area, lights) {
  const bounds = viewBounds(room);
  const ts = room.tileSize;
  const left = room.x + ts;
  const right = room.x + room.width - ts;
  const top = room.y + ts;
  const bottom = room.y + room.height - ts;
  wallLayer = makeLayer(wallLayer, bounds.width / LIGHT_CELL, bounds.height / LIGHT_CELL);
  wallLayer.loadPixels();
  const px = wallLayer.pixels;
  for (let row = 0, i = 0; row < wallLayer.height; row++) {
    const y = bounds.y + (row + 0.5) * LIGHT_CELL;
    for (let col = 0; col < wallLayer.width; col++, i += 4) {
      const x = bounds.x + (col + 0.5) * LIGHT_CELL;
      const h = Math.max(left - x, x - right, top - y, y - bottom);
      const level = h <= 0 ? [1, 1, 1] // floor: leave it as it is
        : wallLightLevel(lights, area, Math.min(right, Math.max(left, x)),
          Math.min(bottom, Math.max(top, y)), h, frameCount);
      px[i] = level[0] * 255;
      px[i + 1] = level[1] * 255;
      px[i + 2] = level[2] * 255;
      px[i + 3] = 255;
    }
  }
  wallLayer.updatePixels();
  image(wallLayer, bounds.x, bounds.y, bounds.width, bounds.height);
}

// A soft halo around each bright light, kept inside the room. A gradient fades smoothly, where
// stacked circles would show their rims.
function drawBloom(room, lights) {
  beginClip();
  const b = viewBounds(room);
  rect(b.x, b.y, b.width, b.height);
  endClip();
  noStroke();
  const ctx = drawingContext;
  for (const light of lights) {
    if (!light.glow) {
      continue;
    }
    const alpha = Math.min(1, light.intensity) * 0.35;
    const color = light.color[0] + "," + light.color[1] + "," + light.color[2];
    const y = light.y - (light.z && light.z !== TORCH_HEIGHT ? light.z : 0); // rises with what glows
    const halo = ctx.createRadialGradient(light.x, y, 0, light.x, y, light.r * 0.55);
    halo.addColorStop(0, "rgba(" + color + "," + alpha + ")");
    halo.addColorStop(1, "rgba(" + color + ",0)");
    ctx.fillStyle = halo;
    ctx.fillRect(light.x - light.r, y - light.r, light.r * 2, light.r * 2);
  }
}

// The old look: flat darkness with a soft hole around each light. No walls in the way.
function drawSimpleLighting(room, area, lights) {
  simpleLayer = makeLayer(simpleLayer, room.width, room.height);
  const g = simpleLayer;
  g.clear();
  g.noStroke();
  g.fill(...area.shade, area.darkness);
  g.rect(0, 0, room.width, room.height);
  g.erase(255 / SIMPLE_STEPS + 12, 0);
  for (const light of lights) {
    for (let i = 0; i < SIMPLE_STEPS; i++) {
      g.circle(light.x - room.x, light.y - room.y, 2 * light.r * 0.8 * (1 - i / SIMPLE_STEPS));
    }
  }
  g.noErase();
  image(g, room.x, room.y);
  const pad = wallPadding(room);
  if (pad > 0) {
    noStroke();
    fill(...area.shade, area.darkness);
    rect(room.x - pad, room.y - pad, room.width + 2 * pad, pad);
    rect(room.x - pad, room.y + room.height, room.width + 2 * pad, pad);
    rect(room.x - pad, room.y, pad, room.height);
    rect(room.x + room.width, room.y, pad, room.height);
  }
}
