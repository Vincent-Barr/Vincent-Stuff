// Drawing code for skills: the slot on the HUD, the burst of the flash, the dirt where the player
// drilled in, and the stars over a stunned enemy. Reads the player and enemies, never changes them.

// Placeholder until the player has cape sprites: a red canopy over their head, gently rocking.
// Drawn in the same space as the player.
function drawCape(player) {
  const middle = player.pos.x + player.length / 2;
  const top = player.pos.y - 14;
  push();
  translate(middle, top);
  rotate(Math.sin(player.airFrames * 0.08) * 0.15);
  stroke(60, 10, 20);
  strokeWeight(1);
  line(-11, 0, -5, 12);
  line(11, 0, 5, 12);
  fill(190, 40, 60);
  arc(0, 0, 26, 18, Math.PI, Math.PI * 2, CHORD);
  pop();
}

// The twirl of a spin jump: two white arcs going round the player's middle.
function drawSpinRings(player) {
  const center = player.getCenter();
  push();
  noFill();
  stroke(255, 255, 255, 190);
  strokeWeight(2);
  const turn = player.airFrames * 0.5;
  arc(center.x, center.y, 28, 10, turn, turn + 2);
  arc(center.x, center.y, 28, 10, turn + Math.PI, turn + Math.PI + 2);
  pop();
}

// The streak a dash leaves: fading, element-coloured shapes of where the player just was.
function drawDashTrail(player) {
  const [r, g, b] = getElementColor(player.mageClass) || [255, 255, 255];
  push();
  noStroke();
  for (const ghost of player.dashTrail) {
    const strength = ghost.life / DASH_TRAIL_FRAMES;
    const x = ghost.x + player.length / 2;
    const y = ghost.y - ghost.z;
    fill(r, g, b, 150 * strength);
    ellipse(x, y + 4, player.length * strength, 22 * strength);
    fill(255, 255, 255, 170 * strength);
    ellipse(x, y + 4, player.length * 0.4 * strength, 12 * strength);
  }
  pop();
}

// What the skills leave in the room, drawn where the player is (room coordinates).
function drawSkillEffects(player) {
  if (player.skillEffectTimer > 0 && player.skillEffectKind === "flash") {
    // The flash: a ring of light spreading out from the player, fading as it goes.
    const progress = 1 - player.skillEffectTimer / FLASH_EFFECT_FRAMES;
    const center = player.getCenter();
    push();
    noFill();
    stroke(255, 245, 170, 255 * (1 - progress));
    strokeWeight(6 * (1 - progress) + 2);
    circle(center.x, center.y, 2 * player.skillEffectRadius * progress);
    noStroke();
    fill(255, 250, 200, 90 * (1 - progress));
    circle(center.x, center.y, 2 * player.skillEffectRadius * progress);
    pop();
  }
  if (player.isDrilling()) {
    drawDrillDirt(player);
  }
}

// The drill: churned dirt where the player went in, which grows as they spin down and shrinks as
// they come back up, and once they are fully buried, a small arrow over it marking where they are.
function drawDrillDirt(player) {
  const depth = player.getDrillDepth();
  const feet = player.pos.y + player.width;
  const middle = player.pos.x + player.length / 2;
  const size = 0.5 + 0.5 * depth;
  push();
  noStroke();
  fill(110, 78, 48, 230);
  ellipse(middle, feet - 3, player.length * 1.5 * size, player.width * 0.7 * size);
  fill(80, 56, 34, 230);
  ellipse(middle, feet - 4, player.length * 0.9 * size, player.width * 0.4 * size);
  // Dirt flying up while they spin; a few grains settling when they are buried.
  const flying = player.drillPhase === "under" ? 2 : 6;
  for (let i = 0; i < flying; i++) {
    const angle = frameCount * 0.3 + i * (6.28 / flying);
    fill(140, 104, 70, 220);
    circle(middle + Math.cos(angle) * 11, feet - 8 - Math.abs(Math.sin(angle * 1.3)) * 8, 3);
  }
  if (player.isUnderground()) {
    // The arrow: pointing down at the spot, bobbing a little so it catches the eye.
    const bob = Math.sin(frameCount * 0.15) * 2;
    const tip = feet - 12 + bob;
    stroke(40, 28, 16);
    strokeWeight(1.5);
    fill(250, 220, 70);
    triangle(middle - 5, tip - 7, middle + 5, tip - 7, middle, tip);
    rect(middle - 2, tip - 14, 4, 7);
  }
  pop();
}

// Stars going round over a stunned enemy's head. Drawn in the same space as the enemy.
function drawStunStars(enemy) {
  const middle = enemy.pos.x + enemy.length / 2;
  const top = enemy.pos.y - 6;
  push();
  noStroke();
  fill(255, 230, 80);
  for (let i = 0; i < 3; i++) {
    const angle = frameCount * 0.12 + (i * Math.PI * 2) / 3;
    const sx = middle + Math.cos(angle) * 12;
    const sy = top + Math.sin(angle) * 4;
    beginShape();
    for (let p = 0; p < 8; p++) {
      const r = p % 2 === 0 ? 4 : 1.6;
      const a = (p * Math.PI) / 4 - Math.PI / 2;
      vertex(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
    }
    endShape(CLOSE);
  }
  pop();
}
