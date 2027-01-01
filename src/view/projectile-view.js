// Drawing code for projectiles.
// Reads the model, never changes it.

// How each element's trail moves: sway is how far in pixels it waves from side to side, rise how
// far the oldest bit floats up, spin how fast the pieces turn.
const TRAIL_STYLES = Object.freeze({
  Fire: Object.freeze({ sway: 1.5, rise: 6, spin: 0 }), // flames lick upward
  Ice: Object.freeze({ sway: 0.5, rise: -2, spin: 0.2 }), // shards tumble and settle
  Mind: Object.freeze({ sway: 4, rise: 0, spin: 0.1 }) // a wave
});

// A fading, shrinking tail behind a shot, and a pulsing glow around it. Everything follows the
// shot's age, so it holds still while the game does.
function drawTrail(p) {
  if (!settings.particles) {
    return;
  }
  const [r, g, b] = getElementColor(p.element) || [255, 220, 80];
  const style = TRAIL_STYLES[p.element] || { sway: 1, rise: 0, spin: 0 };
  push();
  noStroke();
  rectMode(CENTER);
  p.trail.forEach((point, i) => {
    const strength = (i + 1) / p.trail.length; // near 0 for the oldest, 1 for the newest
    const wave = sin((p.age - p.trail.length + i) * 0.7);
    const side = createVector(-p.vel.y, p.vel.x).setMag(wave * style.sway);
    const size = p.width * (0.25 + 0.75 * strength);
    push();
    translate(point.x + side.x, point.y + side.y - (1 - strength) * style.rise);
    rotate(p.age * style.spin + i);
    fill(r, g, b, 180 * strength);
    rect(0, 0, size, size);
    fill(255, 255, 255, 120 * strength * strength); // a hot core near the shot
    rect(0, 0, size / 2, size / 2);
    pop();
  });
  fill(r, g, b, 60);
  circle(p.pos.x + p.length / 2, p.pos.y + p.width / 2, p.width * (2 + 0.4 * sin(p.age * 0.4)));
  pop();
}

// The Dropper's puddle, drawn with shapes, with the big drop's landing picture as it splashes down.
function drawPuddle(p) {
  const [r, g, b] = getElementColor(p.element);
  const fade = Math.min(1, (PUDDLE_FRAMES - p.puddleAge) / 30);
  const ripple = (p.puddleAge % 30) / 30;
  push();
  translate(p.pos.x + p.length / 2, p.pos.y + p.width / 2);
  noStroke();
  fill(r, g, b, 120 * fade);
  ellipse(0, 0, p.length, p.width * 0.7);
  noFill();
  stroke(255, 255, 255, 110 * fade);
  ellipse(0, 0, p.length * ripple, p.width * 0.7 * ripple);
  pop();
  if (p.squash > 0) {
    drawWeaponShot(p);
  }
}

function drawProjectile(p) {
  const basketball = p.art === "basketball";
  if (basketball) {
    if (!p.fallingIntoPit) {
      drawShadow(p.pos.x + p.length / 2, p.pos.y + p.width / 2, p.width, p.z);
    }
    push();
    translate(0, -p.z);
  } else if (p.puddle) {
    drawPuddle(p);
    return;
  } else if (!p.isDrop && p.art !== "needler") {
    drawTrail(p);
  }
  if (drawWeaponShot(p)) {
    if (basketball) {
      pop();
    }
    return; // a weapon's shot has its own picture
  }
  noStroke();
  const [r, g, b] = getElementColor(p.element) || [255, 220, 80];
  fill(r, g, b);
  rect(p.pos.x, p.pos.y, p.length, p.width);
  if (basketball) {
    pop();
  }
}
