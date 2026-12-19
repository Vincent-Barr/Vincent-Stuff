// Sound effects and the music, with HTML audio so they also work from a file:// page. No p5 drawing calls.
// Load after settings.js and music-tracks.js.

// The file of each sound the game makes.
const SFX = Object.freeze({
  swing: "assets/audio/swing.ogg",
  hit: "assets/audio/hit.ogg",
  shoot: "assets/audio/shoot.ogg",
  hurt: "assets/audio/hurt.ogg",
  pickup: "assets/audio/pickup.ogg",
  chest: "assets/audio/chest.ogg",
  menu: "assets/audio/menu.ogg",
  widow_armor_block: "assets/audio/widow_armor_block.wav",
  widow_claw_break: "assets/audio/widow_claw_break.wav",
  widow_crush: "assets/audio/widow_crush.wav",
  widow_dash: "assets/audio/widow_dash.wav",
  widow_dash_windup: "assets/audio/widow_dash_windup.wav",
  widow_death: "assets/audio/widow_death.wav",
  widow_fire_windup: "assets/audio/widow_fire_windup.wav",
  widow_furnace_explosion: "assets/audio/widow_furnace_explosion.wav",
  widow_grab: "assets/audio/widow_grab.wav",
  widow_grapple_launch: "assets/audio/widow_grapple_launch.wav",
  widow_mechanical_footstep: "assets/audio/widow_mechanical_footstep.wav",
  widow_meltdown: "assets/audio/widow_meltdown.wav",
  widow_retract: "assets/audio/widow_retract.wav",
  widow_startup: "assets/audio/widow_startup.wav",
  widow_steam: "assets/audio/widow_steam.wav",
  widow_swing: "assets/audio/widow_swing.wav",
  widow_wall_impact: "assets/audio/widow_wall_impact.wav"
});
const SFX_GAIN = Object.freeze({widow_mechanical_footstep: .32, widow_steam: .20, widow_armor_block: .55, widow_fire_windup: .55, widow_dash_windup: .55});
const MUSIC_FADE_FRAMES = 45; // how long one piece of music takes to fade into the next, in frames

class GameAudio {
  // settings is read each time, so a changed volume counts at once. Specs pass their own
  // createSound to stand in for the browser's audio.
  constructor(settings, createSound = (path) => new Audio(path)) {
    this.settings = settings;
    this.createSound = createSound;
    this.tracks = new Map(); // track id -> { sound, fade, ready }, made the first time a track is wanted
    this.unavailable = new Set(); // ids of tracks whose file would not load; the game picks something else
    this.wantedTrackId = undefined; // what setMusicTrack asked for: an id, null for silence, undefined for nothing yet
    this.currentTrackId = null; // the track that is playing or fading in
    this.musicWanted = false; // true while the music should be playing, even if it is blocked
  }

  // The sound of the current track, or null.
  get music() {
    const entry = this.tracks.get(this.currentTrackId);
    return entry === undefined ? null : entry.sound;
  }

  // Plays a sound by its name in SFX. Returns false when there is nothing to play.
  playSfx(name) {
    const path = SFX[name];
    if (path === undefined || this.settings.sfxVolume <= 0) {
      return false;
    }
    // a new one each time, so a sound can overlap itself
    const sound = this.load(path, this.settings.sfxVolume * (SFX_GAIN[name] ?? 1));
    return this.start(sound);
  }

  // Says which track should be playing: an id from MUSIC_TRACKS, or null for silence. Call as often as you
  // like; the change happens, with a fade, in tick().
  setMusicTrack(id) {
    this.wantedTrackId = id;
  }

  // Starts the music, or carries on from where it was paused.
  playMusic() {
    this.musicWanted = true;
    if (this.wantedTrackId === undefined) {
      this.wantedTrackId = FALLBACK_MUSIC_TRACK;
    }
    this.tick();
    const sound = this.music;
    if (sound === null) {
      return false;
    }
    return sound.paused ? this.start(sound) : true;
  }

  pauseMusic() {
    this.musicWanted = false;
    for (const entry of this.tracks.values()) {
      entry.sound.pause();
    }
  }

  // Call as often as you like: it only acts when the answer changes.
  setMusicPlaying(playing) {
    if (playing && !this.musicWanted) {
      this.playMusic();
    } else if (!playing && this.musicWanted) {
      this.pauseMusic();
    }
  }

  // Browsers block sound until the player has pressed a key, so call this on a key press.
  retryMusic() {
    if (this.musicWanted && this.music !== null && this.music.paused) {
      this.start(this.music);
    } else if (this.musicWanted && this.music === null && this.wantedTrackId !== null) {
      this.playMusic();
    }
  }

  // Call once a frame: moves on to the wanted track once its file has loaded (the old piece plays on until
  // then), and fades one into the other.
  tick() {
    this.switchToWantedTrack();
    for (const [id, entry] of this.tracks) {
      const target = id === this.currentTrackId && this.musicWanted ? 1 : 0;
      if (entry.fade < target) {
        entry.fade = Math.min(target, entry.fade + 1 / MUSIC_FADE_FRAMES);
      } else if (entry.fade > target) {
        entry.fade = Math.max(target, entry.fade - 1 / MUSIC_FADE_FRAMES);
      }
      entry.sound.volume = this.trackVolume(id, entry);
      if (entry.fade === 0 && id !== this.currentTrackId && !entry.sound.paused) {
        entry.sound.pause();
      }
    }
  }

  switchToWantedTrack() {
    const id = this.wantedTrackId;
    if (id === undefined || id === this.currentTrackId) {
      return;
    }
    if (id === null) {
      this.currentTrackId = null; // silence: everything fades out
      return;
    }
    const entry = this.trackEntry(id);
    if (entry === null || !entry.ready) {
      return; // not loaded yet, or no sound to make
    }
    const audible = [...this.tracks.values()].some((other) => other !== entry && other.fade > 0);
    this.currentTrackId = id;
    entry.fade = audible ? entry.fade : 1; // the first piece starts at full volume, a later one fades in
    if (MUSIC_TRACKS[id].restart === true) {
      entry.sound.currentTime = 0;
    }
    entry.sound.volume = this.trackVolume(id, entry);
    if (this.musicWanted) {
      this.start(entry.sound);
    }
  }

  // The loop for a track, made the first time. Null when the id is not a track or no sound can be made. A
  // file that cannot be loaded puts the id in this.unavailable.
  trackEntry(id) {
    const existing = this.tracks.get(id);
    if (existing !== undefined) {
      return existing;
    }
    const track = Object.prototype.hasOwnProperty.call(MUSIC_TRACKS, id) ? MUSIC_TRACKS[id] : null;
    if (track === null) {
      return null;
    }
    const sound = this.load(track.file, 0);
    if (sound === null) {
      return null;
    }
    sound.loop = true;
    // Browser audio says when it can play, or that the file is not there. A stand-in with no events is ready.
    const canListen = typeof sound.addEventListener === "function";
    const entry = { sound, fade: 0, ready: !canListen };
    if (canListen) {
      sound.addEventListener("canplay", () => {
        entry.ready = true;
      });
      sound.addEventListener("error", () => {
        this.unavailable.add(id);
      });
    }
    this.tracks.set(id, entry);
    return entry;
  }

  trackVolume(id, entry) {
    const gain = MUSIC_TRACKS[id] !== undefined && MUSIC_TRACKS[id].gain !== undefined ? MUSIC_TRACKS[id].gain : 1;
    return this.settings.musicVolume * gain * entry.fade;
  }

  // Puts a changed music volume to use.
  applyVolume() {
    for (const [id, entry] of this.tracks) {
      entry.sound.volume = this.trackVolume(id, entry);
    }
  }

  // A sound ready to play, or null when the browser cannot make one.
  load(path, volume) {
    try {
      const sound = this.createSound(path);
      sound.volume = volume;
      return sound;
    } catch (error) {
      return null;
    }
  }

  // Plays a sound, and does nothing when audio is blocked.
  start(sound) {
    if (sound === null) {
      return false;
    }
    try {
      const result = sound.play();
      if (result) {
        result.catch(() => {});
      }
    } catch (error) {
      return false;
    }
    return true;
  }
}
