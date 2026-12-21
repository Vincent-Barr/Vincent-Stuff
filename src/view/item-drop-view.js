// Item-drop placement and shadow. The item itself is rendered by item-view.js.

function drawItemDrop(drop) {
  if (drop instanceof MoneyDrop) {
    drawMoneyDrop(drop); // coins, ingots and gems have their own sizes and spin
    return;
  }
  const drawY = drop.y - drop.z; // z lifts it off the floor, the shadow stays down
  noStroke();
  fill(0, 0, 0, 80);
  rect(drop.x + 1, drop.y + drop.size, drop.size - 2, 3);
  // At its own size, standing on the bottom of the drop's pickup box.
  const frame = itemSpriteFrame(drop.item);
  const height = frame === null ? drop.size : frame.frameH;
  const width = frame === null ? drop.size : frame.frameW;
  drawItemSprite(drop.item, drop.x, drawY - (height - drop.size) / 2, drop.size, 1);
  drawItemGlint(drop.glintSize, Math.round(drop.x + (drop.size + width) / 2) - 4,
    Math.round(drawY + drop.size - height) + 3);
}

// A four-pointed white sparkle centered on the pixel (x, y). Nothing for a size of 0.
function drawItemGlint(size, x, y) {
  if (!size) {
    return;
  }
  noStroke();
  fill(255);
  rect(x - size, y, size * 2 + 1, 1);
  rect(x, y - size, 1, size * 2 + 1);
}
