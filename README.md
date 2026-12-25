# Mage Quest

A p5.js dungeon crawler built for JMU CS 345 (team 5). Plain browser JavaScript: no bundler, no modules. Every file in `src/` is loaded with a `<script>` tag and shares one global scope.

## Run it

Open `index.html` with a static server (VS Code Live Server works).

## Test it

```
npm install     # once: jasmine-core and jsdom
npm test        # all specs in Node, takes a few seconds
npm test -- "Guardener"   # only specs whose full name contains the text
npm run check   # what CI should run: HTML in sync + all specs
```

```
npm run play -- --out before.json       # play the whole game headlessly, record what each step looks like
npm run play -- --compare before.json   # after a change: lists every step whose screen or picture differs
```

The play-through (`tools/play-through.mjs`) drives the real game through menus, character creation, walking, the inventory (keys, clicks and drags), the debug menu, pause, dialogue, the shop and lessons, skill choice, death, saving and continuing, the completion screen and the room editor. It is what covers `sketch.js` and `src/app/`, which the Jasmine specs do not load. Record `before.json` on your own machine before refactoring: pictures can differ a little between computers.

Two more recordings guard refactors of gameplay code, the same way (record on the old code, compare on the new):

```
npm run dungeons -- --out dungeons.json    # 156 generated dungeons: every room, door and cave
npm run dungeons -- --compare dungeons.json
npm run sim -- --out sim.json              # every enemy type, and the player's skills, weapons, jumps and pit falls
npm run sim -- --compare sim.json
```

Both tools also take `--root <folder>` to run on another copy of the project (for example an unzipped older version), so two versions can be compared directly. A saved game rebuilds its dungeon from its seed, so a seed must keep building the same dungeon: change `generateDungeon` only with the dungeon recording passing.

`SpecRunner.html` still runs the same specs in a browser (and is what the GitHub workflow uses).

## How to add things

**An enemy**

1. Add its stats to `src/model/enemies/enemy-types-basic.js`, or `enemy-types-bosses.js` for a boss.
   The fields are listed at the top of `enemy-types.js`.
2. Give it an unused letter in `ENEMY_CHARS_BY_LETTER` (`src/model/rooms/room-chars.js`), and add
   the letter to the legend in `room-templates.js`.
3. Add its name and field notes to `BESTIARY_PAGES` (`src/model/enemies/bestiary.js`).
4. Optional: add art to `ENEMY_ART` (`src/view/enemy-art.js`). Without it the enemy is a colored square.

**A room**

Copy a block in the matching file in `src/model/rooms/templates/`, give it a new name and draw it.
The symbols are explained in `room-templates.js`.

**An NPC**

Add it to a house's `npcs` list in an `overworld-*.js` file. A `dialogue` page's `text` can be a list
for several pages; end each branch with `choices`.

Run `npm test` afterwards. It reports most mistakes by name.

## Adding a file

1. Create `src/<layer>/your-file.js` (for the model, in the fitting subfolder).
2. Add its path to `load-order.json`, after every file whose globals it uses while loading (class `extends`, top-level `const x = OTHER.y`).
3. Run `npm run sync`. This rewrites the script tags in `index.html` and `SpecRunner.html`.

New spec files are picked up automatically: just name them `spec/<name>.spec.js`.

## Music

Each place and moment in the game can have its own music: the title screen, each overworld, each kind of dungeon
room (start, normal, key, chest, boss, cave), each boss, the final room and the room editor. Drop music files in
`assets/music/` (the file names are listed in `assets/music/README.md`) and they play where they belong, with a
fade from one piece to the next. A missing file is skipped, so you can add pieces one at a time; until then the
original loop plays everywhere.

What plays where is a table in `src/model/music/music-tracks.js`: add a track and one line to say where it plays,
as specific as one boss or one kind of room in one dungeon. The room editor has its own music button (under the
dungeon check boxes): it steps through the editor theme, every track in the game and Off, and remembers the choice.
The rules that pick the track are in `src/model/music/music-context.js`; the fading is in `GameAudio`
(`src/view/audio.js`).

## Layout

- `src/model/`: game state and rules. Should not draw or read input, and should not use anything from `view/` or `controller/`. Subfolders:
  - `core/`: shared basics: random numbers, settings, effects, collision, movement, heights, hit areas.
  - `game/`: the game and run flow: `game.js`, `run.js`, saves, profile, completion and stats.
  - `player/`: the `Player` class (`player.js` plus its method groups `player-weapons/melee/vitals/skills/movement.js`), stats, appearance and skills.
  - `items/`: items, inventories, weapons and armor (including generators), money, chests, locks.
  - `enemies/`: the `Enemy` class (`enemy.js` plus its method groups `enemy-health/body/senses/update/attack.js`), the type table (`enemy-types.js` and its parts, checked by `enemy-type-validation.js`), the moves and attacks (`enemy-moves.js`, `enemy-attacks.js`) and the Brass Widow boss.
  - `combat/`: projectiles, mirror orbs and status effects.
  - `rooms/`: room classes, tiles, houses, lighting and room decoration. Pre-made rooms: what a template's characters mean (`room-chars.js`), parsing (`room-template-parse.js`), checking (`room-template-validation.js`) and the `TemplateRoom` class (`template-room.js`). The drawings are in `rooms/templates/`, split into parts and joined by `room-templates.js` (the join order is fixed: see the comment there).
  - `world/`: the overworlds (`overworld-map.js` joins `overworld-first-meadow/autumn-hollow/ashen-peak.js`, each with its NPCs' dialogue), dungeon generation and definitions, hazards, area themes, camera.
  - `npcs/`: NPCs, dialogue, shopkeepers and trainers.
  - `music/`: which music plays where: the track table and the rules that pick a track for the situation the game is in.
  - `menus/`: the menu model and the shop, training and skill-choice menus.
  - `editor/`: the room editor (`room-editor.js` plus `room-editor-history/doors/paint.js`), its help text and custom rooms.
- `src/view/`: drawing code and art (p5 calls). Enemy art is in `enemy-art-sheets.js`, `enemy-art.js` (the table), `enemy-art-frames.js` and `enemy-art-validation.js`; the room editor's drawing is `editor-view-base/icons/preview/widgets/grid.js` plus `editor-view.js`.
- `src/controller/`: input handling, key bindings, debug tools. The room editor's session is `editor-input.js` plus `editor-session-tools/library/test/input.js`.
- `src/app/`: the application shell that ties the layers together. `state.js` holds the game-wide globals; `screen-table.js` maps each game state to how it draws, handles keys and handles clicks (`screen-keys.js`, `run-frame.js`, `inventory-ui.js`, `modals.js`); `run-flow.js` starts, continues and pauses runs.
- `src/sketch.js`: the p5 entry: `setup()` and the callbacks that hand off to the screen table. `src/editor-screen.js` is the room editor screen. Specs do not load these (use the play-through below).
- `tools/`: art generators plus `sync-html.mjs` and `run-specs.mjs`.
- `assets/`, `docs/`, `scrum/`: art and audio, art style notes, course process documents.

## Known structure debts

- No hand-written source file is over about 700 lines now. The largest are `model/enemies/enemy-moves.js` and `enemy-attacks.js` (one table of behaviors each, with their helpers), `model/game/run.js` and `view/enemy-view.js`.
- The game-wide state in `src/app/state.js` is still top-level `let` globals that other layers read (`game`, `run`, `camera`, `settings`, ...).
