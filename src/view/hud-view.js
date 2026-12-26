// The in-game HUD, drawn from assets/hud/HUD.png: element, hearts, gold and Thrills at the top
// left; skill, weapons and equip slots at the bottom left. Positions are in art pixels and the whole
// thing is drawn HUD_ZOOM times bigger. Load after the other views, before run-view.js.

const HUD_SHEET_PATH = "assets/hud/HUD.png";
const HUD_ZOOM = 2;
const HUD_HEARTS_PER_ROW = 5;
// Where each small item-count digit starts across its row of the sheet.
const HUD_SMALL_DIGITS = Object.freeze([0, 8, 16, 25, 34, 43, 52, 61, 70, 79]);

// The column of each element on the box and pedestal rows. 0 is the plain gray one.
const HUD_ELEMENT_COLUMNS = Object.freeze({ Fire: 1, Ice: 2, Mind: 3, Plant: 4, Water: 5, Plasma: 6 });
const HUD_SKILL_ICONS = Object.freeze({ dash: 0, drill: 1, basketball: 2, flash: 3, mend: 4 });
const HUD_SKILL_UPGRADES = Object.freeze({ drill: "elementDrill", flash: "elementFlash", mend: "elementMend" });
// Where each key picture is on the sheet: x, y, width.
const HUD_KEYS = Object.freeze({
  E: [0, 880, 16], F: [16, 880, 16], Q: [32, 880, 16], I: [48, 880, 16], R: [64, 880, 16],
  1: [0, 896, 16], 2: [16, 896, 16], 3: [32, 896, 16], Shift: [0, 912, 40], Tab: [0, 928, 32]
});
// The three equip bubbles: their picture, the middle of the round end, the key's corner, and the
// corner of a one-digit item count in the tail.
const HUD_ITEM_SLOTS = Object.freeze([
  { art: [0, 608, 48, 48], x: 128, y: 368, middle: [160, 384], key: [168, 384], count: [149, 390] },
  { art: [48, 624, 64, 32], x: 128, y: 408, middle: [176, 424], key: [184, 424], count: [162, 421] },
  { art: [112, 608, 48, 48], x: 128, y: 432, middle: [160, 464], key: [168, 464], count: [149, 452] }
]);

const HUD_SPARKLE_FRAMES = 30;
// The twinkles around a skill icon that has just recharged: x, y, and the frame each one starts.
const HUD_SPARKLES = Object.freeze([[36, 350, 0], [61, 347, 6], [58, 367, 12], [34, 366, 16], [49, 345, 18]]);

let hudSheet = null;
// What drawHudSkill saw last frame, to notice the moment a recharge ends.
let hudRecharge = { player: null, id: null, cooldown: 0, sparkle: 0 };

async function loadHudSheet() {
  hudSheet = await loadImageFile(HUD_SHEET_PATH);
}

// One entry for each heart, left to right: "full", "half" or "empty". Two health make a heart, and
// any sliver of health still shows as half a heart, so a living player never looks dead.
function hudHearts(health, maxHealth) {
  const halves = Math.ceil(Math.max(0, health));
  return Array.from({ length: Math.ceil(maxHealth / HEART_HEALTH) }, (_, i) => {
    const left = halves - i * HEART_HEALTH;
    return left >= HEART_HEALTH ? "full" : left > 0 ? "half" : "empty";
  });
}

// A counter's digits, padded with zeros to its width. It stops at all nines.
function hudDigits(value, width) {
  const most = 10 ** width - 1;
  return String(Math.min(most, Math.max(0, Math.floor(value)))).padStart(width, "0");
}

function hudPart(sx, sy, w, h, x, y) {
  image(hudSheet, x, y, w, h, sx, sy, w, h);
}

// The "x" and the digits, from the row of the sheet at sy.
function hudCounter(digits, sy, xAt, digitsAt, y) {
  hudPart(0, sy, 12, 12, xAt, y);
  for (let i = 0; i < digits.length; i++) {
    hudPart(12 + Number(digits[i]) * 12, sy, 12, 12, digitsAt + i * 12, y);
  }
}

// An item count in the small black digits. One digit sits at (x, y); more are added to its left,
// down the tail, so they never reach the item.
function hudItemCount(count, x, y) {
  const digits = String(count);
  for (let i = 0; i < digits.length; i++) {
    hudPart(HUD_SMALL_DIGITS[Number(digits[i])], 666, 4, 6, x - (digits.length - 1 - i) * 5, y);
  }
}

// Frames of sparkle left, given what was on screen last frame. It starts when the same skill of the
// same player goes from recharging to ready, so switching skills does not set it off.
function hudSparkleFrames(last, player, id, cooldown) {
  if (last.player !== player || last.id !== id || cooldown > 0) {
    return 0;
  }
  return last.cooldown > 0 ? HUD_SPARKLE_FRAMES : Math.max(0, last.sparkle - 1);
}

// How bright the skill icon is, 0 to 255: dark right after use, lighting up as it recharges.
function hudIconBrightness(cooldown, fullCooldown) {
  return cooldown > 0 ? Math.round(70 + 130 * (1 - cooldown / fullCooldown)) : 255;
}

// Small plus-shaped twinkles, each growing and then shrinking.
function drawHudSparkles(framesLeft) {
  const age = HUD_SPARKLE_FRAMES - framesLeft;
  noStroke();
  for (const [x, y, start] of HUD_SPARKLES) {
    const t = age - start;
    if (t < 0 || t >= 12) {
      continue;
    }
    const arm = t >= 4 && t < 8 ? 2 : 1;
    fill(255, 230, 80);
    rect(x - arm, y, arm * 2 + 1, 1);
    rect(x, y - arm, 1, arm * 2 + 1);
    fill(255);
    rect(x, y, 1, 1);
  }
}

// A key's picture, or a plain gray key with its name when the sheet has none (rebound keys).
function hudKey(name, x, y) {
  const art = HUD_KEYS[name];
  if (art) {
    hudPart(art[0], art[1], art[2], 16, x, y);
    return;
  }
  push();
  fill(121);
  stroke(0);
  strokeWeight(1);
  const w = Math.max(16, name.length * 6 + 4);
  rect(x + 0.5, y + 0.5, w - 1, 15);
  noStroke();
  fill(255);
  textSize(9);
  textAlign(CENTER, CENTER);
  text(name, x + w / 2, y + 8);
  pop();
}

function drawHudStatus(player) {
  const element = HUD_ELEMENT_COLUMNS[player.mageClass];
  if (element !== undefined) {
    hudPart(0, 144 + (element - 1) * 32, 32, 32, 16, 16);
  }
  const hearts = hudHearts(player.health, player.maxHealth);
  const heartRows = { full: 32, half: 48, empty: 64 };
  // one row sits level with the middle of the element; two rows share its height
  const top = hearts.length > HUD_HEARTS_PER_ROW ? 16 : 24;
  hearts.forEach((kind, i) => hudPart(0, heartRows[kind], 16, 16,
    48 + (i % HUD_HEARTS_PER_ROW) * 16, top + Math.floor(i / HUD_HEARTS_PER_ROW) * 16));

  hudPart(0, 352, 80, 16, 16, 48);
  hudCounter(hudDigits(player.inventory.gold, 5), 372, 20, 32, 50);

  const globe = 48 + HUD_HEARTS_PER_ROW * 16; // just past the widest row, so it never moves
  hudPart((Math.floor(frameCount / 15) % 4) * 64, 416, 64, 64, globe, 16);
  hudCounter(hudDigits(player.profile.xp, 4), 484, globe + 2, globe + 14, 42);
}

function drawHudSkill(player, keyNames) {
  const id = player.getEquippedSkill();
  if (id === null) {
    return;
  }
  const upgraded = player.hasSkillUpgrade(HUD_SKILL_UPGRADES[id]);
  const color = upgraded ? HUD_ELEMENT_COLUMNS[player.mageClass] || 0 : 0;
  hudPart(color * 32, 776, 32, 24, 32, 360);
  const cooldown = player.getSkillCooldown(id);
  const brightness = hudIconBrightness(cooldown, SKILL_DEFS[id].cooldown);
  push();
  tint(brightness);
  hudPart(HUD_SKILL_ICONS[id] * 32, 800, 32, 32, 32, 344);
  pop();
  const sparkle = hudSparkleFrames(hudRecharge, player, id, cooldown);
  hudRecharge = { player, id, cooldown, sparkle };
  if (sparkle > 0) {
    drawHudSparkles(sparkle);
  }
  const known = player.profile.unlockedSkills.filter((skillId) => SKILL_DEFS[skillId] !== undefined);
  if (known.length > 1) {
    const frame = (Math.floor(frameCount / 12) % 3) * 16;
    hudPart(frame, 832, 16, 16, 16, 368);
    hudPart(frame, 848, 16, 16, 64, 368);
    hudKey(keyNames.switchSkill, 80, 368);
  }
  hudKey(keyNames.skill, 40, 376);
}

function drawHudWeapons(player) {
  getWeaponHudSlots(player).forEach(({ item, active }, i) => {
    const x = 16 + i * 32;
    hudPart((item && HUD_ELEMENT_COLUMNS[item.element] || 0) * 32, 688, 32, 48, x, 400);
    if (item !== null) {
      drawItemSprite(item, x, 408, 32, 1);
    }
    if (active) {
      hudPart(0, 736, 16, 8, x + 8, 448);
    }
  });
  hudKey(bindings.getKeyName("switchWeapon"), 40, 440);
}

function drawHudItems(inventory) {
  hudPart(0, 576, 32, 32, 96, 400);
  hudKey(bindings.getKeyName("inventory"), 104, 424);
  quickSlots(inventory).forEach((id, i) => {
    const slot = HUD_ITEM_SLOTS[i];
    hudPart(...slot.art, slot.x, slot.y);
    const found = id ? inventory.findById(id)[0] : null;
    if (found) {
      const [mx, my] = slot.middle;
      const glass = found.item instanceof Glass ? found.item : null;
      drawItemSprite(found.item, mx - 8, my - 8, 16, 1);
      hudItemCount(glass ? glass.count : inventory.quantityOf(id), ...slot.count);
    }
    hudKey(bindings.getKeyName("item" + (i + 1)), ...slot.key);
  });
}

// Draws the whole HUD. keyNames are the skill keys (see getSkillKeyNames).
function drawHud(player, keyNames) {
  if (hudSheet === null) {
    return;
  }
  push();
  scale(HUD_ZOOM);
  drawHudStatus(player);
  translate(0, CANVAS_HEIGHT / HUD_ZOOM - 480); // the mockup is 480 tall, the screen 360 art pixels
  drawHudSkill(player, keyNames);
  drawHudWeapons(player);
  drawHudItems(player.inventory);
  pop();
}
