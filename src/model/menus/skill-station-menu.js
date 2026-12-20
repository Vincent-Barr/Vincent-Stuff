// The state of the skill station screen: whether it is open, whose it is, which upgrade is highlighted
// and what the station last said. Like ShopMenu, for a SkillStation. No p5 drawing calls, so Jasmine can
// test it without a canvas. Load after skill-station.js. The sketch opens it when a conversation with
// a skill station ends.

// What the station says after the player tries to buy an upgrade, from the result of SkillStation.buy.
function skillStationResultMessage(result) {
  const name = isSkillUpgradeId(result.id) ? SKILL_UPGRADES[result.id].name : "That";
  if (result.success) {
    return name + " is yours.";
  }
  if (result.reason === "xp") {
    return "Not enough Thrills. " + name + " costs " + result.cost + ".";
  }
  if (result.reason === "owned") {
    return "You have " + name + " already.";
  }
  if (result.reason === "skill") {
    return "You have not learned that skill yet.";
  }
  return "I cannot teach that.";
}

class SkillStationMenu {
  constructor() {
    this.active = false;
    this.station = null;
    this.index = 0; // which upgrade is highlighted
    this.message = "";
  }

  isActive() {
    return this.active;
  }

  // Opens the screen of a skill station. Returns false for anyone else.
  open(station) {
    if (!(station instanceof SkillStation)) {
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

  // The rows on show: see SkillStation.getRows.
  getRows(player) {
    return this.active ? this.station.getRows(player) : [];
  }

  getHighlightedRow(player) {
    const rows = this.getRows(player);
    return rows.length === 0 ? null : rows[this.index];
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

  // Buys the highlighted upgrade. Returns the result of SkillStation.buy, and keeps its message to show.
  buyHighlighted(player) {
    const row = this.getHighlightedRow(player);
    if (row === null) {
      return { success: false, reason: "unknown", id: "", cost: 0 };
    }
    const result = this.station.buy(player, row.id);
    this.message = skillStationResultMessage(result);
    return result;
  }
}
