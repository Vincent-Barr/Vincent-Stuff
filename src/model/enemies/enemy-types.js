// What each kind of enemy is: stats and which behaviors it uses. What it looks like is in
// src/view/enemy-art.js.
// Model code: no p5 drawing calls. To add an enemy, add a row to ENEMY_TYPES. A new row is
// checked by validateEnemyTypes() and by spec/enemy-contract.spec.js with no new specs.
//
// Fields:
//   length, width  hitbox in pixels. The art is drawn to fit it.
//   speed          pixels per frame at 60 fps (0 for a turret)
//   maxHealth      health when spawned
//   rewardHealth   optional, the health its gold and Thrills are worked out from (default maxHealth)
//   detectionRange pixels. It only acts when the player is this close.
//   contactDamage  damage when it touches the player
//   move           a key of ENEMY_MOVES (enemy-moves.js (the moves) and enemy-attacks.js (the attacks)). Hopping and bouncing moves go
//                  straight at the player through anything. The others follow the tiles around
//                  walls. Every other enemy needs a clear line of sight to shoot or to use
//                  sightSpeed. "fuse" needs chaseFrames, slowFrames, stopFrames and explodes: true.
//   knockbackTaken how much of a hit's or contact's shove moves it: 1 is normal, above 1 is
//                  sensitive, below 1 resists and 0 cannot be moved. A weapon's knockback is
//                  multiplied by this.
//   deflects       optional, true for an enemy that knocks projectiles back instead of taking damage.
//   swingFrames    how long a deflecting enemy stays still after turning to a projectile.
//   damageOnlyFrom optional, the only source allowed to damage this enemy ("wallSpikes").
//   explodes       optional, true if it explodes when it dies.
//   facing         optional. "travel" means the enemy faces the way it walks instead of turning to
//                  the player, and only turns to the player to attack. Needed by anything whose
//                  front matters (a shield) or that walks about without chasing.
//   blocksFront    optional, true for an enemy that shrugs off any hit coming at its front (a hit
//                  that lands on its back or its sides still hurts). It needs facing "travel".
//   patrol         only for move "patrol": either "follow" or a list of { dx, dy } tile offsets
//                  from where the enemy spawned. "follow" walks with the wall, a pit or an obstacle
//                  on its right hand: straight on until something is in the way, then round the
//                  edge of it, forever. A list is a route: it walks to each stop in turn, along the
//                  tiles, and loops forever (a leg it cannot reach is skipped). An enemy can have
//                  its own route (enemy.patrolPath), and a room template can give one to each
//                  patroller it draws (see "patrols" in room-templates.js). A route wins over type.patrol.
//   flies          optional, true for an enemy that crosses pits and never falls into one.
//                  Other enemies keep out of pits, and die if a shove carries them over one
//                  (bosses are too big to fall).
//   vision         optional. "line" means it only sees the player along the row or column of
//                  tiles it faces, up to detectionRange away. It faces the way it walks, and
//                  runs to the spot where it last saw the player. Left out, it senses a circle.
//   sightSpeed     optional, wanderChase only: the speed of a charge, which starts the moment the
//                  player is in sight and lasts until it reaches the spot where it last saw them
//                  (even if they have since moved or slipped out of sight). Must be at least
//                  speed, which is the speed of hunting a spot it did not charge to.
//   sightAccel     optional, with sightSpeed: pixels per frame the speed rises by each frame of a
//                  charge, from the hunting speed up to sightSpeed. Left out, it is instant.
//   attack         null, or { kind, cooldown, damage, ... }. kind is a key of ENEMY_ATTACKS.
//                  shoot also needs speed and color, and may have count and spread (degrees),
//                  windup (frames of shaking before the shot, aim locked at the start),
//                  lead (0 to 1, how far ahead of a walking player to aim), aimSteps (the aim
//                  snaps to this many evenly spaced directions, 8 for the four cardinals and
//                  four diagonals), inLine (true: with aimSteps, only shoot when the player is
//                  standing in the path the snapped shot would fly along, so it never misses
//                  by shooting along a side while the player is off at an angle) and stare
//                  (frames the player must stay in sight before the enemy shoots; losing sight
//                  starts the count again).
//                  A shoot may have symbols: a list of names, one of which each shot is given (shot.symbol,
//                  picked with enemy.rng, never the same twice in a row), so the art can draw a
//                  different picture for each shot (see projectile.symbolNames in enemy-art.js).
//                  Every shoot may also have recover (frames standing still after the shot, for
//                  the art) and volleys: a list of { count, spread } that it fires in turn, over
//                  and over, instead of count and spread.
//                  melee needs reach (pixels from the enemy's center), windup and recover
//                  (frames) and no speed or color.
//                  zap is a short range lightning bolt in front of the enemy. It needs reach
//                  (pixels from the enemy's center), windup and recover (frames) and may have
//                  thickness (pixels, default reach) and active (frames the bolt can hurt, default
//                  10). It turns to the nearest of the four sides toward the player and hurts
//                  whoever is in the bolt. The detectionRange is how close the player must be.
//                  inLine (true) makes it start only when the player is already inside the bolt
//                  on the side it would turn to, so it never zaps and misses.
//                  sideRaise (pixels, default 0) lifts the bolt, its picture and the box that
//                  hurts, when it points left or right, so it leaves the hands of a tall sprite.
//                  verticalRaise (pixels, default 0) does the same when it points up or down.
//                  strike calls lightning down on the spot where the player stands once windup
//                  frames are over. The bolt only marks the spot for delay frames, then hurts
//                  anyone there for active frames. It may have size (pixels, default 16) and
//                  recover.
//                  hypnosis needs range and reach, ring speed, duration (control reversal frames),
//                  and interval (frames between rings during recovery). It does no damage.
//                  pound is a jumping ground slam: windup is the hunch, air is the jump duration,
//                  lock is how long it hangs over the spot and then drops (the last frames of
//                  air); it flies to where the player stood at takeoff and never steers after
//                  that. peak is jump height, range is when it starts, and size is the landing
//                  square. As attack.slam on a shoot attack it may also have every, the number of
//                  shots between pounds (default 1: a pound after every shot).
//                  cooldown is the least time between the starts of two shots or swings.
//                  Both kinds need a clear line of sight to the player, except for a bouncing
//                  enemy, which ignores walls.
//   (a shoot may also have strikes: { count, delay, active, size }, lightning called down with each
//                  volley (see strike), and a volley may have gap: about that many shots left out of
//                  the middle of a ring, on the line to the player. It may also have summon: { minion, count, max, every }: every "every"th shot it calls
//                  count enemies of type minion in around itself, never more than max alive.
//                  Summoned enemies drop nothing and do not count as kills.)
//   element        one of ENEMY_ELEMENTS. It sets weakTo and resists from ELEMENT_MATCHUPS below: a
//                  weakness hurts ELEMENT_WEAK_MULTIPLIER times as much, a resistance
//                  ELEMENT_RESIST_MULTIPLIER times. An attack (and shatter) may name its own element;
//                  an attack that does not has the enemy's. Shots, strikes and pounds carry it as
//                  attackElement.
//   reflect        (inside a shoot attack) { damage, speed, heal }: its shots are orbs that a sword
//                  swing sends back. A blue orb sent back flies home at that speed and hurts the
//                  shooter for that damage. A cursed one heals it by heal instead. A volley may
//                  list kinds ("blue" or "cursed") and speeds, one for each orb in turn.
//   reflectOnly    optional, true for an enemy that nothing hurts except its own orbs sent back
//   boss           true shows a health bar at the top of the screen
//   phases         optional list like [{ below: 0.5, speed: 1.6, move: "chase", attack: {...} }].
//                  While health / maxHealth is below `below`, the phase's speed, move and
//                  attack replace the base ones. Every key except below is optional. List
//                  them from the highest below to the lowest. The lowest matching one wins.
//   lootTable      optional name of a loot pool in LOOT_TABLES (money.js). Every enemy drops gold
//                  by its power, and a pool scales that ("boss" pays three times as much).
//   color          [r, g, b] square drawn when the type has no sprite in enemy-art.js
//   wanderSpeed    only for move "wanderChase"
//   keepRange      only for move "keepDistance"
//   hopRest, hopFrames, hopSpeed  only for the move "hop": frames resting,
//                  frames dashing, and pixels per frame while dashing
//   bounce         the move "bounce" needs a melee attack and a speed above 0. It never rests.
//   stompFrames, stompRest  only for the move "stomp": frames in each footstep animation, then resting
//   height         pixels tall, for the jump: a player higher than this does not touch it. Leave it out
//                  for DEFAULT_ENEMY_HEIGHT, which no jump clears.
//   hopHeight      pixels a "hop" or "bounce" lifts the enemy off the ground, drawn with a shadow.
//   bouncePeriod   frames between the bounces of a "bounce" move (default 30).
//   segments       optional { count, size, tailSize, spacing, health, headArmor, speedup }: a body of count
//                  segments that trails the head, like a snake. size and tailSize are the hitbox
//                  sides in pixels of the segment behind the head and of the tail, spacing the
//                  pixels between segment centers along the path the head took, health what each
//                  segment has, and speedup the share of speed gained for each segment lost. A hit
//                  on a segment hurts that segment, and when it is out of health it pops and the
//                  rest close up. While any segment is left the head takes only headArmor (0 to 1) of
//                  each hit it takes, and the wyrm dies if the head runs out. maxHealth is
//                  the whole body: it must be more than count * health, and the rest is the head's.
//                  Touching any segment hurts the player.
//   revives        optional { frames, health }: when its health runs out it does not die. It collapses
//                  into a heap and gets back up after frames, with health (a share of maxHealth, above
//                  0 up to 1). While it is down nothing hurts it and it does not move or hurt the player.
//                  Once every enemy of its type in the room is down together, they are all destroyed.
//   flips          optional { min, max, frames }: a two-sided enemy that turns over every min to max
//                  throws, taking frames to show it. Only an orb of the side showing hurts it.
//   splitOnDeath   optional { minion, count }: spawn that many enemies when this one dies.
//   damageResist   optional 0 to 0.9: the share of damage from every hit it shrugs off after
//                  elemental multipliers. Burning damage ignores it.
//   freezes        true: an Ice hit freezes it for a while. A frozen enemy does nothing and cannot hurt
//                  the player, the player can push it to slide, and any hit (or hitting a wall while
//                  sliding) shatters it. Needs shatter.
//   shatter        { damage, speed }: the eight icicles (cardinals and diagonals) a shattering throws.
//   editorOnly     optional, true for an enemy that only a person can place in the room editor. It
//                  is never in a dungeon's rooms, caves, boss pools or summons. Every random pool
//                  must take its types from naturalEnemyTypeNames(), never from ENEMY_TYPE_NAMES.

// The elements an enemy or its attack can be. "None" has no strengths or weaknesses.
const ENEMY_ELEMENTS = Object.freeze(["None", "Fire", "Ice", "Mind", "Plant", "Water", "Plasma"]);

// What each enemy element is weak to and resists. Change a matchup here and every enemy of that
// element follows. The player cannot attack with Plant, Water or Plasma yet, so a weakness to one of
// those does nothing until weapons of that element exist.
const ELEMENT_MATCHUPS = Object.freeze({
  None: { weakTo: [], resists: [] },
  Fire: { weakTo: ["Water"], resists: [] },
  Ice: { weakTo: ["Fire"], resists: [] },
  Mind: { weakTo: ["Plant"], resists: [] },
  Plant: { weakTo: ["Plasma"], resists: [] },
  Water: { weakTo: ["Ice"], resists: [] },
  Plasma: { weakTo: ["Mind"], resists: [] }
});

// Fills in what follows from a type's element: its weakTo and resists, and the element of every
// attack that does not name its own.
function applyEnemyElement(type) {
  const matchup = ELEMENT_MATCHUPS[type.element];
  type.weakTo = [...matchup.weakTo];
  type.resists = [...matchup.resists];
  const attacks = [type.attack, ...(type.phases || []).map((phase) => phase.attack)];
  for (const attack of attacks) {
    if (attack) {
      attack.element = attack.element || type.element;
      if (attack.slam) {
        attack.slam.element = attack.slam.element || attack.element;
      }
    }
  }
  return type;
}

const ENEMY_TYPES = Object.freeze({
  ...ENEMY_TYPES_BASIC,
  ...ENEMY_TYPES_BOSSES
});
Object.values(ENEMY_TYPES).forEach(applyEnemyElement);

const ENEMY_TYPE_NAMES = Object.freeze(Object.keys(ENEMY_TYPES));

// The enemy types that may turn up on their own: every random pool uses this, not ENEMY_TYPE_NAMES.
function naturalEnemyTypeNames(types = ENEMY_TYPES) {
  return Object.keys(types).filter((name) => types[name].editorOnly !== true);
}

// Makes an enemy of the named type. Throws on an unknown name so a typo is loud.
// Pass spawnIn as true in the game so the enemy is harmless for a moment while it appears.
function createEnemy(typeName, x, y, spawnIn = false) {
  if (!ENEMY_TYPE_NAMES.includes(typeName)) {
    throw new Error("Unknown enemy type: " + typeName);
  }
  const enemy = typeName === "BrassWidow" ? new BrassWidow(x, y) : new Enemy(x, y, typeName);
  if (spawnIn) {
    enemy.spawnTimer = ENEMY_SPAWN_FRAMES;
  }
  return enemy;
}

const ELEMENT_WEAK_MULTIPLIER = 2;
const ELEMENT_RESIST_MULTIPLIER = 0.5;

function getElementMultiplier(type, element) {
  if (element === null || element === undefined) {
    return 1;
  }
  if (Array.isArray(type.weakTo) && type.weakTo.includes(element)) {
    return ELEMENT_WEAK_MULTIPLIER;
  }
  if (Array.isArray(type.resists) && type.resists.includes(element)) {
    return ELEMENT_RESIST_MULTIPLIER;
  }
  return 1;
}

// True when the type's base move, or the move of any of its phases, is the named one.
