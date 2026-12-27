// How one picture gives way to the next. Three kinds:
//   slide  walking through a door inside a dungeon: the old room slides out as the new one slides in
//   area   moving between areas (overworld, dungeon, house, final room): iris out, black, iris in
//   menu   opening, closing or changing a menu: a quick fade from the old picture in a few steps
// The world holds still during all of them. It works on copies of the canvas, so no screen has to
// know about it. Load after run-view.js.

// Lengths in frames (60 to a second). out and in are the iris closing and opening; black is the
// pause between them. A menu fade is one length, stepped like an old handheld's palette fade.
const TRANSITION_FRAMES = Object.freeze({
  slide: 24,
  area: Object.freeze({ out: 36, black: 16, in: 36 }),
  menu: 12
});
const MENU_FADE_STEPS = 4;
const SLIDE_DIRECTIONS = Object.freeze({ N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] });

const transition = { kind: null, frame: 0, side: null, scene: null };
const transitionCanvases = {}; // copies of the game canvas: lastFrame, lastWorld, from, to

function copyCanvas(name, source) {
  let copy = transitionCanvases[name];
  if (copy === undefined) {
    copy = transitionCanvases[name] = document.createElement("canvas");
    copy.width = CANVAS_WIDTH;
    copy.height = CANVAS_HEIGHT;
  }
  copy.getContext("2d").drawImage(source, 0, 0);
  return copy;
}

// Draws a copy of the canvas straight onto the screen.
function stampCanvas(image, x, y, alpha) {
  drawingContext.save();
  drawingContext.setTransform(1, 0, 0, 1, 0, 0);
  drawingContext.globalAlpha = alpha;
  drawingContext.drawImage(image, x, y);
  drawingContext.restore();
}

function currentScene() {
  const menu = anyModalActive();
  return { state: game.state, menu, room: run ? run.side || run.room : null, focus: irisFocus(menu) };
}

// Where the iris closes to or opens from: the player's middle on the screen, or the middle of the
// screen on a menu.
function irisFocus(menu) {
  if (menu || !run || run.side || (game.state !== GAME_STATES.PLAYING && game.state !== GAME_STATES.DEAD)) {
    return { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 };
  }
  const center = run.player.getCenter();
  return { x: (center.x - camera.x + camera.gapX) * WORLD_ZOOM, y: (center.y - camera.y + camera.gapY) * WORLD_ZOOM };
}

function startTransition(kind, from, side = null, fromFocus = null) {
  copyCanvas("from", from);
  Object.assign(transition, { kind, side, fromFocus, frame: 0 });
}

// True while the player should not be able to act or be hit.
function transitionHoldsWorld() {
  return transition.kind !== null;
}

// While an iris is closed or closing, how many frames the old music has to fade out; otherwise null.
// The new music waits for the iris to open.
function transitionMusicFade() {
  const lengths = TRANSITION_FRAMES[transition.kind];
  if (transition.kind !== "area" || transition.frame > lengths.out + lengths.black) {
    return null;
  }
  return lengths.out;
}

// Black everywhere outside a circle around a point. open goes from 0 (all black) to 1.
function drawIris(open, { x, y }) {
  // big enough to clear the farthest corner
  const full = Math.hypot(Math.max(x, CANVAS_WIDTH - x), Math.max(y, CANVAS_HEIGHT - y));
  drawingContext.save();
  drawingContext.setTransform(1, 0, 0, 1, 0, 0);
  drawingContext.fillStyle = "#000";
  drawingContext.beginPath();
  drawingContext.rect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawingContext.arc(x, y, full * open, 0, Math.PI * 2);
  drawingContext.fill("evenodd");
  drawingContext.restore();
}

// The old picture closing, then black, then the new one (already on the canvas) opening.
function drawIrisFrame({ out, black, in: opening }, frame) {
  if (frame < out) {
    stampCanvas(transitionCanvases.from, 0, 0, 1);
    drawIris(1 - (frame + 1) / out, transition.fromFocus);
  } else if (frame < out + black) {
    drawIris(0, transition.fromFocus);
  } else {
    drawIris((frame - out - black + 1) / opening, transition.scene.focus);
  }
}

// The old picture over the new one, thinning out a step at a time. No black in between.
function drawMenuFrame(frames, frame) {
  const left = 1 - (frame + 1) / frames;
  stampCanvas(transitionCanvases.from, 0, 0, Math.ceil(left * MENU_FADE_STEPS) / MENU_FADE_STEPS);
}

// First thing in draw(): the canvas still shows the last frame.
function keepLastFrame() {
  copyCanvas("lastFrame", drawingContext.canvas);
}

// Called between the world and the HUD, so the HUD stays put while the rooms slide.
function transitionWorld(run) {
  const scene = transition.scene;
  if (scene && scene.room !== run.room && !run.side && run.slideSide && transitionCanvases.lastWorld) {
    startTransition("slide", transitionCanvases.lastWorld, run.slideSide);
    scene.room = run.room;
  }
  if (transition.kind !== "slide") {
    copyCanvas("lastWorld", drawingContext.canvas);
    return;
  }
  const [dx, dy] = SLIDE_DIRECTIONS[transition.side];
  const t = transition.frame / TRANSITION_FRAMES.slide;
  const eased = t * t * (3 - 2 * t);
  const to = copyCanvas("to", drawingContext.canvas);
  stampCanvas(transitionCanvases.from, -dx * eased * CANVAS_WIDTH, -dy * eased * CANVAS_HEIGHT, 1);
  stampCanvas(to, dx * (1 - eased) * CANVAS_WIDTH, dy * (1 - eased) * CANVAS_HEIGHT, 1);
}

// Last thing in draw(): notices what changed this frame and draws the fade over it.
function drawTransition() {
  const before = transition.scene;
  const now = currentScene();
  transition.scene = now;
  if (before !== null) {
    const playing = before.state === GAME_STATES.PLAYING && now.state === GAME_STATES.PLAYING;
    // coming into a different room is an area change, from a menu (a new or loaded game) too
    if (now.state === GAME_STATES.PLAYING && before.room !== now.room && (playing || !now.menu)) {
      startTransition("area", transitionCanvases.lastFrame, null, before.focus);
    } else if (before.state !== now.state || before.menu !== now.menu) {
      startTransition("menu", transitionCanvases.lastFrame, null, before.focus);
    }
  }
  if (transition.kind === null) {
    return;
  }
  const lengths = TRANSITION_FRAMES[transition.kind];
  const total = transition.kind === "area" ? lengths.out + lengths.black + lengths.in : lengths;
  if (transition.kind === "area") {
    drawIrisFrame(lengths, transition.frame);
  } else if (transition.kind === "menu") {
    drawMenuFrame(lengths, transition.frame);
  }
  transition.frame++;
  if (transition.frame >= total) {
    transition.kind = null;
  }
}
