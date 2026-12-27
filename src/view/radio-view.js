// The radio in the bottom right corner: a moving wave, then the title, artist and source of the music
// that is playing. Positions inside it are in the art's pixels. Load after hud-view.js.

const RADIO_SPRITE_PATH = "assets/hud/Radio.png";
const RADIO_ZOOM = 2;
const RADIO_MARGIN = 16; // screen pixels from the right and bottom edges
const RADIO_GREEN = Object.freeze([90, 255, 110]);
const RADIO_SCROLL_GAP = 24; // screen pixels between the end of a long line and its repeat
// The black displays: x, y, width, height, and the text size for each line.
const RADIO_WAVE = Object.freeze({ x: 10, y: 18, w: 76, h: 25 });
const RADIO_LINES = Object.freeze({
  title: { x: 9, y: 47, w: 78, h: 12, size: 17 },
  artist: { x: 22, y: 60, w: 52, h: 8, size: 13 },
  source: { x: 22, y: 69, w: 52, h: 8, size: 13 }
});

let radioSprite = null;
let radioShown = { track: undefined, since: 0 }; // so a new song's lines start from the beginning

async function loadRadioSprite() {
  try {
    radioSprite = await loadImageFile(RADIO_SPRITE_PATH);
  } catch (error) {
    console.warn(error.message); // the game plays on without a radio
  }
}

// The wave is for show: it moves while music can be heard and lies flat when it cannot.
function drawRadioWave(left, top, level) {
  const { x, y, w, h } = RADIO_WAVE;
  const middle = y + Math.floor(h / 2);
  let last = middle;
  noStroke();
  fill(...RADIO_GREEN);
  for (let i = 0; i < w; i++) {
    const fade = Math.sin((Math.PI * i) / (w - 1)); // small at both ends
    const wave = Math.sin(i * 0.31 + frameCount * 0.17) * 0.6 + Math.sin(i * 0.83 - frameCount * 0.29) * 0.4;
    const beat = 0.7 + 0.3 * Math.sin(frameCount * 0.11);
    const at = middle + Math.round(wave * fade * beat * level * (h / 2 - 1));
    const from = i === 0 ? at : last;
    rect(left + (x + i) * RADIO_ZOOM, top + Math.min(from, at) * RADIO_ZOOM,
      RADIO_ZOOM, (Math.abs(at - from) + 1) * RADIO_ZOOM);
    last = at;
  }
}

// One line, centered in its display, or scrolling round and round when it is too wide for it.
function drawRadioLine(words, box, left, top, frames) {
  const x = left + box.x * RADIO_ZOOM;
  const y = top + box.y * RADIO_ZOOM;
  const w = box.w * RADIO_ZOOM;
  const h = box.h * RADIO_ZOOM;
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(x, y, w, h);
  drawingContext.clip();
  textSize(box.size);
  const wide = textWidth(words);
  if (wide <= w) {
    textAlign(CENTER, CENTER);
    text(words, x + w / 2, y + h / 2 + 1);
  } else {
    const loop = wide + RADIO_SCROLL_GAP;
    const from = x - radioScrollOffset(frames, loop);
    textAlign(LEFT, CENTER);
    text(words, from, y + h / 2 + 1);
    text(words, from + loop, y + h / 2 + 1);
  }
  drawingContext.restore();
}

function drawRadio() {
  if (radioSprite === null) {
    return;
  }
  const track = gameAudio.currentTrackId;
  if (track !== radioShown.track) {
    radioShown = { track, since: frameCount };
  }
  const info = radioInfo(track);
  const left = CANVAS_WIDTH - radioSprite.width * RADIO_ZOOM - RADIO_MARGIN;
  const top = CANVAS_HEIGHT - radioSprite.height * RADIO_ZOOM - RADIO_MARGIN;
  push();
  image(radioSprite, left, top, radioSprite.width * RADIO_ZOOM, radioSprite.height * RADIO_ZOOM);
  const audible = info !== null && gameAudio.musicWanted && settings.musicVolume > 0;
  drawRadioWave(left, top, audible ? 1 : 0);
  if (info !== null) {
    noStroke();
    fill(...RADIO_GREEN);
    textFont("monospace");
    textStyle(BOLD);
    for (const [name, box] of Object.entries(RADIO_LINES)) {
      drawRadioLine(info[name], box, left, top, frameCount - radioShown.since);
    }
  }
  pop();
}
