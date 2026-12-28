// The inventory screen's keyboard cursor, mouse drag and selection (inventoryUi, in state.js), and the
// keys and clicks that move them. The layout and the rules are in controller/inventory-input.js.

function clearInventoryUiState() {
  inventoryUi.drag = null;
  inventoryUi.selection = null;
  inventoryUi.infoLines = [];
}

function toggleInventoryMenu() {
  const wasInventoryOpen = game.isInventory();
  if (!toggleInventoryFromControl(game)) {
    return false;
  }
  clearInventoryUiState();
  gameAudio.playSfx(wasInventoryOpen ? "pause_close" : "pause_open");
  if (wasInventoryOpen) {
    resumeInputBlocked = true;
  }
  return true;
}

// A key while the inventory is open (see getInventoryKeyAction).
function handleInventoryKey(keyCode) {
  const action = getInventoryKeyAction(keyCode, bindings);
  if (action === null) {
    return;
  }
  if (action.type === "close") {
    toggleInventoryMenu();
    return;
  }
  const inventory = run.player.inventory;
  if (action.type === "move") {
    inventoryUi.cursor = moveInventoryCursor(inventory, inventoryUi.cursor, action.dx, action.dy);
    gameAudio.playSfx("menu");
  } else if (action.type === "equip") {
    const slot = inventoryCursorSlot(inventory, inventoryUi.cursor);
    const held = inventory.contents().find((c) => c.slotIndex === slot.slotIndex);
    if (held && equipQuickSlot(inventory, action.index, held.item)) {
      gameAudio.playSfx("menu_pick");
    }
  } else if (action.type === "use") {
    const used = useInventorySlot(inventory, run.player, inventoryCursorSlot(inventory, inventoryUi.cursor));
    gameAudio.playSfx(used ? "menu_pick" : "error");
  } else {
    // the item clicked on, if there is one, else the one under the keyboard cursor
    const picked = inventoryUi.selection;
    const dropped = dropInventorySlot(inventory, run.player, run.room, picked === null
      ? inventoryCursorSlot(inventory, inventoryUi.cursor)
      : { ...picked, kind: picked.sourceKind });
    if (dropped) gameAudio.playSfx("drop");
  }
  // the keyboard takes over from the mouse, and the box describes the item under the cursor
  clearInventoryUiState();
  const item = inventoryCursorSlot(inventory, inventoryUi.cursor).item;
  if (item !== null) {
    inventoryUi.infoLines = inventoryItemInformation(item, run.player);
  }
}

// A click while the inventory is open: a button of the item menu, or the start of a drag.
function inventoryMousePressed(pointer) {
  const inventory = run.player.inventory;
  const contextAction = inventoryContextActionAt(
    inventory, run.player, inventoryUi.selection, pointer.x, pointer.y
  );
  if (contextAction !== null) {
    const result = performInventoryContextAction(
      inventory, run.player, inventoryUi.selection, contextAction.id, run.room
    );
    inventoryUi.infoLines = result.infoLines;
    if (contextAction.id !== "view") {
      gameAudio.playSfx(!result.success ? "error" : contextAction.id === "drop" ? "drop" : "menu_pick");
    }
    if (result.success && contextAction.id !== "view") {
      inventoryUi.selection = null;
    }
    inventoryUi.drag = null;
    return false;
  }

  if (inventorySelectionAt(inventory, pointer.x, pointer.y) === null) {
    inventoryUi.selection = null;
    inventoryUi.infoLines = [];
  }
  inventoryUi.drag = beginInventoryDrag(inventory, pointer.x, pointer.y);
  return false;
}

// The mouse button coming up in the inventory: finish a drag, or select the slot that was clicked.
function inventoryMouseReleased(pointer) {
  const drag = inventoryUi.drag;
  if (drag === null) {
    return;
  }
  const inventory = run.player.inventory;
  if (inventoryDragMoved(drag, pointer.x, pointer.y)
      && !inventoryPointInRect(pointer.x, pointer.y, INVENTORY_PANEL)) {
    // dragged off the inventory: drop it
    dropInventorySlot(inventory, run.player, run.room, { ...drag, kind: drag.sourceKind });
    inventoryUi.selection = null;
  } else if (inventoryDragMoved(drag, pointer.x, pointer.y)) {
    finishInventoryDrag(inventory, drag, pointer.x, pointer.y);
    inventoryUi.selection = null;
  } else {
    inventoryUi.selection = inventorySelectionAt(inventory, drag.startX, drag.startY);
  }
  inventoryUi.infoLines = [];
  inventoryUi.drag = null;
  return false;
}

function drawInventoryScreen() {
  const pointer = canvasPointer();
  updateCamera();
  drawRunScene(run);
  drawInventoryMenu(
    run.player.inventory,
    run.player,
    inventoryUi.drag,
    inventoryUi.selection,
    inventoryUi.infoLines,
    pointer.x,
    pointer.y,
    inventoryCursorSlot(run.player.inventory, inventoryUi.cursor)
  );
  drawInventoryHudButton(true);
}
