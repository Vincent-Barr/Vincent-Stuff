// The pre-made rooms. The dungeon generator picks from this list, so every room in a run
// is one of these. The drawing decides the room's size AND where its doors are.
//
// To add a room: copy one block, give it a new name, and draw it. Every row must be the
// same length, and the outer ring must be all # except for the doors.
//
// Legend
//   #  wall            .  floor           o  pit        x  interior wall (an obstacle)
//   +  a door (on the outer wall only, always 2 tiles side by side)
//   =  the way out to the overworld (on the outer wall only, always 2 tiles side by side)
//   b  barrel (breakable, sometimes drops gold)   q  explosive powder keg
//   ^  spikes   !  fire trap (connected matching tiles form a traveling strip)
//   F  Shrine of Fury   W  Shrine of Swiftness   N  Shrine of Renewal (one shrine per room)
//   J  Jelly   M  Big Jelly (32x32; splits into two Jellies)   Z  Ghoul
//   S  Skeleton   B  Bat   E  Peeper Jr. (an eye turret)
//   D  Demon Knight (boss, 64x64)   U  Brass Widow (boss, 32x32 chassis)
//   g  Moss Wyrm (a flying serpent boss with a segmented body)
//   A  Rackette (a patrolling Blockette variant with a racket)
//   O  Bomb Bat (flies in, stops and explodes)
//   Q  Splash Jelly (freezes when hit with Ice; hit it frozen, or push it into a wall, and it shatters)
//   H  Digger (wanders, then shovels a boulder at you; the boulder breaks on walls and in pits)
//   R  Ballrog (a boss, 60x60; see wallSpikes on his room)
//   V  Guardener (a boss, 64x64; slams out radial shockwaves and summons radishes)
//   I  Radish (a fast summoned flier that moves like a Bat)
//   X  Hypno Jelly (sends out a ring that reverses controls)
//   m  Metal Jelly (slow, armored, and attacks with a jumping ground pound)
//   u  Mummy (collapses into a pile when beaten and gets up again; only a sword blow on the pile kills it)
//   s  Mirror Sprite (a boss, 32x32)
//   s  Mirror Sprite (a boss, 32x32)
//   K  Bouncer (a knight, 32x32)   T  Spark Bark (a tree, a stationary turret)
//   L  Blockette (patrols and blocks hits from the front; see patrols below)
//   P  purple Shadow Wizard   Y  yellow Shadow Wizard   G  green Shadow Wizard (32x32)
//   @  where the player starts (start rooms only, exactly one)
//   C  a treasure chest, on floor (leave plain floor below it for the weapon it holds)
//   k  a key, lying on the floor (key rooms only, exactly one). It opens a locked chest in the same
//      dungeon. Its color is given when the dungeon is built, so the same room can hold any color.
//   $  a locked chest, on floor (chest rooms only, exactly one). It opens only for a key of its color
//      and offers a choice of skills. Its color is given when the dungeon is built, and the matching
//      key is left lying in one of the dungeon's key rooms (see model/world/dungeon-locks.js).
//
// Walls can also stick out of the outer wall into the room, drawn with more #. They have wall
// art with sloped corners, so each one must be at least 2 tiles thick. Use x for anything thinner.
// Pits (o) are a drop: the player falls in and respawns at the door they came in through, and an
// enemy that is knocked over one dies. Leave a way round or across them, since the floor has to
// stay in one piece.
//
// Doors: draw as many as you like, on any wall. A door only opens when another room is placed
// against it with a matching door straight across; any door that isn't used stays a wall.
// The two tiles just inside a door must be plain floor (.). Doors can't be next to each other.
//
// The door to the next area: every boss room has one, drawn as two > side by side on the outer wall
// (not touching another door). It is shut like a door while the boss is alive and opens when the
// room is cleared, so the player can only go on once the boss is dead. Only boss rooms can have one.
//
// The way out to the overworld: every start room here has one, drawn as two = side by side on
// the outer wall (not touching a door). It is open from the start, whether or not another room is
// next to it. Like a door it needs plain floor just inside it. Only start rooms can have one.
//
// role: "start" (the first room), "boss" (the last room), "key" (holds a key, see k), "chest" (holds a
// locked chest, see $) or "normal" (everything else). A key room and a chest room are ordinary rooms
// in every other way: draw enemies, walls and pits in them as in any other. Each dungeon uses as many
// of each as it has locked chests (dungeon-definitions.js), so dungeon 1 uses one chest room and one
// key room, dungeon 2 two of each and dungeon 3 three.
//
// Compact form: in place of rows a room can give terrain and things (see room-format.js). That form
// has no limit on enemy types, lets fliers sit over pits, and is what the room editor exports.
//   h  a small heart berry (four make a new heart; each room gives its own only once per save)
//
// mapColor: optional [r, g, b], the room's color on the dungeon map in place of the one its role gets
// (boss rooms are red). The Moss Wyrm's room is green.
// Size: 8 to 80 tiles wide and 8 to 50 tall (ROOM_MAX_COLS and ROOM_MAX_ROWS). Every room needs at least one door.
// A boss room is picked by the dungeon's bossPool (dungeon-definitions.js), not by chance: the boss
// is chosen first, and then one of the rooms listed for it.
// Patrols: a room can give its Blockettes a route. Add  patrols: [ [ { col, row }, ... ], ... ]  after
// rows. Each route is a list of stops (the column and row of a floor tile, counting from 0 at the
// top left corner of the drawing), starts on the tile of the L that walks it, and goes through the
// stops in order, then back to the start, forever. It finds its own way between stops, round any
// walls and obstacles. A Blockette with no route walks with a wall, pit or obstacle on its right hand
// instead: round the edge of the room and round whatever stands in it.
//
// validateRoomTemplates() checks all of this, and the specs run it, so a mistake shows up as
// a failing spec with the room's name. Keep a 5x5 area around a D and a 3x3 area around a K or a G clear (the Demon Knight, the Bouncer and the green wizard are big).
// ROOM_TEMPLATES is the parts in templates/ joined in this order. The order matters: the dungeon
// generator shuffles these rooms with a seeded random source, so moving or inserting a room changes
// the dungeon that a given seed builds (a saved game rebuilds its dungeon from its seed).
const ROOM_TEMPLATES = [
  ...ROOM_TEMPLATES_START,
  ...ROOM_TEMPLATES_ENEMY,
  ...ROOM_TEMPLATES_TERRAIN,
  ...ROOM_TEMPLATES_KEY_CHEST,
  ...ROOM_TEMPLATES_MORE_ENEMY,
  ...ROOM_TEMPLATES_BOSS,
  ...ROOM_TEMPLATES_MUMMY,
  ...ROOM_TEMPLATES_LATER,
  ...ROOM_TEMPLATES_SECRET,
  ...ROOM_TEMPLATES_FOUNTAIN,
].map(expandRoomTemplate);
