// The cache of room pictures (roomGraphics, in state.js): one p5 graphic per room, rebuilt when a tile changes.

// Makes the picture of a room the first time it is needed and reuses it after that. If a tile
// has changed since (a door opened or closed), the picture is made again.
function getRoomGraphic(r) {
  const cached = roomGraphics.get(r);
  if (cached && cached.version === r.tileVersion) {
    return cached.graphic;
  }
  if (cached) {
    cached.graphic.remove();
    cached.border?.remove();
  }
  const graphic = buildRoomGraphic(r);
  roomGraphics.set(r, { graphic, border: buildWallBorder(r), version: r.tileVersion });
  return graphic;
}

// Frees the pictures of every room except the ones in keepRooms (a list), or all of them if it is
// null. A freed picture is built again the next time its room is drawn.
function releaseRoomGraphics(keepRooms) {
  for (const [room, cached] of roomGraphics) {
    if (!keepRooms || !keepRooms.includes(room)) {
      cached.graphic.remove();
      cached.border?.remove();
      roomGraphics.delete(room);
    }
  }
}
