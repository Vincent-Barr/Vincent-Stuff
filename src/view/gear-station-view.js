// Drawing code for the weapon and gear station screen. Reads GearStationMenu and the player, never
// changes them. Load after shop-view.js, whose panel and row sizes it shares.

function drawGearStationMenu(menu, player) {
  if (!menu || !menu.isActive()) {
    return;
  }
  const { x, y, w, h } = SHOP_PANEL;
  const rows = menu.getRows(player);
  const thrills = player.xp;

  push();
  noStroke();
  fill(0, 0, 0, 190);
  rect(0, 0, width, height);

  fill(0);
  stroke(255);
  strokeWeight(1);
  rect(x, y, w, h);
  noStroke();

  fill(255, 190, 110);
  textStyle(BOLD);
  textAlign(LEFT, TOP);
  textSize(34);
  text(menu.getSpeakerName() + "'s Workbench", x + 30, y + 22);
  textStyle(NORMAL);

  fill(255);
  textAlign(RIGHT, TOP);
  textSize(24);
  text("Thrills: " + thrills, x + w - 30, y + 28);

  stroke(100, 110, 140, 180);
  strokeWeight(1);
  line(x + 30, y + 98, x + w - 30, y + 98);
  noStroke();

  if (rows.length === 0) {
    fill(160);
    textAlign(LEFT, TOP);
    textSize(20);
    text("You have no weapons or gear I can improve.", x + 30, y + 120);
  } else {
    const highlighted = Math.min(menu.index, rows.length - 1);
    drawGearStationRows(rows, highlighted, thrills, x + 30, y + 112);
    drawGearStationDetails(rows[highlighted], thrills, x + 510, y + 112);
  }

  fill(255, 235, 120);
  textAlign(LEFT, CENTER);
  textSize(20);
  text(menu.message, x + 30, y + h - 66);

  fill(180, 200, 230);
  textSize(16);
  text("[W/S] Choose     [Space] Buy     [Esc] Leave", x + 30, y + h - 28);
  pop();
}

// The upgrades, each under the item it would go on, scrolled like the shop's list.
function drawGearStationRows(rows, highlighted, thrills, x, y) {
  const listWidth = 450;
  const first = Math.max(0, Math.min(highlighted - Math.floor(SHOP_VISIBLE_ROWS / 2), rows.length - SHOP_VISIBLE_ROWS));
  for (let n = 0; n < SHOP_VISIBLE_ROWS && first + n < rows.length; n++) {
    const i = first + n;
    const row = rows[i];
    const rowY = y + n * SHOP_ROW_HEIGHT;
    if (i === highlighted) {
      fill(40, 44, 70);
      stroke(255, 190, 110);
      strokeWeight(2);
      rect(x, rowY, listWidth, SHOP_ROW_HEIGHT - 6, 4);
      noStroke();
    }
    fill(255);
    textAlign(LEFT, CENTER);
    textSize(20);
    text(row.itemName, x + 16, rowY + (SHOP_ROW_HEIGHT - 6) / 2 - 8);
    fill(160);
    textSize(14);
    text(row.name + "  ·  " + row.where, x + 16, rowY + (SHOP_ROW_HEIGHT - 6) / 2 + 12);
    textAlign(RIGHT, CENTER);
    textSize(20);
    if (row.owned) {
      fill(150);
      text("OWNED", x + listWidth - 14, rowY + (SHOP_ROW_HEIGHT - 6) / 2);
    } else {
      fill(thrills >= row.cost ? color(120, 220, 140) : color(220, 90, 90)); // red when too dear
      text(row.cost + " Thrills", x + listWidth - 14, rowY + (SHOP_ROW_HEIGHT - 6) / 2);
    }
  }
  if (rows.length > SHOP_VISIBLE_ROWS) {
    fill(160);
    textAlign(LEFT, TOP);
    textSize(14);
    text((highlighted + 1) + " / " + rows.length, x, y + SHOP_VISIBLE_ROWS * SHOP_ROW_HEIGHT + 4);
  }
}

// The highlighted upgrade: what it does and what it would go on.
function drawGearStationDetails(row, thrills, x, y) {
  fill(255);
  textAlign(LEFT, TOP);
  textStyle(BOLD);
  textSize(26);
  text(row.name, x, y + 4);
  textStyle(NORMAL);
  fill(190, 200, 225);
  textSize(18);
  text("for " + row.itemName + " (" + row.where.toLowerCase() + ")", x, y + 40);
  fill(120, 220, 140);
  textSize(20);
  text(row.description, x, y + 78, 380, 140);
  fill(235);
  textSize(18);
  if (row.owned) {
    fill(160);
    text("It has this one.", x, y + 230);
  } else {
    text("Costs " + row.cost + " Thrills. You have " + thrills + ".", x, y + 230);
  }
}
