// What the radio shows. No p5 drawing calls. Load after music-tracks.js.

const RADIO_SCROLL_WAIT = 90; // frames a long line holds still before it starts to scroll
const RADIO_SCROLL_SPEED = 0.5; // pixels a frame

// The three lines for a track, or null when nothing is playing.
function radioInfo(trackId, tracks = MUSIC_TRACKS) {
  if (trackId === null || !Object.prototype.hasOwnProperty.call(tracks, trackId)) {
    return null;
  }
  const track = tracks[trackId];
  return {
    title: track.title || track.name,
    artist: track.artist || "Unknown artist",
    source: track.source || "Unknown source"
  };
}

// How far a scrolling line has moved left, frames after it first showed. loopWidth is the text and the
// gap after it, so at loopWidth the second copy sits where the first began, and it waits again.
function radioScrollOffset(frames, loopWidth) {
  const scrolling = Math.ceil(loopWidth / RADIO_SCROLL_SPEED);
  const at = frames % (RADIO_SCROLL_WAIT + scrolling);
  return Math.floor(Math.max(0, at - RADIO_SCROLL_WAIT) * RADIO_SCROLL_SPEED);
}
