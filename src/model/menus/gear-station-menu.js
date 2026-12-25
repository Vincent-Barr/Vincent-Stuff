// The state of the weapon and gear station screen: whether it is open, whose it is, which upgrade is
// highlighted and what the station last said. Like SkillStationMenu, for a GearStation. No p5 drawing
// calls, so Jasmine can test it without a canvas. Load after npcs/stations.js. The sketch opens it when
// a conversation with a gear station ends.

// What the station says after the player tries to buy an upgrade, from the result of GearStation.buy.
function gearStationResultMessage(result) {
  const name = isItemUpgradeId(result.id) ? ITEM_UPGRADES[result.id].name : "That";
  if (result.success) {
    return result.itemName + " now has " + name + ".";
  }
  if (result.reason === "xp") {
    return "Not enough Thrills. " + name + " costs " + result.cost + ".";
  }
  if (result.reason === "owned") {
    return result.itemName + " has " + name + " already.";
  }
  if (result.reason === "item") {
    return "That cannot go on that.";
  }
  return "I cannot do that.";
}

class GearStationMenu {
  constructor() {
    this.active = false;
    this.station = null;
    this.index = 0; // which upgrade is highlighted
    this.message = "";
  }

  isActive() {
    return this.active;
  }

  // Opens the screen of a gear station. Returns false for anyone else.
  open(station) {
    if (!(station instanceof GearStation)) {
      return false;
    }
    this.active = true;
    this.station = station;
    this.index = 0;
    this.message = "";
    return true;
  }

  close() {
    this.active = false;
    this.station = null;
    this.index = 0;
    this.message = "";
  }

  getSpeakerName() {
    return this.active ? this.station.name : "";
  }

  // The rows on show: see GearStation.getRows.
  getRows(player) {
    return this.active ? this.station.getRows(player) : [];
  }

  getHighlightedRow(player) {
    const rows = this.getRows(player);
    return rows.length === 0 ? null : rows[Math.min(this.index, rows.length - 1)];
  }

  // Moves the highlight by step (-1 up, 1 down), wrapping round at the ends.
  moveCursor(step, player) {
    const count = this.getRows(player).length;
    if (count === 0) {
      return false;
    }
    this.index = (((this.index + step) % count) + count) % count;
    this.message = "";
    return true;
  }

  // Buys the highlighted upgrade. Returns the result of GearStation.buy, and keeps its message to show.
  buyHighlighted(player) {
    const row = this.getHighlightedRow(player);
    if (row === null) {
      return { success: false, reason: "unknown", id: "", cost: 0, itemName: "" };
    }
    const result = this.station.buy(player, row.item, row.id);
    this.message = gearStationResultMessage(result);
    return result;
  }
}
