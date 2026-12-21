// A collectible item stack placed in the game world.

const ITEM_DROP_SIZE = 12;
const ITEM_GLINT_INTERVAL = 120; // frames from one glint to the next
const ITEM_GLINT_FRAMES = 18; // how long a glint lasts

class ItemDrop {
  constructor(x, y, item, quantity = 1) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new TypeError("item drop coordinates must be finite numbers");
    }
    const stack = new ItemStack(item, quantity);
    this.x = x;
    this.y = y;
    this.item = stack.item;
    this.quantity = stack.quantity;
    this.size = ITEM_DROP_SIZE;
    this.z = 0; // pixels above the floor, and how tall it is (see height.js)
    this.vz = 0; // upward speed while it falls, in pixels per frame
    this.height = ITEM_DROP_SIZE;
    this.age = 0;
  }

  update() {
    this.age++;
  }

  // How long the arms of the sparkle on this item are right now, in pixels: 0 most of the time, then
  // 1, 2, 1. Where it lies shifts the timing, so items side by side do not glint together.
  get glintSize() {
    const phase = Math.floor(Math.abs(this.x * 7 + this.y * 3));
    const time = (this.age + phase) % ITEM_GLINT_INTERVAL;
    if (time >= ITEM_GLINT_FRAMES) {
      return 0;
    }
    return [1, 2, 1][Math.floor(time / (ITEM_GLINT_FRAMES / 3))];
  }

  getBounds() {
    return { x: this.x, y: this.y, w: this.size, h: this.size };
  }
}
