// The Bestiary book, laid over the game, which keeps running behind it. A house NPC in each
// overworld shows it. A and D or the arrow keys turn pages; Escape, E or F closes it.

let bestiaryBook = null; // the overlay while the book is open
let bestiaryPage = 0;
let bestiarySeen = null;

// Another save file has its own book, so read it again when next wanted.
function forgetBestiary() {
  bestiarySeen = null;
}

function bestiaryMet() {
  if (bestiarySeen === null) {
    bestiarySeen = new Set(bestiaryNames(getFileStorage()));
  }
  return bestiarySeen;
}

// The part of a square of the canvas that differs from its top left pixel: { x, y, w, h }.
function artBounds(size) {
  const { data } = drawingContext.getImageData(0, 0, size, size);
  let left = size, top = size, right = 0, bottom = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] !== data[0] || data[i + 1] !== data[1] || data[i + 2] !== data[2]) {
      const x = (i / 4) % size;
      const y = Math.floor(i / 4 / size);
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  return { x: left, y: top, w: right - left + 1, h: bottom - top + 1 };
}

// Puts the enemy in the book exactly as big as it is in the game. Most come straight from their
// sprite sheets; one that is put together in code (the Brass Widow) has no single picture.
function copyBestiaryPortrait(typeName, target) {
  if (!editorArtReady()) {
    return;
  }
  const enemy = editorIconEnemy(enemyChar(typeName));
  const art = ENEMY_ART[typeName];
  if (art && art.sprite && !enemy.rig) {
    copySheetPortrait(enemy, art, target);
  } else {
    copyDrawnPortrait(enemy, target);
  }
}

// The standing frame from the sheet. A segmented enemy gets its body laid out behind its head.
function copySheetPortrait(enemy, art, target) {
  const head = enemySpriteFrame(enemy, art.sprite, 0);
  const headScale = (art.sprite.scale || enemy.length / ENEMY_SPRITE_SIZE) * WORLD_ZOOM;
  const part = (frame, w, h) => ({ frame, w, h });
  const parts = [part(head, (head.w || ENEMY_SPRITE_SIZE) * headScale, (head.h || ENEMY_SPRITE_SIZE) * headScale)];
  if (art.body && enemy.segments && enemy.segments.length > 0) {
    const size = enemy.segments[0].size * 1.15 * WORLD_ZOOM; // as in drawEnemySegments
    for (const frames of [art.body.segment, art.body.segment, art.body.tail]) {
      parts.push(part(frames[0], size, size));
    }
  }
  const overlap = 0.7; // how far apart the body's pieces sit, in pieces
  target.width = Math.ceil(parts.reduce((sum, p, i) => sum + p.w * (i === 0 ? 1 : overlap), 0));
  target.height = Math.ceil(Math.max(...parts.map((p) => p.h)));
  const context = target.getContext("2d");
  context.imageSmoothingEnabled = false;
  // tail first, so each piece overlaps the one behind it, with the head on the right
  let right = target.width;
  const placed = parts.map((p, i) => {
    const x = right - p.w;
    right -= p.w * overlap;
    return { ...p, x: Math.max(0, x) };
  });
  for (const { frame, w, h, x } of placed.reverse()) {
    context.drawImage(enemySheets[frame.sheet].canvas, frame.x, frame.y,
      frame.w || ENEMY_SPRITE_SIZE, frame.h || ENEMY_SPRITE_SIZE,
      x, (target.height - h) / 2, w, h);
  }
}

// Draws the enemy on the game's canvas, cuts it out, and puts the canvas back as it was. It all
// happens before the browser next paints, so none of it is ever seen.
function copyDrawnPortrait(enemy, target) {
  const margin = 64; // world pixels of room around it, for legs outside the hitbox
  const size = Math.ceil((editorEnemyPictureSize(enemy) + margin * 2) * WORLD_ZOOM);
  const before = copyCanvas("beforePortrait", drawingContext.canvas);
  push();
  resetMatrix();
  noStroke();
  fill(232, 214, 170);
  rect(0, 0, size, size);
  translate(size / 2, size / 2);
  scale(WORLD_ZOOM);
  translate(0, enemy.width / 2); // the enemy's feet are at 0, 0, so this centers its body
  drawEnemy(enemy);
  pop();
  const { x, y, w, h } = artBounds(size);
  target.width = w;
  target.height = h;
  target.getContext("2d").drawImage(drawingContext.canvas, x, y, w, h, 0, 0, w, h);
  stampCanvas(before, 0, 0, 1);
}

function showBestiaryPage() {
  // bosses last, otherwise in the order of the list
  const met = Object.keys(BESTIARY_PAGES).filter((n) => bestiaryMet().has(n))
    .sort((a, b) => Boolean(ENEMY_TYPES[a].boss) - Boolean(ENEMY_TYPES[b].boss));
  const count = met.length + " of " + Object.keys(BESTIARY_PAGES).length + " recorded";
  bestiaryPage = Math.max(0, Math.min(bestiaryPage, met.length - 1));
  const left = bestiaryBook.querySelector(".left .body");
  const right = bestiaryBook.querySelector(".right .body");
  if (met.length === 0) {
    left.innerHTML = "<h2>Bestiary</h2><p>The pages are blank.</p>";
    right.innerHTML = "<p>Creatures you meet are written down here.</p>";
    return;
  }
  const e = bestiaryEntry(met[bestiaryPage]);
  left.innerHTML = "<small>" + (e.boss ? "BOSS" : "CREATURE") + " " + (bestiaryPage + 1) + " · " + count + "</small>"
    + "<h2>" + e.name + "</h2>"
    + "<p><b>Health:</b> " + e.health + "<br><b>Element:</b> " + e.element
    + (e.attackElement && e.attackElement !== e.element ? " (attacks: " + e.attackElement + ")" : "")
    + "<br><b>Strengths:</b> " + e.strengths
    + "<br><b>Weaknesses:</b> " + e.weaknesses + "<br><b>Found in:</b> " + e.homes + "</p>";
  right.innerHTML = "<div class='bestiary-portrait'><canvas></canvas></div>"
    + "<h3>Field notes</h3><p><i>" + e.notes + "</i></p>";
  copyBestiaryPortrait(met[bestiaryPage], right.querySelector("canvas"));
}

function turnBestiaryPage(step) {
  bestiaryPage += step;
  showBestiaryPage();
}

// The empty book. Its looks are in sketch.css; showBestiaryPage fills in each .body.
const BESTIARY_HTML = `
  <div class="bestiary-book">
    <div class="bestiary-page left">
      <div class="body"></div>
      <small class="bestiary-keys"><span>◀ A</span></small>
    </div>
    <div class="bestiary-page right">
      <div class="body"></div>
      <small class="bestiary-keys"><span>Esc to close</span><span>D ▶</span></small>
    </div>
  </div>`;

function openBestiary() {
  bestiaryBook = document.createElement("div");
  bestiaryBook.className = "bestiary";
  bestiaryBook.innerHTML = BESTIARY_HTML;
  // clicks on the book must not reach the game underneath
  for (const type of ["mousedown", "mouseup", "pointerdown", "click"]) {
    bestiaryBook.addEventListener(type, (event) => event.stopPropagation());
  }
  document.body.appendChild(bestiaryBook);
  showBestiaryPage();
}

function closeBestiary() {
  bestiaryBook.remove();
  bestiaryBook = null;
  resumeInputBlocked = true; // keys still held from the book do not move the player
}

window.addEventListener("keydown", (event) => {
  if (bestiaryBook === null) {
    return;
  }
  event.stopImmediatePropagation(); // the book has the keyboard while it is open
  if (["Escape", "KeyE", "KeyF"].includes(event.code) && !event.repeat) {
    closeBestiary();
  } else if (["ArrowLeft", "KeyA"].includes(event.code)) {
    turnBestiaryPage(-1);
  } else if (["ArrowRight", "KeyD"].includes(event.code)) {
    turnBestiaryPage(1);
  }
}, true);
