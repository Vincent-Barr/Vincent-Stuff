// Drawing for the room editor. Reads the session, never changes it (see editor-input.js). The room,
// the enemies, the chests and the player are drawn with the game's own art and drawing code, so what
// is drawn is what the player will see. Where the art is not loaded the tiles are flat colors and
// letters instead. Colors come from PALETTE.

function drawEditorScreen(session, pointer) {
  const layout = editorLayout(session);
  const { editor } = session;
  push();
  background(...PALETTE.panel);
  if (session.testLoadoutOpen) {
    drawEditorTestLoadout(session, layout, pointer);
    pop();
    return;
  }
  noStroke();
  fill(PALETTE.white);
  textAlign(LEFT, CENTER);
  textStyle(BOLD);
  textSize(18);
  text("ROOM EDITOR", 12, 28);
  textStyle(NORMAL);

  // the name box, with the name highlighted when the next key replaces it, or a blinking cursor
  const nameBox = layout.widgets.find((w) => w.id === "name");
  stroke(session.nameFocused ? PALETTE.highlight : PALETTE.slate);
  strokeWeight(session.nameFocused ? 2 : 1);
  fill(PALETTE.black);
  rect(nameBox.x, nameBox.y, nameBox.w, nameBox.h, 4);
  noStroke();
  fill(PALETTE.white);
  textSize(20);
  textAlign(LEFT, CENTER);
  if (session.nameSelected) {
    fill(...PALETTE.blue, 180); // the whole name is selected: typing replaces it
    rect(nameBox.x + 6, nameBox.y + 6, Math.min(nameBox.w - 12, textWidth(editor.name) + 8), nameBox.h - 12, 2);
    fill(PALETTE.white);
  }
  const caret = session.nameFocused && !session.nameSelected && Math.floor(frameCount / 30) % 2 === 0 ? "|" : "";
  text(editor.name + caret, nameBox.x + 10, nameBox.y + nameBox.h / 2);

  fill(PALETTE.hint);
  textSize(15);
  textAlign(CENTER, CENTER);
  text(editor.cols + " wide", 806, 28);
  text(editor.rows + " tall", 942, 28);
  textAlign(LEFT, TOP);
  textSize(16);
  text("Use in dungeons:", 1056, 344);
  text("Music:", 1056, 598);
  if (session.isDirty()) {
    fill(PALETTE.prompt);
    textAlign(RIGHT, CENTER);
    textSize(15);
    text("unsaved changes", 1268, 28);
  }

  noStroke();
  fill(PALETTE.night);
  rect(6, 58, 172, 610, 12);
  rect(1048, 58, 228, 642, 12);
  drawEditorGrid(session, layout.grid, pointer);
  drawEditorWidgets(layout, pointer);
  drawEditorProblems(session, 1056, 500, 212);

  noStroke();
  textAlign(CENTER, CENTER);
  if (session.message !== "") {
    fill(PALETTE.prompt);
    textSize(18);
    text(session.message, 612, 688);
  } else if (session.pathMode) {
    fill(PALETTE.hint);
    textSize(15);
    text("Drag from the end to draw, drag a stop or line to move it, right-click a stop to delete   Enter: finish",
      612, 688);
  } else {
    fill(PALETTE.hint);
    textSize(15);
    text("Click or drag to paint   Hold an enemy: variants and path   Drag it: move   V: hide paths   Right-click or E: erase   Ctrl+Z / Ctrl+Y: undo, redo   Ctrl+S: save   Esc: back",
      612, 688);
  }
  drawEditorMenu(session, layout.grid, pointer);
  drawEditorTooltip(session, layout, pointer);
  pop();
}

// The list of rooms: yours first, then the ones that come with the game.
function drawEditorLibrary(session, pointer) {
  const layout = editorLibraryLayout(session);
  const rows = session.libraryRows();
  push();
  background(...PALETTE.panel);
  noStroke();
  fill(PALETTE.white);
  textAlign(LEFT, CENTER);
  textStyle(BOLD);
  textSize(28);
  text("Rooms", EDITOR_LIBRARY_AREA.x, 60);
  textStyle(NORMAL);
  textSize(15);
  fill(PALETTE.hint);
  text("Yours can be changed. A room that comes with the game opens as a copy.", EDITOR_LIBRARY_AREA.x + 110, 62);

  for (const place of layout.rows) {
    const row = rows[place.index];
    const chosen = place.index === session.libraryIndex;
    const hover = editorPointerIn(pointer, place);
    stroke(chosen ? PALETTE.highlight : PALETTE.slate);
    strokeWeight(chosen ? 2 : 1);
    fill(...(chosen || hover ? PALETTE.darkGrey : PALETTE.charcoal));
    rect(place.x, place.y, place.w, place.h, 4);
    noStroke();
    textAlign(LEFT, CENTER);
    textSize(18);
    fill(PALETTE.white);
    text(row.name, place.x + 14, place.y + place.h / 2);
    textSize(15);
    fill(PALETTE.hint);
    text(row.role, place.x + 330, place.y + place.h / 2);
    text(row.size, place.x + 420, place.y + place.h / 2);
    if (row.source === "mine") {
      fill(PALETTE.green);
      text("yours", place.x + 500, place.y + place.h / 2);
      const used = row.dungeons.map((on, i) => (on ? DUNGEON_DEFINITIONS[i].name.replace(" Dungeon", "") : null)).filter((label) => label !== null);
      fill(PALETTE.silver);
      text(used.length > 0 ? "in " + used.join(" ") : "in no dungeon", place.x + 580, place.y + place.h / 2);
      if (!row.usable) {
        fill(PALETTE.hurtRed);
        text("has problems", place.x + 730, place.y + place.h / 2);
      }
    } else {
      fill(PALETTE.slate);
      text("built in", place.x + 500, place.y + place.h / 2);
    }
  }
  if (rows.length > layout.rows.length) {
    fill(PALETTE.hint);
    textAlign(RIGHT, CENTER);
    textSize(14);
    text((session.libraryIndex + 1) + " of " + rows.length, EDITOR_LIBRARY_AREA.x + EDITOR_LIBRARY_AREA.w, 92);
  }
  drawEditorButton({ ...layout.back, label: "Back to editor" }, pointer);

  textAlign(CENTER, CENTER);
  noStroke();
  if (session.message !== "") {
    fill(PALETTE.prompt);
    textSize(18);
    text(session.message, 612, 688);
  } else {
    fill(PALETTE.hint);
    textSize(15);
    text("Up/Down or click: choose   Enter or click: open   Delete or right-click: delete yours   Esc: back", 612, 688);
  }
  pop();
}
