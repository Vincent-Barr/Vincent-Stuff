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
//   file      where the audio file is
//   gain      optional, 0 to 1: turns a loud track down so the pieces sit at about the same loudness
//   restart   optional, true: starts from the beginning each time it comes back (a boss theme), instead of
//             carrying on from where it was left
const MUSIC_TRACKS = Object.freeze({
  default: { name: "Default loop", file: "assets/audio/music.wav" },
  title: { name: "Title screen", file: "assets/music/title.mp3" },
  editor: { name: "Room editor", file: "assets/music/editor.mp3" },
  "overworld-first-meadow": { name: "First Meadow", file: "assets/music/overworld-first-meadow.mp3" },
  "overworld-autumn-hollow": { name: "Autumn Hollow", file: "assets/music/overworld-autumn-hollow.mp3" },
  "overworld-ashen-peak": { name: "Ashen Peak", file: "assets/music/overworld-ashen-peak.mp3" },
  dungeon: { name: "Dungeon", file: "assets/music/dungeon.mp3" },
  "dungeon-cave": { name: "Dungeon cave", file: "assets/music/dungeon-cave.mp3" },
  "dungeon-key": { name: "Key room", file: "assets/music/dungeon-key.mp3" },
  "dungeon-chest": { name: "Chest room", file: "assets/music/dungeon-chest.mp3" },
  boss: { name: "Boss", file: "assets/music/boss.mp3", restart: true },
  final: { name: "Final room", file: "assets/music/final.mp3" }
});

// Where each piece plays. The key says when, from general to specific; the value is a track id from
// MUSIC_TRACKS, or "none" for silence. The game looks for the most specific key that applies and uses
// the first one that has a track with a file, so a specific key only needs adding where something
// should sound different from the general one.
//
//   title                      the title screen and the menus before a run
//   editor                     the room editor (the editor's music button can pick any other track)
//   overworld                  walking around any overworld
//   overworld:<name>           one overworld, by the name in its template (first-meadow, autumn-hollow,
//                              ashen-peak)
//   house                      inside a house (otherwise the overworld's music carries on)
//   dungeon                    any dungeon room
//   dungeon:<kind>             one kind of dungeon room: start, normal, key, chest, boss or cave
//   dungeon:<dungeon>          one dungeon, by its name in lowercase with dashes (brick-dungeon,
//                              water-dungeon, fire-dungeon)
//   dungeon:<dungeon>:<kind>   one kind of room in one dungeon
//   boss                       while any boss is alive in the room you are in
//   boss:<Enemy>               one boss, by its key in ENEMY_TYPES: Ballrog, BrassWidow, DemonKnight,
//                              Guardener, MirrorSprite and MossWyrm (the dungeon bosses) and Archmage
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
  editor: "editor",
  "overworld:first-meadow": "overworld-first-meadow",
  "overworld:autumn-hollow": "overworld-autumn-hollow",
  "overworld:ashen-peak": "overworld-ashen-peak",
  dungeon: "dungeon",
  "dungeon:cave": "dungeon-cave",
  "dungeon:key": "dungeon-key",
  "dungeon:chest": "dungeon-chest",
  boss: "boss",
  final: "final"
});

const MUSIC_SILENT = "none"; // a value in MUSIC_ASSIGNMENTS, or the editor music choice, for no music
const FALLBACK_MUSIC_TRACK = "default"; // what plays when nothing more specific can
