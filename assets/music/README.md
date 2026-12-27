# Music

Drop music files in this folder. Nothing plays from here until a file is added, and a missing file is
skipped without any fuss: the game falls back to the next most general piece, and in the end to the
default loop (`assets/audio/music.wav`). So you can fill the slots one at a time, in any order.

## The slots the game has

|File|Plays|
|-|-|
|`title.mp3`|the title screen and credits|
|`file-select.mp3`|the file select screen and the character creator|
|`editor.mp3`|the room editor (its music button can pick any other piece)|
|`overworld-first-meadow.mp3`|the First Meadow overworld|
|`overworld-autumn-hollow.mp3`|the Autumn Hollow overworld|
|`overworld-ashen-peak.mp3`|the Ashen Peak overworld|
|`dungeon.mp3`|every dungeon room (start, normal and boss rooms until they get their own)|
|`dungeon-cave.mp3`|cave rooms|
|`dungeon-key.mp3`|rooms with a key|
|`dungeon-chest.mp3`|rooms with a chest|
|`boss.mp3`|while a boss is alive in the room you are in|
|`final.mp3`|the final room (before its boss, and after)|

The file names and the situations are listed in `src/model/music/music-tracks.js`. Any format the browser
plays works (mp3, ogg, wav, m4a): use another extension by changing the name in that file.

## Adding more, or changing what plays where

Everything is in `src/model/music/music-tracks.js`:

1. Put the file here.
2. Add a line for it to `MUSIC\\\_TRACKS` (an id, a name for the editor's music button, the file).
3. Add a line to `MUSIC\\\_ASSIGNMENTS` saying where it plays.

The radio in the corner of the screen shows each track's `title`, `artist` and `source` from that file.

A piece can be as specific as you like: one dungeon (`dungeon:ember-vault`), one kind of room in one
dungeon (`dungeon:sunken-crypt:key`), one boss (`boss:Ballrog`), the house you walk into, the death screen
(`dead`) or the completion screen (`victory`). The game uses the most specific line that applies. The comment
above `MUSIC\\\_ASSIGNMENTS` lists every key. Use `"none"` as the track for silence.

## Tips

* A loud track next to a quiet one is jarring: give the loud one a `gain` below 1 in `MUSIC\\\_TRACKS`.
* Music that loops cleanly (the end flows into the start) sounds best, because every piece repeats.
* A piece you leave carries on from where it stopped when you come back; give a boss theme `restart: true`
to start it from the beginning each time.
* Keep the files small (a few MB each, mp3 or ogg rather than wav): they load when first needed.
* Add a line to `assets/CREDITS.md` for every track you did not make: title, creator, source, license.

## Where to find music

Check each track's license before you add it, and credit it as the license asks. Places with music that is
free to use in games include OpenGameArt (opengameart.org, with the license on each page, CC0 and CC-BY are
the common ones), Kevin MacLeod's incompetech.com (CC-BY), the Free Music Archive (freemusicarchive.org, each
track has its own license) and itch.io asset packs.

