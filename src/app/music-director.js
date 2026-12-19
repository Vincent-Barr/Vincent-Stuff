// Tells the audio which music to play, once a frame: the situation the game is in (see musicContextsFor in
// music-context.js) is looked up in MUSIC_ASSIGNMENTS (music-tracks.js), and the audio fades to that track.

function updateMusic() {
  const testingInEditor = game.isEditor() && editorTest !== null;
  let currentRun = run;
  if (game.isEditor()) {
    currentRun = testingInEditor ? editorTest.run : null; // Play Test runs a real room, so it gets that room's music
  }
  const contexts = musicContextsFor({
    state: game.state,
    run: currentRun,
    editorMusic: editorSession !== null ? editorSession.musicId : "editor",
    settingsFromPause: game.settingsReturn === GAME_STATES.PAUSED
  });
  gameAudio.setMusicTrack(resolveMusicTrack(contexts, gameAudio.unavailable));
  gameAudio.tick();
}
