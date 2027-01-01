// Sound effects and the music, with HTML audio so they also work from a file:// page. No p5 drawing calls.
// Load after settings.js and music-tracks.js.

// The file of each sound the game makes.
const SFX_FOLDER = "assets/audio/zelda/"; // the Link's Awakening sounds, under their own file names
const SFX = Object.freeze({
  swing: SFX_FOLDER + "Owl flap - Boomerang Swing.wav",
  hit: SFX_FOLDER + "Enemy Hit.wav",
  shoot: SFX_FOLDER + "Master Sword Beam.wav",
  needle: SFX_FOLDER + "Text (Part).wav", // a tiny low tick, since it repeats very fast
  hurt: SFX_FOLDER + "Bump.wav",
  pickup: SFX_FOLDER + "Item get.wav",
  chest: SFX_FOLDER + "Door unlock - Treasure Open.wav",
  menu: SFX_FOLDER + "Menu Select.wav",
  menu_pick: SFX_FOLDER + "Menu Pick.wav",
  error: SFX_FOLDER + "Error.wav",
  pause_open: SFX_FOLDER + "Pause Menu Open.wav",
  pause_close: SFX_FOLDER + "Pause Menu Close.wav",
  text: SFX_FOLDER + "Text.wav",
  text_done: SFX_FOLDER + "Text complete.wav",
  coin: SFX_FOLDER + "Rupee Get.wav",
  heal: SFX_FOLDER + "Heart Collect.wav",
  heart_berry: SFX_FOLDER + "Heart Container Collected.wav",
  key: SFX_FOLDER + "Treasure Get (Small).wav",
  drop: SFX_FOLDER + "Metal object land.wav",
  secret: SFX_FOLDER + "Hidden Treasure.wav",
  learn: SFX_FOLDER + "Treasure Get (Big).wav",
  jump: SFX_FOLDER + "Jump.wav",
  dash: SFX_FOLDER + "Land - Pegasus Boots part.wav",
  skill: SFX_FOLDER + "Magic Sprinkle.wav",
  switch_weapon: SFX_FOLDER + "Power Lift.wav",
  splash: SFX_FOLDER + "Entering water.wav",
  fall: SFX_FOLDER + "Fall 1.wav",
  death: SFX_FOLDER + "Death.wav",
  low_health: SFX_FOLDER + "HP Low.wav",
  enemy_kill: SFX_FOLDER + "Enemy Kill.wav",
  boss_defeat: SFX_FOLDER + "Heart Container (Complete Heart Pieces).wav",
  room_clear: SFX_FOLDER + "One-Way Door.wav",
  explosion: SFX_FOLDER + "Bomb - Intro Lightning.wav",
  bomb_place: SFX_FOLDER + "Poke 1.wav",
  smash: SFX_FOLDER + "Object Smash.wav",
  burn: SFX_FOLDER + "Ignition.wav",
  crash: SFX_FOLDER + "Wall crash - Darknut Statue Stomp.wav",
  reflect: SFX_FOLDER + "Clank.wav",
  block: SFX_FOLDER + "Shield.wav",
  door: SFX_FOLDER + "Door.wav",
  stairs: SFX_FOLDER + "Stairs.wav",
  dungeon_enter: SFX_FOLDER + "Dungeon Opening 1.wav",
  warp: SFX_FOLDER + "Warp Tile.wav",
  victory: SFX_FOLDER + "Treasure Get (Big).wav",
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
const SFX_GAIN = Object.freeze({widow_mechanical_footstep: .32, widow_steam: .20, widow_armor_block: .55, widow_fire_windup: .55, widow_dash_windup: .55, needle: .35});
// Sounds cut off after this many seconds, for files too long for how often they play.
const SFX_MAX_SECONDS = Object.freeze({swing: .3});
const MUSIC_FADE_FRAMES = 45; // how long a piece of music takes to fade out, in frames
const MUSIC_LOOP_LEAD = 0.025; // seconds early the repeat starts, to cover the time play() takes
const MUSIC_LOOP_PREPARE = 5; // seconds before the end that the repeat's copy of the file is made ready

// A piece of music played with Web Audio, which repeats it to the exact sample. It offers the parts of
// HTML audio that GameAudio uses. It needs fetch, so it only works when the game is served (not file://).
class BufferedMusic {
  constructor(context, track) {
    this.context = context;
    this.track = track;
    this.gain = context.createGain();
    this.gain.connect(context.destination);
    this.buffer = null;
    this.source = null; // the node that is playing, or null
    this.position = 0; // where to carry on from, in seconds
    this.startedAt = 0; // context time at which position 0 would have played
    this.listeners = {};
    fetch(track.file)
      .then((response) => {
        if (!response.ok) {
          throw new Error(response.status);
        }
        return response.arrayBuffer();
      })
      .then((data) => context.decodeAudioData(data))
      .then((buffer) => {
        this.buffer = buffer;
        this.emit("canplay");
      })
      .catch(() => this.emit("error"));
  }

  addEventListener(name, listener) {
    this.listeners[name] = listener;
  }

  emit(name) {
    if (this.listeners[name] !== undefined) {
      this.listeners[name]();
    }
  }

  // Also true while the browser is still blocking sound, so that a key press tries again.
  get paused() {
    return this.source === null || this.context.state !== "running";
  }

  get volume() {
    return this.gain.gain.value;
  }

  set volume(value) {
    this.gain.gain.value = value;
  }

  get loopStart() {
    return this.track.loopStart || 0;
  }

  get loopEnd() {
    return Math.min(this.track.loopEnd || this.buffer.duration, this.buffer.duration);
  }

  get currentTime() {
    if (this.source === null) {
      return this.position;
    }
    const time = this.context.currentTime - this.startedAt;
    if (time < this.loopEnd) {
      return time;
    }
    return this.loopStart + ((time - this.loopStart) % (this.loopEnd - this.loopStart));
  }

  set currentTime(value) {
    const playing = this.source !== null;
    this.stop();
    this.position = value;
    if (playing) {
      this.play();
    }
  }

  play() {
    const resumed = this.context.resume();
    if (this.source === null && this.buffer !== null) {
      const source = this.context.createBufferSource();
      source.buffer = this.buffer;
      source.loop = true;
      source.loopStart = this.loopStart;
      source.loopEnd = this.loopEnd;
      source.connect(this.gain);
      source.start(0, this.position);
      this.startedAt = this.context.currentTime - this.position;
      this.source = source;
    }
    return resumed;
  }

  pause() {
    this.position = this.currentTime;
    this.stop();
  }

  stop() {
    if (this.source !== null) {
      this.source.stop();
      this.source.disconnect();
      this.source = null;
    }
  }
}

class GameAudio {
  // settings is read each time, so a changed volume counts at once. Specs pass their own
  // createSound to stand in for the browser's audio.
  constructor(settings, createSound) {
    this.settings = settings;
    this.createSound = createSound || ((path) => new Audio(path));
    // Web Audio for the music when the game is served; null means HTML audio (file:// pages and specs)
    const served = typeof location !== "undefined" && location.protocol.startsWith("http");
    this.context = !createSound && served && typeof AudioContext !== "undefined" ? new AudioContext() : null;
    this.tracks = new Map(); // track id -> { sound, fade, ready }, made the first time a track is wanted
    this.unavailable = new Set(); // ids of tracks whose file would not load; the game picks something else
    this.wantedTrackId = undefined; // what setMusicTrack asked for: an id, null for silence, undefined for nothing yet
    this.currentTrackId = null; // the track that is playing or fading in
    this.musicWanted = false; // true while the music should be playing, even if it is blocked
    this.fadeFrames = MUSIC_FADE_FRAMES; // how long the piece now fading out takes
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
    const started = this.start(sound);
    if (started && SFX_MAX_SECONDS[name] !== undefined) {
      setTimeout(() => sound.pause(), SFX_MAX_SECONDS[name] * 1000);
    }
    return started;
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
  // then). The new piece starts at full volume while the old one fades out.
  tick() {
    this.switchToWantedTrack();
    for (const [id, entry] of this.tracks) {
      const target = id === this.currentTrackId && this.musicWanted ? 1 : 0;
      if (entry.fade < target) {
        entry.fade = target; // no fade in
      } else if (entry.fade > target) {
        entry.fade = Math.max(target, entry.fade - 1 / this.fadeFrames);
      }
      this.loopTrack(id, entry);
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
    this.currentTrackId = id;
    entry.fade = 1;
    entry.sound.currentTime = MUSIC_TRACKS[id].start || 0; // a piece always starts over when the game comes back to it
    entry.sound.volume = this.trackVolume(id, entry);
    if (this.musicWanted) {
      this.start(entry.sound);
    }
  }

  // A browser's own looping leaves a gap, so just before the end of the loop a second copy of the file,
  // already waiting at the loop's start, takes over. sound.loop stays on in case no frame comes in time.
  loopTrack(id, entry) {
    const track = MUSIC_TRACKS[id];
    const sound = entry.sound;
    if (typeof BufferedMusic === "function" && sound instanceof BufferedMusic) {
      return; // it loops by itself
    }
    const end = track.loopEnd || sound.duration;
    if (sound.paused || !Number.isFinite(end)) {
      return;
    }
    const left = end - sound.currentTime;
    if (left > MUSIC_LOOP_PREPARE) {
      return;
    }
    const from = track.loopStart || 0;
    if (entry.spare === undefined) {
      entry.spare = this.load(track.file, 0);
      if (entry.spare !== null) {
        entry.spare.loop = true;
        entry.spare.currentTime = from;
      }
    }
    if (left > MUSIC_LOOP_LEAD) {
      return;
    }
    const next = entry.spare;
    if (next === null) {
      sound.currentTime = from;
      return;
    }
    next.volume = this.trackVolume(id, entry);
    this.start(next);
    sound.pause();
    sound.currentTime = from; // ready for the time after
    entry.sound = next;
    entry.spare = sound;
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
    const sound = this.context === null ? this.load(track.file, 0) : new BufferedMusic(this.context, track);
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
