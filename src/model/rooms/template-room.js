// Pre-made rooms: a real room built from a template. What the characters mean is in room-chars.js, how a
// drawing is parsed in room-template-parse.js and how it is checked in room-template-validation.js; the drawings
// themselves are in room-templates.js. No p5 drawing calls, so Jasmine can test it without a canvas.
// Load after room.js, enemy-types.js and the room-* files above.

// A room built from a template. Enemies appear the first time the player walks in.
// Every drawn door starts as wall; openDoor turns one into a way through.
class TemplateRoom extends Room {
  constructor(x, y, template) {
    super(x, y, template.cols * TILE_SIZE, template.rows * TILE_SIZE);
    this.template = template;
    this.traps = (template.traps || []).map((trap) =>
      makeTrap(trap.kind, trap.tiles.map((tile) => ({ ...tile })), trap.offset));
    this.shrine = template.shrine
      ? makeShrine(this, template.shrine.col, template.shrine.row, template.shrine.kind)
      : null;
    this.doors = template.doors;
    this.wallSpikes = template.wallSpikes || [];
    this.overworldExit = template.overworldExit; // null unless this is a start room
    this.onwardDoor = template.onwardDoor; // null unless this is a boss room with a > door
    // A decal's place within its tile comes from the tile, so it looks the same every time.
    const decor = template.decor || [];
    this.torches = decor.filter((d) => d.type === "torch").map(({ col, row }) => ({ col, row }));
    this.decals = decor.filter((d) => d.type !== "torch").map(({ type, col, row }) => ({
      col, row, kind: type,
      dx: ((col * 7 + row * 3) % 10) / 10, dy: ((col * 3 + row * 7) % 10) / 10, flip: (col + row) % 2 === 1
    }));
    this.fountains = (template.fountains || []).map(({ col, row, drink }) => ({
      drink, x: x + (col + 0.5) * this.tileSize, y: y + (row + 0.5) * this.tileSize
    }));
    this.spawned = false;
    this.berriesPlaced = false;
    this.tileGrid = [];
    this.generateLayout();
    this.prizeBoxes = (template.prizeBoxes || []).map(({ col, row }) =>
      new PrizeBox(x + col * this.tileSize, y + row * this.tileSize));
    this.chests = template.chests.map(({ col, row }) => new Chest(
      x + (col + 0.5) * this.tileSize - CHEST_SIZE / 2,
      y + (row + 0.5) * this.tileSize - CHEST_SIZE / 2
    ));
  }

  generateLayout() {
    this.tileGrid = this.template.grid.map((row) => row.slice());
  }

  // Opens one of the template's doors and records the exit. door is an entry of
  // template.doors; toId and toDoor say which room and which of its doors it leads to.
  openDoor(door, toId, toDoor) {
    for (const { col, row } of door.tiles) {
      this.setTile(col, row, TILE.DOOR_OPEN);
    }
    this.exits.push({ side: door.side, tiles: door.tiles, toId, doorIndex: door.index, toDoor });
  }

  // Creates the template's enemies, once. Each stands in the middle of its tile.
  spawnEnemies() {
    if (this.spawned) {
      return;
    }
    this.spawned = true;
    this.template.spawns.forEach((spawn, i) => {
      const type = ENEMY_TYPES[spawn.type];
      // Thin the room evenly: keep spawn i when the running count of kept enemies would go up.
      // The first one is always kept, so a room with enemies never ends up empty.
      const keep = Math.ceil((i + 1) * this.enemyDensity) > Math.ceil(i * this.enemyDensity);
      if (!keep && !type.boss) {
        return;
      }
      const centerX = this.x + (spawn.col + 0.5) * this.tileSize;
      const centerY = this.y + (spawn.row + 0.5) * this.tileSize;
      const enemy = createEnemy(spawn.type, centerX - type.length / 2, centerY - type.width / 2);
      // Later dungeons are tougher: their enemies start with more health.
      if (spawn.patrol) {
        enemy.patrolPath = spawn.patrol.map((stop) => ({ ...stop })); // its own route, from the drawing
      }
      const scale = type.damageOnlyFrom ? 1 : this.healthScale;
      if (enemy.initializeHealth) enemy.initializeHealth(scale);
      else {
        enemy.maxHealth = Math.max(1, Math.round(type.maxHealth * scale));
        enemy.health = enemy.maxHealth;
      }
      if (enemy.rig) {
        enemy.rig.bind(this);
        enemy.rig.startStartup();
      }
      this.enemies.push(enemy);
    });
  }

  // Lays out the room's small heart berry, once, unless this save has found it before.
  placeBerries(profile) {
    if (this.berriesPlaced) {
      return;
    }
    this.berriesPlaced = true;
    (this.template.smallBerries || []).forEach(({ col, row }, i) => {
      const sourceKey = "room:" + this.template.name + (i > 0 ? ":" + i : "");
      if (!profile.hasFoundBerry(sourceKey)) {
        this.items.push(new ItemDrop(
          this.x + (col + 0.5) * this.tileSize - ITEM_DROP_SIZE / 2,
          this.y + (row + 0.5) * this.tileSize - ITEM_DROP_SIZE / 2,
          new HeartBerry({ small: true, sourceKey })
        ));
      }
    });
  }

  // The pixel at the middle of the tile marked @, or the middle of the room if there is none.
  getPlayerSpawn() {
    const p = this.template.player;
    if (!p) {
      return { x: this.x + this.width / 2, y: this.y + this.height / 2 };
    }
    return {
      x: this.x + (p.col + 0.5) * this.tileSize,
      y: this.y + (p.row + 0.5) * this.tileSize
    };
  }

  // Spawns the enemies the first time. The doors shut while any enemy is alive, and onClear
  // opens them again. A room that is already cleared, or has no enemies, keeps its doors open,
  // and so does a cave, whose doors closeDoors never shuts.
  onEnter() {
    this.spawnEnemies();
    if (!this.cleared && this.enemies.some((enemy) => !enemy.isDead())) {
      this.closeDoors();
    }
  }
}
