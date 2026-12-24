// Prize boxes: they hover too high for a normal jump (16 pixels). A higher one, such as with the
// Spring Legs upgrade, bumps them from below and tosses out gold. No p5 drawing calls.
// Load after money.js.

const PRIZE_BOX_REACH = 20; // how high (z) the player must get to bump a box
const PRIZE_BOX_GOLD = 50;

class PrizeBox {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.size = TILE_SIZE;
    this.z = PRIZE_BOX_REACH;
    this.used = false;
  }

  // Returns true on the frame the player bumps it.
  bump(player, room, rng = Math.random) {
    const center = player.getCenter();
    const under = center.x >= this.x && center.x < this.x + this.size
      && center.y >= this.y && center.y < this.y + this.size;
    if (this.used || !under || player.z < this.z) {
      return false;
    }
    this.used = true;
    player.vz = Math.min(player.vz, 0); // the bump stops the climb
    room.items.push(...tossMoney(makeChange(PRIZE_BOX_GOLD),
      this.x + this.size / 2, this.y + this.size / 2, rng, this.z + player.height));
    return true;
  }
}
