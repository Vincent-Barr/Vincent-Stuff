// The music the game can play, and where each piece is used. This is the file to edit to change the music:
//
//   1. Put the audio file in assets/music/ (any format the browser plays: mp3, ogg, wav, m4a...).
//   2. Add a line to MUSIC_TRACKS naming it.
//   3. Add a line to MUSIC_ASSIGNMENTS saying where it plays.
//
// A file that is missing is skipped without a fuss: the game falls back to the next most general piece
// (see musicContextsFor in music-context.js), and in the end to the "default" loop. So you can fill the
// slots one at a time. No p5 drawing calls.

// Every piece of music. id is what MUSIC_ASSIGNMENTS and the editor's music button use.
//   name      what the editor's music button shows
//   title, artist, source
//             optional, what the radio shows (source is the game or album)
//   loopStart, loopEnd
//             optional, in seconds: after reaching loopEnd the track repeats from loopStart. Without them
//             the whole file repeats. Use them to skip silence or a fade-out at the end of a file
//   start     optional, in seconds: where the first play begins, to skip silence at the start
//   file      where the audio file is
//   gain      optional, 0 to 1: turns a loud track down so the pieces sit at about the same loudness
const MUSIC_TRACKS = Object.freeze({
  default: { name: "Default loop", file: "assets/audio/music.wav",
    title: "Default Loop", artist: "The Mage Quest team", source: "Mage Quest" },
  title: { name: "Title screen", file: "assets/music/title.mp3" },
  "file-select": { name: "File select", file: "assets/music/file-select.mp3",
    title: "Stage Select (Stage 2)", artist: "Masaya Matsuura, Naoto Sugai, Ryo Watanabe, Yoshihisa Suzuki", source: "Parappa the Rapper 2",
    loopStart: 0.0, loopEnd: 9.599 },
  editor: { name: "Room editor", file: "assets/music/editor.mp3",
    title: "Prisma Café", artist: "Takeru Kanazaki, Fumihiro Isobe", source: "Paper Mario: Color Splash",
    loopStart: 7.094, loopEnd: 88.761 },
  "overworld1": { name: "Overworld 1", file: "assets/music/overworld1.mp3",
    title: "A Gentle Breeze at Cavi Cape", artist: "Yoko Shimomura", source: "Mario & Luigi: Bowser's Inside Story",
    loopStart: 7.621, loopEnd: 73.058 },
  "overworld2": { name: "Overworld 2", file: "assets/music/overworld2.mp3",
    title: "Mission Failed", artist: "Jun Ishikawa", source: "Kirby's Dream Land 3",
    loopStart: 0.0, loopEnd: 36.476 },
  "overworld3": { name: "Overworld 3", file: "assets/music/overworld3.mp3",
    title: "Iceberg Map", artist: "Jun Ishikawa", source: "Kirby's Dream Land 3",
    loopStart: 0.0, loopEnd: 34.855 },
  // Night versions. Until a file is there, that overworld keeps its daytime music after dark.
  "overworld1-night": { name: "Overworld 1 (night)", file: "assets/music/overworld1-night.mp3" },
  "overworld2-night": { name: "Overworld 2 (night)", file: "assets/music/overworld2-night.mp3" },
  "overworld3-night": { name: "Overworld 3 (night)", file: "assets/music/overworld3-night.mp3" },
  dungeon: { name: "Dungeon", file: "assets/music/dungeon.mp3",
    title: "Fortress", artist: "Tomoya Tomita, Misaki Asada", source: "Yoshi's Woolly World",
    loopStart: 13.458, loopEnd: 85.233 },
  "dungeon-cave": { name: "Dungeon cave", file: "assets/music/dungeon-cave.mp3" },
  "dungeon-key": { name: "Key room", file: "assets/music/dungeon-key.mp3" },
  "dungeon-chest": { name: "Chest room", file: "assets/music/dungeon-chest.mp3" },
  "water-dungeon": { name: "Water Dungeon", file: "assets/music/waterdungeon.mp3",
    title: "Dire, Dire Docks", artist: "Koji Kondo", source: "Super Mario 64",
    loopStart: 0.0, loopEnd: 174.082 },
  "fire-dungeon": { name: "Fire Dungeon", file: "assets/music/firedungeon.mp3",
    title: "Lava Path", artist: "Mahito Yokota", source: "Super Mario Galaxy",
    loopStart: 2.856, loopEnd: 71.427 },
  boss: { name: "Boss", file: "assets/music/boss.mp3" },
  bosspuzzle: { name: "Puzzling Boss", file: "assets/music/bosspuzzle.mp3" },
  bossdifficult: { name: "Threatening Boss", file: "assets/music/bossdifficult.mp3" },
  final: { name: "Final room", file: "assets/music/final.mp3" }
});

// Where each piece plays. The key says when, from general to specific; the value is a track id from
// MUSIC_TRACKS, or "none" for silence. The game looks for the most specific key that applies and uses
// the first one that has a track with a file, so a specific key only needs adding where something
// should sound different from the general one.
//
//   title                      the title screen and credits
//   file-select                the file select screen and the character creator
//   editor                     the room editor (the editor's music button can pick any other track)
//   overworld                  walking around any overworld
//   overworld:<name>           one overworld, by the name in its template (overworld-1, overworld-2,
//                              overworld-3)
//   overworld:<name>:night     that overworld after dark
//   overworld:night            any overworld after dark that has no night piece of its own
//   house                      inside a house (otherwise the overworld's music carries on)
//   dungeon                    any dungeon room
//   dungeon:<kind>             one kind of dungeon room: start, normal, key, chest, boss or cave
//   dungeon:<dungeon>          one dungeon, by its name in lowercase with dashes (brick-dungeon,
//                              water-dungeon, fire-dungeon)
//   dungeon:<dungeon>:<kind>   one kind of room in one dungeon
//   boss                       while any boss is alive in the room you are in
//   boss:<Enemy>               one boss, by its key in ENEMY_TYPES: Ballrog, BrassWidow, DemonKnight,
//                              Guardener, Duplicannon and MossWyrm (the dungeon bosses) and Archmage
//                              (the final room). A boss's music starts when you enter its room.
//   final                      the final room
//   dead                       the death screen (without a line here, the room's music carries on)
//   victory                    the completion screen (the same)
//
// Examples:
//   "boss:BrassWidow": "brass-widow-theme",   (after adding that track to MUSIC_TRACKS)
//   "dungeon:fire-dungeon": "fire-dungeon",
//   "dead": "none",
const MUSIC_ASSIGNMENTS = Object.freeze({
  title: "title",
  "file-select": "file-select",
  editor: "editor",
  "overworld:overworld-1": "overworld1",
  "overworld:overworld-2": "overworld2",
  "overworld:overworld-3": "overworld3",
  "overworld:overworld-1:night": "overworld1-night",
  "overworld:overworld-2:night": "overworld2-night",
  "overworld:overworld-3:night": "overworld3-night",
  dungeon: "dungeon",
  "dungeon:water-dungeon": "water-dungeon",
  "dungeon:cave": "dungeon-cave",
  "dungeon:key": "dungeon-key",
  "dungeon:chest": "dungeon-chest",
  // Each boss's own piece. A boss whose file is missing gets "boss" instead.
  boss: "boss",
  "boss:Guardener": "boss",
  "boss:MossWyrm": "boss",
  "boss:DemonKnight": "boss",
  "boss:Ballrog": "bosspuzzle",
  "boss:Duplicannon": "bosspuzzle",
  "boss:BrassWidow": "bossdifficult",
  "boss:Archmage": "bossdifficult",
  final: "final"
});

const MUSIC_SILENT = "none"; // a value in MUSIC_ASSIGNMENTS, or the editor music choice, for no music
const FALLBACK_MUSIC_TRACK = "default"; // what plays when nothing more specific can
