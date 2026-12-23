// The editor's buttons, check boxes and the test loadout panel.
// One of the editor's drawing files; editor-view.js has the whole screen and the library. No p5 setup here, only drawing.

// A chunky button that sits on a darker lip and sinks onto it under the mouse.
function drawEditorBlock(box, face, hover, alpha) {
  const sink = hover ? 2 : 0;
  noStroke();
  fill(...PALETTE.black, alpha);
  rect(box.x, box.y + 2, box.w, box.h - 2, 9);
  fill(...face, alpha);
  rect(box.x, box.y + sink, box.w, box.h - 4, 9);
  return sink;
}

function drawEditorButton(widget, pointer) {
  const hover = !widget.disabled && editorPointerIn(pointer, widget);
  const alpha = widget.disabled ? 110 : 255;
  const lit = widget.on || widget.focused;
  push();
  const face = widget.primary ? PALETTE.green : lit ? PALETTE.highlight : hover ? PALETTE.slate : PALETTE.darkGrey;
  const sink = drawEditorBlock(widget, face, hover, alpha);
  fill(...(widget.primary || lit ? PALETTE.black : PALETTE.white), alpha);
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(widget.h >= 40 ? 18 : widget.w < 60 ? 13 : 15);
  text(widget.label, widget.x + widget.w / 2, widget.y + (widget.h - 4) / 2 + sink);
  pop();
}

// A palette button: the thing as the game draws it, and its name.
function drawEditorPaletteButton(widget, pointer) {
  const hover = !widget.disabled && editorPointerIn(pointer, widget);
  const alpha = widget.disabled ? 90 : 255;
  push();
  drawEditorBlock(widget, widget.on ? PALETTE.highlight : hover ? PALETTE.slate : PALETTE.darkGrey, false, alpha);
  pop();
  const iconX = widget.x + 4;
  const iconY = widget.y + 6;
  drawEditorIcon(widget.char, iconX, iconY, EDITOR_ICON_SIZE);
  push();
  noStroke();
  if (widget.disabled) {
    fill(...PALETTE.charcoal, 170); // dims the picture too
    rect(iconX, iconY, EDITOR_ICON_SIZE, EDITOR_ICON_SIZE);
  }
  fill(...(widget.on ? PALETTE.black : PALETTE.white), alpha);
  textAlign(LEFT, TOP);
  textSize(10);
  text(widget.label, widget.x + 34, widget.y + 6, 44, 32);
  pop();
}

// A tick box with a name, for a dungeon the room may be used in.
function drawEditorCheckbox(widget, pointer) {
  const hover = editorPointerIn(pointer, widget);
  push();
  stroke(PALETTE.slate);
  strokeWeight(1);
  fill(...(hover ? PALETTE.darkGrey : PALETTE.charcoal));
  rect(widget.x, widget.y, widget.w, widget.h, 4);
  fill(...(widget.on ? PALETTE.green : PALETTE.black));
  rect(widget.x + 6, widget.y + 6, 16, 16, 2);
  noStroke();
  fill(PALETTE.white);
  textAlign(LEFT, CENTER);
  textSize(15);
  text(widget.label, widget.x + 30, widget.y + widget.h / 2);
  pop();
}

function drawEditorWidgets(layout, pointer) {
  for (const widget of layout.widgets) {
    if (widget.id.startsWith("pal:")) {
      drawEditorPaletteButton(widget, pointer);
    } else if (widget.checkbox) {
      drawEditorCheckbox(widget, pointer);
    } else {
      drawEditorButton(widget, pointer);
    }
  }
}

function drawEditorTestLoadout(session, layout, pointer) {
  push();
  fill(...PALETTE.black, 220);
  noStroke();
  rect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  const x = 300;
  const y = 170;
  const w = 680;
  const h = 392;
  fill(PALETTE.panel);
  stroke(PALETTE.slate);
  strokeWeight(2);
  rect(x, y, w, h, 8);
  noStroke();
  fill(PALETTE.white);
  textAlign(LEFT, CENTER);
  textStyle(BOLD);
  textSize(24);
  text("PLAY TEST LOADOUT", x + 24, y + 28);
  textStyle(NORMAL);
  textSize(15);
  fill(PALETTE.hint);
  text("Class", x + 24, y + 62);
  text("Weapon", x + 24, y + 130);
  drawEditorWidgets({
    widgets: layout.widgets.filter((widget) =>
      widget.id === "test-loadout-close"
      || widget.id.startsWith("test-class:")
      || widget.id.startsWith("test-weapon:")
      || widget.id === "test-all-skills")
  }, pointer);
  pop();
}

// ---- the room
