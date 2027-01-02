// Drawing code for the playermodel and class screens, which are picked with the keyboard: A and D
// or the arrows move the highlight, Enter or Space picks it and Esc goes back (menu-input.js). Reads
// the model, never changes it. The customization screen further down is keyboard only too.

let menuTint = MENU_TINT_WHITE.slice(); // the backdrop's colour right now, eased toward its target
let menuAccent = MENU_ACCENT.slice(); // the arrows, cards, dots and motes' colour right now, eased the same way

const MENU_CARD_GAP = 36;
const MENU_CARD_Y = 420; // center y of the cards
const MODEL_CARD = { w: 270, h: 340 };
const CLASS_CARD = { w: 300, h: 400 };
const MODEL_PREVIEW_SCALE = 6;
const CLASS_GRID_SCALE = 0.49;
const CLASS_GRID_Y = 428; // middle of the grid, clear of the title above and the key hints below

// What each element does to enemies, shown at the bottom of the class cards.
const CLASS_BLURBS = Object.freeze({
  Fire: "Burns enemies over time",
  Ice: "Slows enemies down",
  Mind: "Stuns enemies",
  Plant: "Effect not decided yet",
  Water: "Effect not decided yet",
  Plasma: "Effect not decided yet"
});

// What a full charge does for each wand, shown on the class cards.
const CHARGE_BLURB = {
  power: "Charge: a huge fireball",
  pierce: "Charge: a piercing spark",
  seek: "Charge: seeking rings",
  bloom: "Charge: a spinning flower",
  splash: "Charge: a puddle drop"
};

// Center x of the ith of count cards that are cardW wide, centered on the canvas.
function menuSlotCenterX(i, count, cardW) {
  const total = count * cardW + (count - 1) * MENU_CARD_GAP;
  return CANVAS_WIDTH / 2 - total / 2 + i * (cardW + MENU_CARD_GAP) + cardW / 2;
}

// A translucent window over the game's background, with little motes drifting upward in the accent
// colour. It is white on the playermodel screen and washes into the colour of the class that is
// highlighted on the class screen, easing there a little each frame. The accent colour used by
// everything else on the screen (arrows, cards, dots, title) eases to the class colour the same
// way, and is returned for the caller to pass on. highlightedClass is null on the playermodel screen.
function drawMenuBackdrop(highlightedClass) {
  menuTint = stepMenuTint(menuTint, getMenuTintTarget(highlightedClass));
  menuAccent = stepMenuTint(menuAccent, getMenuAccentTarget(highlightedClass));
  const accent = menuAccent.map(Math.round);
  const [r, g, b] = menuTint.map(Math.round);
  push();
  const gradient = drawingContext.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, "rgba(" + r + ", " + g + ", " + b + ", 0.8)");
  gradient.addColorStop(1, "rgba(" + r + ", " + g + ", " + b + ", 0.92)");
  drawingContext.fillStyle = gradient;
  drawingContext.fillRect(0, 0, width, height);
  noStroke();
  for (let i = 0; i < 44; i++) {
    const speed = 0.25 + (i % 5) * 0.09;
    const x = ((i * 197) % width) + Math.sin(frameCount / 70 + i) * 14;
    const y = height - ((i * 131 + frameCount * speed) % (height + 20));
    fill(accent[0], accent[1], accent[2], 50 + (i % 4) * 25);
    rect(x, y, 2 + (i % 3), 2 + (i % 3));
  }
  pop();
  return accent;
}

// The game's name, a divider, the screen's instruction and three dots showing which of the three
// character creator steps this is (step 0, 1 or 2).
function drawMenuTitle(accent, instruction, step) {
  push();
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(84);
  fill(accent[0], accent[1], accent[2], 110);
  text("MAGE QUEST", width / 2 + 4, 99);
  fill(28, 24, 60);
  text("MAGE QUEST", width / 2, 94);
  stroke(accent[0], accent[1], accent[2], 170);
  strokeWeight(2);
  line(width / 2 - 230, 152, width / 2 - 18, 152);
  line(width / 2 + 18, 152, width / 2 + 230, 152);
  noStroke();
  fill(accent[0], accent[1], accent[2]);
  push();
  translate(width / 2, 152);
  rotate(QUARTER_PI);
  rect(-6, -6, 12, 12);
  pop();
  textStyle(NORMAL);
  textSize(30);
  fill(45, 40, 80);
  text(instruction, width / 2, 198);
  for (let i = 0; i < 3 && step >= 0; i++) { // no dots outside the character creator
    if (i === step) {
      fill(accent[0], accent[1], accent[2]);
      circle(width / 2 + (i - 1) * 28, 236, 13);
    } else {
      fill(140, 140, 175);
      circle(width / 2 + (i - 1) * 28, 236, 8);
    }
  }
  pop();
}

// Starts drawing a card centered at (cx, cy): saves the drawing state, moves the origin to the
// card's middle (a selected card is drawn a little bigger, and pulses) and draws the card. Draw its
// contents with (0, 0) as the middle, then call endMenuCard().
function beginMenuCard(cx, cy, w, h, accent, selected) {
  const pulse = 0.5 + 0.5 * Math.sin(frameCount / 14);
  push();
  translate(cx, cy);
  if (selected) {
    scale(1.07 + 0.015 * pulse);
    drawingContext.shadowBlur = 30 + 16 * pulse;
    drawingContext.shadowColor = "rgb(" + accent.join(",") + ")";
  }
  noStroke();
  const base = getCardFill(menuAccent, selected); // takes on the colour of the class being hovered
  fill(base[0], base[1], base[2], selected ? 245 : 215);
  rect(-w / 2, -h / 2, w, h, 18);
  drawingContext.shadowBlur = 0;
  noFill();
  stroke(accent[0], accent[1], accent[2], selected ? 255 : 90);
  strokeWeight(selected ? 3 : 2);
  rect(-w / 2, -h / 2, w, h, 18);
  noStroke();
  fill(accent[0], accent[1], accent[2], selected ? 255 : 100);
  rect(-w / 2 + 22, -h / 2, w - 44, 7, 0, 0, 7, 7);
}

function endMenuCard() {
  pop();
}

// A keyboard key cap with a label in it, centered at (x, y).
function drawKeyCap(label, x, y, w) {
  push();
  stroke(170, 170, 210);
  strokeWeight(2);
  fill(44, 44, 78);
  rect(x - w / 2, y - 18, w, 36, 8);
  noStroke();
  fill(255);
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(20);
  text(label, x, y + 1);
  pop();
}

// The key hints along the bottom, and arrows at the sides that nudge toward the other choices.
function drawMenuHints(accent) {
  push();
  const y = 664;
  drawKeyCap("A", width / 2 - 250, y, 40);
  drawKeyCap("D", width / 2 - 202, y, 40);
  noStroke();
  fill(45, 40, 80);
  textAlign(LEFT, CENTER);
  textSize(22);
  text("Choose", width / 2 - 170, y + 1);
  drawKeyCap("Enter", width / 2 + 60, y, 84);
  text("Confirm", width / 2 + 116, y + 1);
  drawKeyCap("Esc", width / 2 + 240, y, 60);
  text("Back", width / 2 + 278, y + 1);
  const nudge = Math.sin(frameCount / 10) * 5;
  fill(accent[0], accent[1], accent[2], 230);
  triangle(90 - nudge, MENU_CARD_Y, 118 - nudge, MENU_CARD_Y - 22, 118 - nudge, MENU_CARD_Y + 22);
  triangle(width - 90 + nudge, MENU_CARD_Y, width - 118 + nudge, MENU_CARD_Y - 22,
    width - 118 + nudge, MENU_CARD_Y + 22);
  pop();
}

function drawModelMenu(game) {
  const accent = drawMenuBackdrop(null);
  drawMenuTitle(accent, "Choose your playermodel", 0);
  const count = PLAYER_MODEL_NAMES.length;
  PLAYER_MODEL_NAMES.forEach((name, i) => {
    const selected = i === game.menuIndex;
    const { w, h } = MODEL_CARD;
    beginMenuCard(menuSlotCenterX(i, count, w), MENU_CARD_Y, w, h, accent, selected);
    // Each model stands facing down, feet on one shared line, and bobs a little when selected.
    const model = PLAYER_ART[name];
    const spriteW = model.spriteW * MODEL_PREVIEW_SCALE;
    const spriteH = model.spriteH * MODEL_PREVIEW_SCALE;
    const feet = h / 2 - 90;
    const bob = selected ? Math.sin(frameCount / 10) * 3 : 0;
    fill(0, 0, 0, 90);
    ellipse(0, feet + 4, 92, 14);
    drawPlayerSprite(name, game.appearance, 0, 0, -spriteW / 2, feet - spriteH - bob, spriteW, spriteH,
      selected ? 255 : 150);
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(30);
    fill(255, 255, 255, selected ? 255 : 160);
    text(name.toUpperCase(), 0, h / 2 - 46);
    endMenuCard();
  });
  drawMenuHints(accent);
}

// A class card's weapon rows: the starting wand with what charging it does, and the sword.
function drawClassWeapons(mageClass, accent, selected) {
  const wand = WEAPON_DEFS[STARTING_RANGED_WEAPON[mageClass]].options;
  const sword = WEAPON_DEFS[STARTING_MELEE_WEAPON].options;
  const alpha = selected ? 255 : 160;
  textAlign(LEFT, CENTER);
  textStyle(BOLD);
  textSize(13);
  fill(150, 150, 190, alpha);
  text("STARTING WEAPONS", -112, 28);
  const rows = [
    { art: wand.art, name: wand.name, note: wand.charge ? CHARGE_BLURB[wand.charge.effect] : "Hold: rapid needles", y: 80 },
    { art: sword.art, name: sword.name, note: "Hold after a swing to spin", y: 144 }
  ];
  for (const row of rows) {
    if (weaponIcons[row.art]) {
      tint(255, alpha);
      image(weaponIcons[row.art], -116, row.y - 16, 32, 32);
      noTint();
    }
    textStyle(BOLD);
    textSize(20);
    fill(255, 255, 255, alpha);
    text(row.name, -66, row.y - 10);
    textStyle(NORMAL);
    textSize(14);
    fill(accent[0], accent[1], accent[2], alpha);
    text(row.note, -66, row.y + 12);
  }
}

function drawClassMenu(game) {
  const highlighted = game.getHighlightedChoice();
  const accentOfHighlighted = drawMenuBackdrop(highlighted); // eased toward the hovered class's colour
  drawMenuTitle(accentOfHighlighted, "Choose your class", 1);
  const count = MAGE_CLASSES.length;
  MAGE_CLASSES.forEach((mageClass, i) => {
    const selected = mageClass === highlighted;
    const accent = CLASS_COLORS[mageClass];
    const { w, h } = CLASS_CARD;
    // two rows of three, each card shrunk to fit
    push();
    translate(menuSlotCenterX(i % 3, 3, w * CLASS_GRID_SCALE), CLASS_GRID_Y + (i < 3 ? -1 : 1) * (h * CLASS_GRID_SCALE / 2 + 7));
    scale(CLASS_GRID_SCALE);
    beginMenuCard(0, 0, w, h, accent, selected);
    // The class's starting wand, big, bobbing when selected, over a glow in the class colour.
    const wand = WEAPON_DEFS[STARTING_RANGED_WEAPON[mageClass]].options;
    const bob = selected ? Math.sin(frameCount / 10) * 4 : 0;
    noStroke();
    fill(accent[0], accent[1], accent[2], selected ? 70 : 30);
    ellipse(0, -h / 2 + 106, 128, 128);
    if (weaponIcons[wand.art]) {
      tint(255, selected ? 255 : 150);
      image(weaponIcons[wand.art], -48, -h / 2 + 58 + bob, 96, 96);
      noTint();
    }
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(38);
    fill(accent[0], accent[1], accent[2], selected ? 255 : 170);
    text(mageClass.toUpperCase(), 0, -50);
    textSize(16);
    fill(190, 190, 220, selected ? 255 : 140);
    text("M A G E", 0, -18);
    stroke(accent[0], accent[1], accent[2], selected ? 160 : 70);
    strokeWeight(1);
    line(-w / 2 + 30, 6, w / 2 - 30, 6);
    noStroke();
    drawClassWeapons(mageClass, accent, selected);
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(15);
    fill(255, 255, 255, selected ? 255 : 160);
    text(CLASS_BLURBS[mageClass] || "", 0, 182);
    endMenuCard();
    pop();
  });
  drawMenuHints(accentOfHighlighted);
}

// ---- the file select screen

function drawFileCard(index, summary, accent, selected, erasing) {
  const { w, h } = CLASS_CARD;
  const { save, profile } = summary;
  beginMenuCard(menuSlotCenterX(index, FILE_COUNT, w), MENU_CARD_Y, w, h, accent, selected);
  const alpha = selected ? 255 : 160;
  const line = (words, y, size, color = [255, 255, 255]) => {
    textSize(size);
    fill(color[0], color[1], color[2], alpha);
    text(words, 0, y);
  };
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  line("FILE " + (index + 1), -h / 2 + 38, 24);
  if (save === null) {
    line("+", -40, 96, accent);
    line("NEW GAME", 50, 30);
  } else {
    const { modelName, mageClass, appearance, health } = save.player;
    const model = PLAYER_ART[modelName];
    const spriteW = model.spriteW * 5;
    const spriteH = model.spriteH * 5;
    const bob = selected ? Math.sin(frameCount / 10) * 3 : 0;
    fill(0, 0, 0, 90);
    ellipse(0, 24, 80, 12);
    drawPlayerSprite(modelName, makeAppearance(appearance), 0, 0, -spriteW / 2, 20 - spriteH - bob,
      spriteW, spriteH, alpha);
    line(mageClass.toUpperCase() + " MAGE", 58, 28, accent);
    const hearts = Math.min(MAX_HEARTS, BASE_HEALTH / HEART_HEALTH + profile.bonusHearts);
    textStyle(NORMAL);
    // "autumn-hollow" style names -> "Autumn Hollow"
    const area = String(OVERWORLD_TEMPLATES[save.stage].name || "Overworld " + (save.stage + 1));
    line(area.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()), 92, 18);
    line("Hearts: " + health / HEART_HEALTH + " / " + hearts, 120, 17);
    line("Gold: " + save.gold + "    Thrills: " + (save.progress?.xp ?? profile.xp), 145, 17);
  }
  textStyle(NORMAL);
  if (profile.wins > 0) {
    line("Beaten " + profile.wins + (profile.wins === 1 ? " time" : " times"), 172, 15, accent);
  }
  if (erasing) {
    fill(60, 8, 16, 240);
    rect(-w / 2 + 12, -60, w - 24, 120, 10);
    textStyle(BOLD);
    fill(255);
    textSize(24);
    text("Erase File " + (index + 1) + "?", 0, -24);
    textStyle(NORMAL);
    textSize(17);
    text("X: erase for good\nany other key: keep", 0, 22);
  }
  endMenuCard();
}

function drawFileSelect(game, summaries, erasing) {
  const current = summaries[game.menuIndex];
  const accent = drawMenuBackdrop(current && current.save ? current.save.player.mageClass : null);
  drawMenuTitle(accent, "Choose a file", -1);
  summaries.forEach((summary, i) => {
    const selected = i === game.menuIndex;
    const color = summary.save ? CLASS_COLORS[summary.save.player.mageClass] : MENU_ACCENT;
    drawFileCard(i, summary, color, selected, selected && erasing);
  });
  push();
  const y = 664;
  noStroke();
  let x = width / 2 - 330;
  for (const [key, label, w] of [["A", "", 40], ["D", "Choose", 40], ["Enter", "Play", 84], ["X", "Erase", 40], ["Esc", "Back", 60]]) {
    drawKeyCap(key, x + w / 2, y, w);
    x += w + 8;
    noStroke();
    fill(45, 40, 80);
    textAlign(LEFT, CENTER);
    textSize(22);
    text(label, x, y + 1);
    x += label === "" ? 0 : textWidth(label) + 36;
  }
  pop();
}

// The character creator: the player on the left, a tab for each part of the look in the middle and
// the palette grid on the right (see customize-input.js).
const CUSTOMIZE_PREVIEW_SCALE = 8;
const CUSTOMIZE_CARD = { x: 300, y: 450, w: 380, h: 390 };
// The key hints along the bottom of the character creator, for typing a hex code or not.
function drawCustomizeHints(typing) {
  push();
  const y = 690;
  noStroke();
  fill(45, 40, 80);
  textAlign(LEFT, CENTER);
  textSize(22);
  if (typing) {
    drawKeyCap("0-9  A-F", width / 2 - 330, y, 120);
    text("Type", width / 2 - 262, y + 1);
    drawKeyCap("Backspace", width / 2 - 130, y, 124);
    text("Delete", width / 2 - 64, y + 1);
    drawKeyCap("Enter", width / 2 + 60, y, 84);
    text("Apply", width / 2 + 116, y + 1);
    drawKeyCap("Esc", width / 2 + 230, y, 60);
    text("Cancel", width / 2 + 268, y + 1);
  } else {
    const hints = [["Q", "E", "Part"], ["WASD", null, "Color"], ["H", null, "Hex code"], ["Enter", null, "Start"]];
    let x = width / 2 - 380;
    for (const [first, second, label] of hints) {
      const w = first.length > 1 ? 84 : 40;
      drawKeyCap(first, x + w / 2, y, w); // key caps are placed by their middle
      x += w + 8;
      if (second !== null) {
        drawKeyCap(second, x + 20, y, 40);
        x += 48;
      }
      noStroke();
      fill(45, 40, 80);
      textAlign(LEFT, CENTER);
      textSize(22);
      text(label, x, y + 1);
      x += textWidth(label) + 44;
    }
  }
  pop();
}

// A part's tab: its name, a chip of its color and the hex code, or the digits being typed with a
// blinking caret.
function drawPartTab(game, part, index, accent) {
  const tabs = CUSTOMIZE_TABS;
  const selected = index === game.menuIndex;
  const typing = selected && game.isEnteringHex();
  beginMenuCard(tabs.x + tabs.w / 2, tabs.y + index * (tabs.h + tabs.gap) + tabs.h / 2,
    tabs.w, tabs.h, accent, selected);
  const color = (typing && game.getHexEntryColor()) || makeAppearance(game.appearance)[part];
  stroke(255);
  strokeWeight(2);
  fill(...hexToRgb(color));
  rect(-tabs.w / 2 + 18, -22, 44, 44, 6);
  noStroke();
  textAlign(LEFT, CENTER);
  textStyle(BOLD);
  textSize(22);
  fill(255, 255, 255, selected ? 255 : 170);
  text(part.toUpperCase(), -tabs.w / 2 + 78, -12);
  textStyle(NORMAL);
  textSize(17);
  const caret = Math.floor(frameCount / 24) % 2 === 0 ? "|" : " ";
  text(typing ? "#" + game.hexBuffer + caret : color, -tabs.w / 2 + 78, 15);
  endMenuCard();
}

// The palette grid, with a frame round the highlighted part's color.
function drawPaletteGrid(game) {
  const { x, y, cellW, cellH } = CUSTOMIZE_GRID;
  const cell = game.getPaletteCell();
  let chosen = null;
  push();
  noStroke();
  fill(10, 10, 24, 230);
  rect(x - 8, y - 8, NES_PALETTE_GRID[0].length * cellW + 16, NES_PALETTE_GRID.length * cellH + 16, 8);
  NES_PALETTE_GRID.forEach((colors, row) => {
    colors.forEach((hex, column) => {
      if (colors[column - 1] === hex) {
        return; // drawn with the cell to its left
      }
      const width = colors[column + 1] === hex ? cellW * 2 : cellW;
      const box = [x + column * cellW, y + row * cellH, width, cellH];
      fill(...hexToRgb(hex));
      rect(...box);
      const [c, r] = cell || [-1, -1];
      if (r === row && (c === column || (width > cellW && c === column + 1))) {
        chosen = box;
      }
    });
  });
  if (chosen !== null) {
    noFill();
    stroke(0);
    strokeWeight(6);
    rect(...chosen);
    stroke(255);
    strokeWeight(3);
    rect(...chosen);
  }
  pop();
}

function drawCustomizeMenu(game) {
  const accent = drawMenuBackdrop(game.selectedClass); // stays the colour of the class just chosen
  drawMenuTitle(accent, "Customize your " + game.selectedClass + " Mage", 2);

  // Preview card: the player standing and facing down, feet on the same line for both models.
  const card = CUSTOMIZE_CARD;
  beginMenuCard(card.x, card.y, card.w, card.h, accent, true);
  const model = PLAYER_ART[game.selectedModel];
  const w = model.spriteW * CUSTOMIZE_PREVIEW_SCALE;
  const h = model.spriteH * CUSTOMIZE_PREVIEW_SCALE;
  const feet = 120;
  const bob = Math.sin(frameCount / 12) * 2;
  noStroke();
  fill(accent[0], accent[1], accent[2], 60);
  ellipse(0, feet - 90, 250, 250);
  fill(0, 0, 0, 100);
  ellipse(0, feet + 4, 150, 18);
  drawPlayerSprite(game.selectedModel, game.appearance, 0, 0, -w / 2, feet - h - bob, w, h);
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(26);
  fill(accent[0], accent[1], accent[2]);
  text(game.selectedClass.toUpperCase() + " MAGE", 0, card.h / 2 - 38);
  endMenuCard();

  APPEARANCE_PARTS.forEach((part, index) => drawPartTab(game, part, index, accent));
  drawPaletteGrid(game);
  drawCustomizeHints(game.isEnteringHex());
}
