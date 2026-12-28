// The Bestiary: which enemies the player has met, and what the book says about each.
// No p5 drawing calls.

const BESTIARY_STORAGE_KEY = "bestiary";

// [name in the book, field notes]
// The name to show a player for an enemy type: its Bestiary title.
function enemyDisplayName(typeName) {
  const page = BESTIARY_PAGES[typeName];
  return page ? page[0] : typeName;
}

const BESTIARY_PAGES = Object.freeze({
  Jelly: ["Jelly", "It hops, rests, and hops again. I have watched one for an hour hoping for a third idea. None came. Do not mistake simplicity for politeness."],
  HypnoJelly: ["Hypno Jelly", "Its wobble has a rhythm that invites the eye to linger. I lingered, and lost most of an afternoon. Study it in short glances."],
  MetalJelly: ["Metal Jelly", "A jelly that has somehow armored itself. Blows ring off it like a dropped pot. I am told it is still soft inside, and very smug about it."],
  SplashJelly: ["Splash Jelly", "Damp, cheerful and careless about where its insides go. My boots have not recovered from our first meeting."],
  BigJelly: ["Big Jelly", "Far too much jelly for one skin. Defeating it only seems to settle the argument over how many jellies it was."],
  Ghoul: ["Ghoul", "It wanders as if it has misplaced something, then notices you and decides you will do. I have stopped offering to help it look."],
  Skeleton: ["Skulleton", "Prefers to keep its distance, a habit I admire. With no muscles to speak of, its throwing arm remains a scholarly mystery."],
  Bat: ["Bat", "Flies with no plan at all, which makes it impossible to outguess. It has never once apologized after colliding with my face."],
  Radish: ["Radish", "A vegetable with a temper. It looks edible, and this is how it gets you. Keep it out of the soup until you are certain."],
  BombBat: ["Bomb Bat", "A bat that carries its own ending with it. When the fuse catches, admire it from the far side of the room."],
  PeeperJr: ["Peeper Jr.", "It stays put and watches. The stare is not the dangerous part, but it is the part I think about at night."],
  Bouncer: ["Bouncer", "Large, round and committed to its direction. It does not chase anyone. It simply expects the room to get out of the way."],
  SparkBark: ["Spark Bark", "A rooted thing that spits light. It cannot follow you, a fact it takes very personally."],
  BrassWidow: ["Brass Widow", "A furnace on legs, trailing cables. Whoever built her did not build an off switch. Watch the gold markings; they are the tender places."],
  DemonKnight: ["Demon Knight", "Its armor is magnificent and its manners are not. Each stomp is a full sentence, and the sentence is leave."],
  MossWyrm: ["Moss Wyrm", "It passes through stone as I pass through fog. The garden growing on its back suggests it has been napping for centuries. We woke it."],
  Archmage: ["Archmage", "The most learned creature in this book, and the least willing to share. Bring everything you have. Bring snacks as well."],
  Guardener: ["Guardener", "Tends its plot with great devotion and regards visitors as weeds. I did not step on anything. It did not care."],
  Ballrog: ["Ballrog", "A tremendous spinning menace. It is all momentum, so let it commit, then be somewhere else."],
  Blockette: ["Blockette", "A tidy block that patrols a tidy route. It has never been late. Stand in its path and you will merely be an item on its schedule."],
  Rackette: ["Rackette", "Patrols with the energy of someone awaiting a serve. I advise against volunteering as the ball."],
  ShadowWizardPurple: ["Shadow Wizard (Purple)", "A member of a secretive brotherhood with a keen interest in gold. The purple ones insist their robes are the original color."],
  Digger: ["Digger", "Goes under what others go around. A patch of quiet floor is no promise at all."],
  ShadowWizardYellow: ["Shadow Wizard (Yellow)", "Claims to be in it for the love of magic. Also for the money. Mostly, I suspect, for the money."],
  Riley: ["Riley", "Keeps a careful distance and an unreadable expression. My notes on this one are short, because Riley asked to read them."],
  ShadowWizardGreen: ["Shadow Wizard (Green)", "The sturdiest of the brotherhood. It casts spells slowly, like someone counting out exact change."],
  Duplicannon: ["Duplicannon", "Pink on one side, purple on the other, and it cannot make up its mind. Give it back the color it is wearing, never the other."],
  WrapArtist: ["Wrap Artist", "Unravels into a heap and rises from the same spot. One heap is patient. All of them heaped at once is the end of the act."]
});

function bestiaryNames(storage) {
  try {
    const list = JSON.parse(storage.getItem(BESTIARY_STORAGE_KEY));
    return Array.isArray(list) ? list.filter((name) => BESTIARY_PAGES[name]) : [];
  } catch {
    return [];
  }
}

// Writes down any enemy not met before. seen is a Set kept by the caller.
function noteEnemies(enemies, seen, storage) {
  let added = false;
  for (const { typeName } of enemies) {
    if (BESTIARY_PAGES[typeName] && !seen.has(typeName)) {
      seen.add(typeName);
      added = true;
    }
  }
  if (added) {
    try {
      storage.setItem(BESTIARY_STORAGE_KEY, JSON.stringify([...seen]));
    } catch {
      // storage full or blocked: the book lasts until the page closes
    }
  }
}

function bestiaryHomes(typeName) {
  const homes = DUNGEON_DEFINITIONS.filter((d) => (d.bossPool || []).some((b) => b.type === typeName)
    || d.rooms.some((name) => {
      const room = ROOM_TEMPLATES.find((t) => t.name === name);
      return room && parseRoomTemplate(room).spawns.some((s) => s.type === typeName);
    })).map((d) => d.name);
  if (homes.length > 0) {
    return homes.join(", ");
  }
  return typeName === "Archmage" ? "The final chamber" : "Not recorded in any dungeon";
}

function bestiaryEntry(typeName) {
  const type = ENEMY_TYPES[typeName];
  const strengths = (type.resists || []).map((e) => "resists " + e);
  if (type.damageResist) {
    strengths.push("armored (" + Math.round(type.damageResist * 100) + "% less damage)");
  }
  return {
    name: BESTIARY_PAGES[typeName][0],
    notes: BESTIARY_PAGES[typeName][1],
    boss: Boolean(type.boss),
    health: type.maxHealth,
    element: type.element,
    attackElement: type.attack ? type.attack.element : null,
    strengths: strengths.join(", ") || "None known",
    weaknesses: (type.weakTo || []).join(", ") || "None known",
    homes: bestiaryHomes(typeName)
  };
}
