// Shared item sprite rendering for world drops, inventory slots, and dragged items.
// Replace this placeholder implementation when real item sprites are available.

const ITEM_SPRITE_COLORS = {
  weapon: [220, 80, 70],
  armor: [80, 150, 230],
  consumable: [80, 210, 110],
  gold: [245, 195, 45]
};

const itemSprites = {};
const keyIcons = {}; // color -> picture of that key, cut from the chest sheet by loadChestSprite (loot-view.js)

async function loadItemSprites() {
  // One row for each juice, three shine frames across (only the first is used so far). The Lite and Dark
  // juices are the third and fourth rows, for when those items exist.
  const healingSheet = await loadImageFile("assets/item/Healing Items.png");
  itemSprites.heartBerryJuice = healingSheet.get(0, 0, 16, 16);
  itemSprites.largeHeartBerryJuice = healingSheet.get(0, 16, 16, 16);
  const healthUpSheet = await loadImageFile("assets/item/Health Up Items.png");
  itemSprites.heartBerry = healthUpSheet.get(0, 0, 16, 16);
  itemSprites.smallHeartBerry = healthUpSheet.get(0, 16, 16, 16);
}

function itemSpriteImage(item) {
  if (item instanceof Weapon && item.art !== null && weaponIcons[item.art]) {
    return weaponIcons[item.art]; // weapons with their own icon (see weapon-art.js)
  }
  if (item instanceof Key && keyIcons[item.color]) {
    return keyIcons[item.color];
  }
  if (item instanceof HeartBerry) {
    return item.small ? itemSprites.smallHeartBerry : itemSprites.heartBerry;
  }
  if (item instanceof Gold) {
    return goldIconImage(); // the coin from the money sheet (money-art.js)
  }
  if (item instanceof Consumable) {
    if (item.id === "normal-potion") {
      return itemSprites.largeHeartBerryJuice;
    }
    return itemSprites.heartBerryJuice;
  }
  return null;
}

function itemSpriteColor(item) {
  if (item instanceof Weapon) {
    return ITEM_SPRITE_COLORS.weapon;
  }
  if (item instanceof Armor) {
    return ITEM_SPRITE_COLORS.armor;
  }
  if (item instanceof Consumable) {
    return ITEM_SPRITE_COLORS.consumable;
  }
  return ITEM_SPRITE_COLORS.gold;
}

// The picture's size on its sheet, or null for an item with no picture.
function itemSpriteFrame(item) {
  const sprite = itemSpriteImage(item);
  if (sprite === null) {
    return null;
  }
  const art = item instanceof Weapon ? WEAPON_ART[item.art] : null;
  return art && art.iconFrame ? art.iconFrame : { frameW: sprite.width, frameH: sprite.height };
}

// The whole number of times a picture is enlarged to go in a box: maxScale, or less when it would
// not fit. Never below 1, so a picture is never shrunk (a big one reaches past a small box).
function itemSpriteScale(frame, size, maxScale) {
  let scale = maxScale;
  while (scale > 1 && Math.max(frame.frameW, frame.frameH) * scale > size) {
    scale--;
  }
  return scale;
}

// Draws the item's picture centered in the box at (x, y), size wide and high. maxScale is 1 in the
// world, which run-view.js already zooms, and WORLD_ZOOM on the screens, so both look the same.
function drawItemSprite(item, x, y, size, maxScale = WORLD_ZOOM) {
  const frame = itemSpriteFrame(item);
  if (frame !== null) {
    const scale = itemSpriteScale(frame, size, maxScale);
    const drawWidth = frame.frameW * scale;
    const drawHeight = frame.frameH * scale;
    const drawX = Math.round(x + (size - drawWidth) / 2);
    const drawY = Math.round(y + (size - drawHeight) / 2);
    image(itemSpriteImage(item), drawX, drawY, drawWidth, drawHeight, 0, 0, frame.frameW, frame.frameH);
    return;
  }

  push();
  fill(...itemSpriteColor(item));
  stroke(255, 255, 255, 150);
  strokeWeight(1);
  rect(x, y, size, size);
  pop();
}
