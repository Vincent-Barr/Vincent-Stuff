// The editor's preview of a room, drawn the way the game draws it.
// One of the editor's drawing files; editor-view.js has the whole screen and the library. No p5 setup here, only drawing.

// The room as the game would draw it, kept until the room changes. tint is the tile color of the
// dungeon it is for (or null). room is null when the room could not be built, and the grid then
// falls back to flat colors.
let editorPreview = null;

function freeEditorPreview() {
  if (editorPreview !== null && editorPreview.graphic) {
    editorPreview.graphic.remove();
  }
  editorPreview = null;
}

function getEditorPreview(editor, tint) {
  // A new room starts counting its versions again, so the picture must also know which room it is of.
  const key = editor.version + "|" + (tint ? tint.join(",") : "");
  if (editorPreview !== null && editorPreview.editor === editor && editorPreview.key === key) {
    return editorPreview;
  }
  freeEditorPreview();
  try {
    const room = new TemplateRoom(0, 0, parseRoomTemplate(editor.toTemplate()));
    room.tileTint = tint;
    for (const door of room.doors) {
      room.openDoor(door, 0, 0); // shown open, so a door looks like a door and not a wall
    }
    room.spawnEnemies();
    for (const enemy of room.enemies) {
      enemy.spawnTimer = 0;
    }
    addChestAtSpot(room, "red"); // a dungeon gives the color; red stands in for it here
    addKeyAtSpot(room, "red");
    for (const drop of room.items) {
      drop.z = 0;
    }
    editorPreview = { editor, key, room, graphic: buildRoomGraphic(room) };
  } catch (error) {
    editorPreview = { editor, key, room: null, graphic: null };
  }
  return editorPreview;
}

// The tile color of the first dungeon the room is ticked for, so it shows in that dungeon's colors.
function editorPreviewTint(session) {
  const stage = session.dungeons.findIndex((on) => on);
  return stage >= 0 ? DUNGEON_DEFINITIONS[stage].tileTint || null : null;
}

// The preview, scaled to the grid: tiles, then chests, the player and the enemies on top.
function drawEditorPreview(preview, grid) {
  push();
  translate(grid.x, grid.y);
  scale(grid.cell / TILE_SIZE);
  image(preview.graphic, 0, 0);
  drawEmbers(preview.room);
  drawWallSpikes(preview.room);
  preview.room.hazardFrame = frameCount; // so the traps cycle: warn, fire, rest
  drawRoomFeatures(preview.room);
  for (const chest of preview.room.chests) {
    drawChestSprite(chest);
  }
  for (const drop of preview.room.items) {
    drawItemDrop(drop);
  }
  const start = preview.room.template.player;
  if (start) {
    drawEditorPlayer(start.col * TILE_SIZE, start.row * TILE_SIZE);
  }
  for (const enemy of preview.room.enemies) {
    drawEnemy(enemy);
  }
  pop();
}

// ---- buttons
