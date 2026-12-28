describe("GameAudio", function () {
  // Stands in for the browser's Audio. play() is refused when blocked is true.
  let made;
  let blocked;
  let settings;
  let audio;

  function fakeSound(path) {
    const sound = {
      path,
      volume: 1,
      loop: false,
      paused: true,
      plays: 0,
      play() {
        this.plays++;
        if (blocked) {
          return Promise.reject(new Error("blocked"));
        }
        this.paused = false;
        return Promise.resolve();
      },
      pause() {
        this.paused = true;
      }
    };
    made.push(sound);
    return sound;
  }

  beforeEach(function () {
    made = [];
    blocked = false;
    settings = { ...DEFAULT_SETTINGS };
    audio = new GameAudio(settings, fakeSound);
  });

  it("maps every event to a file", function () {
    for (const name of ["swing", "hit", "shoot", "hurt", "pickup", "chest", "menu"]) {
      expect(SFX[name]).toMatch(/^assets\/audio\/zelda\/[^\/]+\.wav$/);
    }
  });

  it("plays effects and music at their own settings volume", function () {
    settings.sfxVolume = 0.3;
    settings.musicVolume = 0.6;
    audio.playSfx("hit");
    audio.playMusic();
    expect(made.map((s) => s.volume)).toEqual([0.3, 0.6]);
  });

  it("plays no effect at volume 0", function () {
    settings.sfxVolume = 0;
    expect(audio.playSfx("hit")).toBe(false);
    expect(made.length).toBe(0);
  });

  it("changes the music volume at once", function () {
    audio.playMusic();
    settings.musicVolume = 0;
    audio.applyVolume();
    expect(audio.music.volume).toBe(0);
  });

  it("ignores a sound name it does not have", function () {
    expect(audio.playSfx("trumpet")).toBe(false);
    expect(made.length).toBe(0);
  });

  it("handles blocked play, and starts the music on a later key press", async function () {
    blocked = true;
    audio.playSfx("hit");
    audio.playMusic();
    await Promise.resolve();
    expect(audio.music.paused).toBe(true);
    blocked = false;
    audio.retryMusic();
    expect(audio.music.paused).toBe(false);
  });

  it("does nothing when the browser cannot make or play audio", function () {
    const broken = new GameAudio(settings, () => {
      throw new Error("no audio");
    });
    expect(broken.playSfx("hit")).toBe(false);
    expect(broken.playMusic()).toBe(false);
    expect(() => broken.pauseMusic()).not.toThrow();
  });

  it("loops one music track, and pauses and resumes it", function () {
    audio.setMusicPlaying(true);
    audio.setMusicPlaying(true);
    expect(audio.music.loop).toBe(true);
    expect(audio.music.plays).toBe(1);
    audio.setMusicPlaying(false);
    expect(audio.music.paused).toBe(true);
    audio.retryMusic(); // a key press on the pause menu must not restart it
    expect(audio.music.paused).toBe(true);
    audio.setMusicPlaying(true);
    expect(audio.music.paused).toBe(false);
    expect(made.length).toBe(1);
  });

  it("keeps the run on hold in the settings opened from the pause menu", function () {
    const game = new Game();
    game.openSettings();
    expect(game.isRunOnHold()).toBe(false);
    game.state = GAME_STATES.PLAYING;
    game.pause();
    expect(game.isRunOnHold()).toBe(true);
    game.openSettings();
    expect(game.isRunOnHold()).toBe(true);
  });
});

describe("Run sounds", function () {
  const none = new p5.Vector(0, 0);
  let run;

  beforeEach(function () {
    const room = new NormalRoom(0, 0, 640, 400);
    const dungeon = { start: room, rooms: [room] };
    room.getPlayerSpawn = () => ({ x: 300, y: 200 });
    room.getOverworldExitAt = () => false;
    room.getOnwardDoorAt = () => false;
    run = new Run(dungeon, "Fire", "Tall", DEFAULT_APPEARANCE);
  });

  it("names a swing once, on the frame it starts", function () {
    run.update({ move: none, fire: none, melee: true });
    expect(run.sounds).toEqual(["swing"]);
    run.update({ move: none, fire: none, melee: true });
    expect(run.sounds).toEqual([]);
  });

  it("names a shot", function () {
    run.update({ move: none, fire: new p5.Vector(1, 0) });
    expect(run.sounds).toContain("shoot");
  });

  it("names a pickup", function () {
    run.room.items.push(new ItemDrop(run.player.pos.x, run.player.pos.y,
      createCatalogItem("HealthPotion")));
    run.update({ move: none, fire: none });
    expect(run.sounds).toContain("pickup");
  });

  it("names a hit and damage to the player", function () {
    run.recordHit(new NormalRoom(0, 0, 64, 64), 0, true);
    expect(run.sounds).toEqual([]);
    run.recordHit({ getCenter: () => new p5.Vector(0, 0) }, 1, true);
    expect(run.sounds).toEqual(["hit"]);
    run.enemyProjectiles.push({
      alive: true,
      damage: 1,
      vel: new p5.Vector(1, 0),
      z: 0,
      height: 8,
      update() {},
      getBounds: () => run.player.getBounds()
    });
    run.update({ move: none, fire: none });
    expect(run.sounds).toContain("hurt");
  });
});

describe("GameAudio music tracks", function () {
  // A stand-in for the browser's Audio that, like the real one, says when it can play or has failed.
  let made;
  let settings;
  let audio;

  function fakeSound(path) {
    const listeners = {};
    const sound = {
      path,
      volume: 1,
      loop: false,
      paused: true,
      currentTime: 7,
      addEventListener(name, callback) {
        listeners[name] = callback;
      },
      fire(name) {
        listeners[name]();
      },
      play() {
        this.paused = false;
        return Promise.resolve();
      },
      pause() {
        this.paused = true;
      }
    };
    made.push(sound);
    return sound;
  }
  const loaded = (sound) => sound.fire("canplay");
  const soundFor = (id) => made.find((sound) => sound.path === MUSIC_TRACKS[id].file);
  const frames = (n) => {
    for (let i = 0; i < n; i++) audio.tick();
  };

  beforeEach(function () {
    made = [];
    settings = { ...DEFAULT_SETTINGS, musicVolume: 0.8 };
    audio = new GameAudio(settings, fakeSound);
  });

  it("plays the file of the track it is asked for, looped, once the file has loaded", function () {
    audio.setMusicTrack("title");
    audio.playMusic();
    expect(made.length).toBe(1);
    expect(made[0].path).toBe(MUSIC_TRACKS.title.file);
    expect(made[0].loop).toBe(true);
    expect(made[0].paused).toBe(true); // still loading
    loaded(made[0]);
    audio.tick();
    expect(made[0].paused).toBe(false);
    expect(made[0].volume).toBeCloseTo(0.8);
    expect(audio.currentTrackId).toBe("title");
  });

  it("plays the default loop when no track has been asked for", function () {
    audio.playMusic();
    expect(made[0].path).toBe(MUSIC_TRACKS[FALLBACK_MUSIC_TRACK].file);
  });

  it("keeps the old piece playing until the new one has loaded, then fades the old one out", function () {
    audio.setMusicTrack("title");
    audio.playMusic();
    loaded(made[0]);
    audio.tick();
    audio.setMusicTrack("dungeon");
    frames(5);
    const title = soundFor("title");
    const dungeon = soundFor("dungeon");
    expect(audio.currentTrackId).toBe("title"); // the new file is still loading
    expect(title.paused).toBe(false);

    loaded(dungeon);
    audio.tick();
    expect(audio.currentTrackId).toBe("dungeon");
    expect(dungeon.paused).toBe(false);
    frames(MUSIC_FADE_FRAMES / 2);
    expect(dungeon.volume).toBeCloseTo(0.8); // no fade in
    expect(title.volume).toBeGreaterThan(0);
    expect(title.volume).toBeLessThan(0.8);
    expect(title.paused).toBe(false);
    frames(MUSIC_FADE_FRAMES);
    expect(dungeon.volume).toBeCloseTo(0.8);
    expect(title.volume).toBe(0);
    expect(title.paused).toBe(true); // faded out, so stopped
  });

  it("starts a piece over when it comes back, with the same sound", function () {
    audio.setMusicTrack("title");
    audio.playMusic();
    loaded(made[0]);
    frames(2);
    audio.setMusicTrack("dungeon");
    audio.tick();
    loaded(soundFor("dungeon"));
    frames(MUSIC_FADE_FRAMES + 2);
    soundFor("title").currentTime = 42;
    audio.setMusicTrack("title");
    frames(2);
    expect(made.filter((sound) => sound.path === MUSIC_TRACKS.title.file).length).toBe(1);
    expect(soundFor("title").currentTime).toBe(0);
    expect(audio.currentTrackId).toBe("title");
  });

  it("notes a file that will not load, so the game can pick another track", function () {
    audio.setMusicTrack("dungeon-cave");
    audio.playMusic();
    expect(audio.unavailable.has("dungeon-cave")).toBe(false);
    soundFor("dungeon-cave").fire("error");
    expect(audio.unavailable.has("dungeon-cave")).toBe(true);
    expect(audio.currentTrackId).toBe(null); // nothing was playing yet
  });

  it("goes on with the old piece when the new one's file is missing", function () {
    audio.setMusicTrack("title");
    audio.playMusic();
    loaded(made[0]);
    audio.tick();
    audio.setMusicTrack("dungeon-cave");
    frames(3);
    soundFor("dungeon-cave").fire("error");
    frames(3);
    expect(audio.currentTrackId).toBe("title");
    expect(soundFor("title").paused).toBe(false);
    expect(soundFor("title").volume).toBeCloseTo(0.8);
  });

  it("fades out to silence, and a key press does not bring the music back", function () {
    audio.setMusicTrack("title");
    audio.playMusic();
    loaded(made[0]);
    audio.tick();
    audio.setMusicTrack(null);
    frames(MUSIC_FADE_FRAMES + 2);
    expect(made[0].paused).toBe(true);
    audio.retryMusic();
    expect(made[0].paused).toBe(true);
    expect(made.length).toBe(1);
  });

  it("pauses every piece, and plays the current one again on resume", function () {
    audio.setMusicTrack("title");
    audio.setMusicPlaying(true);
    loaded(made[0]);
    audio.tick();
    audio.setMusicPlaying(false);
    expect(made[0].paused).toBe(true);
    audio.setMusicPlaying(true);
    expect(made[0].paused).toBe(false);
    frames(MUSIC_FADE_FRAMES);
    expect(made[0].volume).toBeCloseTo(0.8);
  });

  it("puts a changed volume to use on every piece at once", function () {
    audio.setMusicTrack("title");
    audio.playMusic();
    loaded(made[0]);
    frames(2);
    audio.setMusicTrack("dungeon");
    audio.tick();
    loaded(soundFor("dungeon"));
    frames(MUSIC_FADE_FRAMES + 2);
    settings.musicVolume = 0.4;
    audio.applyVolume();
    expect(soundFor("dungeon").volume).toBeCloseTo(0.4);
    expect(soundFor("title").volume).toBe(0);
  });

  it("ignores a track id it does not have", function () {
    audio.setMusicTrack("no-such-track");
    expect(audio.playMusic()).toBe(false);
    expect(made.length).toBe(0);
  });
});

describe("GameAudio looping", function () {
  it("hands over to a second copy at the loop's end, from the loop's start", function () {
    const made = [];
    const audio = new GameAudio({ ...DEFAULT_SETTINGS, musicVolume: 0.8 }, () => {
      const sound = { paused: true, currentTime: 0, play() { this.paused = false; }, pause() { this.paused = true; } };
      made.push(sound);
      return sound;
    });
    audio.setMusicTrack("dungeon");
    audio.playMusic();
    expect(made.length).toBe(2); // the spare is prepared while the track starts
    made[0].currentTime = MUSIC_TRACKS.dungeon.loopEnd;
    audio.tick();
    expect(made.length).toBe(2);
    expect(made[0].paused).toBe(true);
    expect(made[1].paused).toBe(false);
    expect(made[1].currentTime).toBe(MUSIC_TRACKS.dungeon.loopStart);
    expect(audio.music).toBe(made[1]);
  });

  it("keeps the current copy playing until the next copy confirms playback", async function () {
    const made = [];
    let confirmPlayback;
    const audio = new GameAudio({ ...DEFAULT_SETTINGS, musicVolume: 0.8 }, () => {
      const sound = {
        paused: true,
        currentTime: 0,
        play() {
          this.paused = false;
          if (made.length === 2) {
            return new Promise((resolve) => { confirmPlayback = resolve; });
          }
        },
        pause() { this.paused = true; }
      };
      made.push(sound);
      return sound;
    });
    audio.setMusicTrack("dungeon");
    audio.playMusic();
    made[0].currentTime = MUSIC_TRACKS.dungeon.loopEnd;
    audio.tick();

    expect(made[0].paused).toBe(false);
    expect(audio.music).toBe(made[0]);
    confirmPlayback();
    await Promise.resolve();
    expect(made[0].paused).toBe(true);
    expect(audio.music).toBe(made[1]);
  });
});
