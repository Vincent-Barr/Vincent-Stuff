// Draws a prize box and its shadow. The sheet's top row is the box for ordinary rooms (16x24: top and
// front), unused then used. The row below (16x16) is for side view rooms, which do not exist yet.

const PRIZE_BOX_SHEET_PATH = "assets/object/Legally Distinct Prize Box.png";
const PRIZE_BOX_FRAME = Object.freeze({ w: 16, h: 24 });
let prizeBoxSheet = null;
const PRIZE_BOX_BOB = 1.5; // pixels up and down, only in the picture
const PRIZE_BOX_BOB_SPEED = 0.08; // radians a frame, about 1.3 seconds a bob

// Call once in setup(), with await.
async function loadPrizeBoxSprite() {
  prizeBoxSheet = await loadImageFile(PRIZE_BOX_SHEET_PATH);
}

// The square shadow marks where to stand. It lies on the floor, so it is drawn before anything else.
function drawPrizeBoxShadows(room) {
  push();
  noStroke();
  fill(0, 0, 0, 80);
  for (const box of room.prizeBoxes || []) {
    rect(box.x, box.y, box.size, box.size);
  }
  pop();
}

// lift is how far above the floor the box is drawn: the player's own height plus the jump it takes,
// so the head meets the underside exactly when the bump happens.
function drawPrizeBox(box, lift) {
  const { w, h } = PRIZE_BOX_FRAME;
  const bob = Math.round(Math.sin(frameCount * PRIZE_BOX_BOB_SPEED) * PRIZE_BOX_BOB);
  image(prizeBoxSheet, box.x, box.y + box.size - h - lift + bob, w, h, box.used ? w : 0, 0, w, h);
}
