// Draws a sidescroller room with the HUD. Enemies are placeholder shapes until they have sprites.

function drawSideScene(run) {
  const side = run.side;
  const { player } = run;
  const art = roomArt(run.room).art;
  push();
  noStroke();
  background(12, 10, 24);
  scale(WORLD_ZOOM);
  translate((CANVAS_WIDTH / WORLD_ZOOM - side.rows[0].length * 16) / 2,
    (CANVAS_HEIGHT / WORLD_ZOOM - side.rows.length * 16) / 2);
  side.rows.forEach((line, row) => [...line].forEach((ch, col) => {
    const x = col * 16;
    const y = row * 16;
    fill(28, 22, 40);
    rect(x, y, 16, 16);
    if (ch === "#") {
      image(art.floor, x, y, 16, 16, 0, 0, 16, 16);
      if (row > 0 && side.rows[row - 1][col] !== "#") {
        fill(255, 230, 190, 160);
        rect(x, y, 16, 3);
      }
    } else if (ch === "=") {
      image(art.floor, x, y, 16, 5, 0, 0, 16, 5);
      fill(255, 230, 190, 160);
      rect(x, y, 16, 1);
    } else if (ch === "H" || ch === "D") {
      fill(150, 105, 60);
      rect(x + 2, y, 2, 16);
      rect(x + 12, y, 2, 16);
      rect(x + 4, y + 3, 8, 2);
      rect(x + 4, y + 11, 8, 2);
    } else if (ch === "^") {
      fill(200, 205, 220);
      triangle(x, y + 16, x + 4, y + 6, x + 8, y + 16);
      triangle(x + 8, y + 16, x + 12, y + 6, x + 16, y + 16);
    }
  }));
  const chest = side.chest;
  if (chest) {
    fill(chest.opened ? color(80, 60, 40) : color(190, 130, 50));
    rect(chest.x, chest.y, chest.w, chest.h, 2);
    fill(250, 220, 90);
    rect(chest.x + 6, chest.y + 4, 4, 4);
  }
  side.enemies.forEach(drawSideEnemy);

  // the usual player sprite, stood on the side body
  const b = side.body;
  player.pos.set(b.x - 3, b.y + b.h - player.width);
  player.facing = side.facing;
  player.walkFrames = side.walkFrames;
  player.vz = side.onGround || side.climbing ? 0 : 0.001; // picks the jumping frame
  drawPlayer(player);
  const sword = side.swordBox();
  if (sword) {
    fill(240, 245, 255);
    rect(side.facing === "right" ? sword.x - 2 : sword.x + 6, b.y + 6, 12, 3);
  }
  pop();
  drawRunHud(run);
}

function drawSideEnemy(e) {
  const eyes = (y) => {
    fill(20);
    rect(e.x + 3, y, 2, 2);
    rect(e.x + e.w - 5, y, 2, 2);
  };
  const flash = e.hurt > 0 && Math.floor(e.hurt / 3) % 2 === 0;
  if (e.kind === "g") {
    fill(flash ? 255 : color(120, 190, 90));
    rect(e.x, e.y, e.w, e.h, 5, 5, 1, 1);
    eyes(e.y + 3);
  } else if (e.kind === "f") {
    fill(flash ? 255 : color(170, 120, 220));
    const flap = Math.floor(e.age / 8) % 2 === 0 ? -3 : 3;
    triangle(e.x + 2, e.y + 5, e.x - 5, e.y + 5 + flap, e.x + 2, e.y + 8);
    triangle(e.x + 10, e.y + 5, e.x + 17, e.y + 5 + flap, e.x + 10, e.y + 8);
    ellipse(e.x + 6, e.y + 5, e.w, e.h);
    eyes(e.y + 3);
  } else {
    fill(flash ? 255 : color(230, 140, 70));
    rect(e.x, e.y, e.w, e.h - 4, 3);
    rect(e.x + 2, e.y + e.h - 4, e.w - 4, 1);
    rect(e.x + 1, e.y + e.h - 2, e.w - 2, 2);
    eyes(e.y + 2);
  }
}

// The trapdoor on a top-down floor.
function drawTrapdoor(room) {
  const door = room.trapdoor;
  if (!door) return;
  push();
  noStroke();
  fill(70, 45, 25);
  rect(room.x + door.col * 16, room.y + door.row * 16, 16, 16);
  fill(20, 12, 8);
  rect(room.x + door.col * 16 + 2, room.y + door.row * 16 + 2, 12, 12);
  fill(150, 105, 60);
  rect(room.x + door.col * 16 + 4, room.y + door.row * 16 + 5, 8, 2);
  rect(room.x + door.col * 16 + 4, room.y + door.row * 16 + 10, 8, 2);
  pop();
}
