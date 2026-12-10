# Sparkle Run

A relaxed, kid-friendly 2.5D jump-and-run starring a unicorn, built from the
Starmane handover, with a built-in times-tables mode (**Rainbow Gates**). It runs
fully offline on iPhone in landscape once it has been opened once.

The unicorn is called **Sparklemane**.

**Current stage:** all of World 1 (Sunny Meadow): five levels, each with a
finish, 100 gems, 3 golden apples, a hidden moon shard, friendly opponents and
four Rainbow Gates, plus the rhythm run **Meadow Beat** at the end. The movement sandbox stays in as the **Practice field**.
Then all of **World 2 (Glimmer Caves)**: six cave levels that bring in the
**double jump**, picked from a **world map**.

## Put it on your iPhone

Service workers need https, so the game has to be hosted once:

1. Upload the whole `sparkle-run` folder to any https static host. On this site it
   lives at `https://vandelight.art/games/sparkle-run/` once the branch is merged
   into `main`. A Netlify drop works too.
2. Open that address in **Safari** on the iPhone and wait a few seconds so every
   file is saved.
3. Tap **Share → Add to Home Screen**.
4. Start it from the Home Screen icon. From now on it works in airplane mode.

After uploading a changed file, bump `VERSION` in `sw.js` (for example
`sparkle-run-v4`) so phones pick up the new files. Any new file must also be
added to `FILES` in `sw.js`.

Opening `index.html` straight from disk doesn't work, because browsers block
JavaScript modules on `file://`. For desktop testing, run a local server in the
folder (for example `python3 -m http.server`) and open `http://localhost:8000`.

## Two modes

The title screen offers both. After choosing a mode, pick a level. Level 1-1 and
the Practice field are always open; each level opens the next one when you
reach its finish (or open them all on the grown-ups screen).

- **Adventure:** normal platforming. Brambles and pits poof the unicorn back to the
  last wishing well in under half a second. No lives, no game over. The Rainbow
  Gates stand open.
- **Rainbow Gates:** the same levels, but each gate is closed by a times-table
  question. The unicorn can't be hurt: brambles bounce it back with a boing, and a
  cloud catches it over pits and floats it back to the last safe ledge.

### How a Rainbow Gate works

1. A rainbow arch with a big sign blocks the path, e.g. `7 × 6 = ?`.
2. Three answer bubbles float in front of it, reachable with a normal hop.
3. Jump into the right bubble: rainbow burst, cheerful chord, the gate opens, the
   dash refills and you get gems (5 first try, 3 after a hint).
4. Wrong bubble: soft pop, a gentle push back, and a hint on the sign. First miss:
   a dot grid (7 rows of 6 dots). Second miss: a counting ladder (6, 12, 18 … 42)
   with the answer glowing. The bubbles shuffle and the child always finishes the
   gate. A missed fact is marked tricky and comes back within the next 3 gates.

### The times-tables engine

- Only the tables chosen on the grown-ups screen are asked (default: all of 1–12,
  each up to × 12).
- Facts come easiest first, by table: × 1, × 10, × 2, × 5, × 11, × 3, × 4, × 9,
  × 6, × 8, × 7, × 12.
- A new fact answered right on the first try within 4 seconds counts as already
  known and skips ahead to a later review (box 3), so known facts don't hold up
  the new ones.
- Four "learning" facts at a time. A fact leaves the set after 3 right first
  tries, and a new one joins.
- Spaced repetition (Leitner boxes 0–4): right first try moves a fact up a box,
  wrong sends it back to box 0. Box 3 comes back after 2 sessions, box 4 after 4.
- Each gate picks about 60 % learning facts, 30 % reviews that are due and 10 %
  mastered facts as confidence boosters.
- Wrong options are near misses (6 × 8 for 7 × 6, swapped digits like 24 for 42),
  never negative and never repeated.
- **Mastered** = right first try, within 6 seconds, in 3 different sessions in a row.
  A session is one Rainbow Gates run from the title screen.
- Progress stays on the device (localStorage) and survives closing the app.

## Grown-ups screen

On the title screen, **hold "Grown-ups" for 3 seconds**. In there:

- choose which times tables (1–12) to practise
- a 12 × 12 progress map: grey = not seen, red ! = tricky, amber ~ = learning,
  green ✓ = mastered (faded cells are outside the chosen tables)
- today's facts practised, newly mastered facts and the tricky list
- show or hide the dash button, sound on or off
- open all levels at once, or open them one by one
- reset progress (tap twice to confirm)

## Controls

Hold the phone sideways. If it's upright, the game pauses and asks you to turn it.

| | Phone | Keyboard |
|---|---|---|
| Run | Left thumb on **‹ ›** (slide between them) | ← → or A D |
| Jump | Round button bottom right. Tap for a hop, hold for a big jump | Space |
| Rainbow Dash | Press Jump and slide your thumb the way you want to dash (8 directions). Swiping anywhere on the right half works too | Shift or X (hold ↑ ↓ to aim) |
| Dash button (optional) | Tap = dash forward; drag it to aim in any of 8 directions. Turn it on in the pause menu or on the grown-ups screen | – |
| Drop through a cloud | – | ↓ + Space |
| Pause, levels | ❚❚ button, top right | – |
| Tuning panel | ⚙ button, top right | ` key |

The mane shows whether a dash is ready: full rainbow means ready, grey means
used. It refills on landing, at a crystal, on a spring or when a gate opens.

## World 1: Sunny Meadow

Each level has one new idea, introduced safely first, then used in harder ways,
then with a twist, and finally an easy victory lap to the finish (a big rainbow
ring with a star). Wishing wells save your spot about every 20 seconds.

| Level | New idea | Secrets |
|---|---|---|
| 1-1 Puffcloud Meadow | **Pink bouncy clouds** launch you 5 tiles up; hold Jump as you land on one for 8. A tall wall can only be bounced over. | An apple above the first wall, one on a sky shelf in the long cloud chain, one above the victory lap; the moon shard is up from a cloud on top of the tall wall |
| 1-2 Crumble Clouds | **Grey clouds** wobble when you land and drop 0.45 s later, then puff back after 3 s. A crumbling staircase up a cliff. | Apples on high clouds; the moon shard is two crumble-cloud hops above the cliff |
| 1-4 Rainbow Rails | The World 1 set piece. Land on a **rainbow rail** to slide along it (faster downhill); press Jump to hop off, or ↓ + Jump to drop off. Rail to rail over a pit, a rail climbing over brambles. | An apple above the first pit rail, the moon shard and an apple on a sky rail you reach with the spring, an apple above the long victory rail |
| 1-5 Springtop Hills | **Springs** everywhere: up ledges, from a pillar in a pit, up a cliff, onto a row of crumble clouds. | An apple on a cloud shelf left of the cliff spring, one above the crumble clouds, one between the victory springs; the moon shard is in a cave behind a crystal face in the cliff |
| 1-6 Meadow Beat | The **rhythm run**. Sparklemane runs by herself, the music plays, and every bramble, gap, cloud, bee and step sits on the beat. The gem arcs show when to jump. No Rainbow Gates in this one. | Apples and the moon shard need a jump plus an upward dash |
| 1-3 Crystal Hollow | **Cracked crystal** breaks when you Rainbow Dash into it (any direction, down too), plus **springs**. | An apple in a room under a crystal floor (dash down), one on a shelf above a spring, one behind a crystal block; the moon shard sits in a crystal block on a high ledge |

**Opponents** (never scary, nothing to lose):

- **Sleepy bees** float left-right or up-down.
- **Grumpy puffballs** waddle along the ground and turn at walls and edges.
- **Grumpy rain clouds** drift overhead and rain every few seconds (they go darker
  and wobble just before). The rain is what to avoid; the cloud itself is soft.

Touching a bee or puffball, or standing in the rain, poofs you back to the last
wishing well (in Rainbow Gates mode it just bounces you back). Hop on any of
them, or Rainbow Dash through them, and they cheer up, float away and give a gem.

**The rhythm run:** at running speed 7 tiles a second and 140 beats a minute,
one beat is 3 tiles and a full jump lasts about 2 beats. The music (drums, bass
and a tune, all synthesized) follows Sparklemane's position, so after a poof it
picks up in step again. It stops while paused.

## The world map

Levels are picked on a map: a path of numbered stops through the meadow (and
through the caves for World 2). Tap a stop and Sparklemane trots there, then the
level starts. Finishing a level opens the next stop; finishing 1-6 opens World 2
(◀ ▶ at the top switch worlds). Apples and the moon shard you found show as dots
under each stop. "Unlock all levels" on the Grown-ups screen opens everything.

## World 2: Glimmer Caves

A dark purple cave with glowing crystals and drifting light motes. From here on
Sparklemane has the **double jump**: press Jump again in the air for a second
jump (about 2.5 tiles more, so about 6 tiles high in total). The first time
World 2 starts, a note explains it.

| Level | New idea | Secrets |
|---|---|---|
| 2-1 Glow Grotto | **Double jump**: up ledges you can't reach with one jump, over wide gaps, then double jump plus **dash crystals** in the air. | An apple above the first high ledge, one on a high shelf, one above the victory hops; the moon shard behind a crystal wall (dash into it) |
| 2-2 Drifting Crystals | **Floating crystal platforms** that glide sideways or up and down. Ride one up a cliff, hop between two over a pit, then a chain of three. The last one carries you across a long chasm; just stand on it and collect. | An apple off the top of the elevator, one above the first ledge, one above the long glide; the moon shard behind a crystal wall at the top of the cliff |
| 2-3 Icicle Hall | **Icicles** wobble for half a second when you run under, then drop and grow back. Keep running and they miss. Then gaps under icicles, and grey crumble clouds over a pit. | An apple tucked under the ceiling, one above the crumble clouds, one above the victory hops; the moon shard behind a crystal door in the hall wall |
| 2-4 Mushroom Dark | A **dark level**: Sparklemane carries a soft light and **glowing mushrooms** light the way. Steps, gaps and three floating platforms that move in step, so each one waits for you at the meeting point. | An apple above the steps, one above the floating platforms, one over the mushroom avenue; the moon shard behind a crystal wall |
| 2-5 Crystal Mine | The World 2 set piece: a **mine cart** on rails. Land on the track to ride at a steady speed, jump over gaps and broken track, and the cart catches you on the next piece. | An apple over an upper track you jump up to, one above the last gap, one over the swoop to the station; the moon shard high above the hill (double jump off the cart) |
| 2-6 Cave Beat | The second **rhythm run**, with a minor-key cave tune with bells. Double jumps on the beat up walls and over long gaps, big cloud bounces, sleeping bees and falling icicles. | An apple above the clouds (big bounce), two that need double jumps; the moon shard under the ceiling in the icicle hall |

Pressing Jump while standing on a pink cloud now always gives the big bounce,
and pressing it just after a small bounce still turns it into the big one.

The level files are made by `tools/make_levels.py` (run it from the game folder).
It also checks every level has exactly 100 gems.

## The Practice field (sandbox)

Left to right, each section tests one thing:

1. **Rainbow Gate 1** on the first flat stretch, then a small step-up.
2. **Ceiling with a one-tile hole.** Corner correction: jump up slightly off-centre
   and the unicorn slips through instead of bonking.
3. **Gaps of 3 and 4 tiles.** Comfortable jumps, and coyote time when you jump late.
   **Rainbow Gate 2** follows.
4. **Ledges 3 tiles high.** These need a full held jump (3.5 tiles).
5. **Cloud platforms.** Jump up through them, and press ↓ + Space to drop down.
6. **Bramble patch.** Instant respawn (a bounce in Rainbow Gates mode), then **Rainbow Gate 3**.
7. **Spring.** Launches you onto the high ledge.
8. **Wide gap.** Jump, dash, grab the crystal mid-air, then dash again. **Rainbow Gate 4** follows.
9. **Tower with walls.** An optional climb for testing wall-kick (switch it on in the tuning panel).
10. **Cloud ladder.** Climb up, then drop down to test wing glide.

## The tuning panel (⚙)

- Every movement number from handover §5 is a slider. Changes apply instantly and
  are remembered on that device. Changed values turn yellow.
- Toggles switch coyote time, the jump buffer, corner correction and ledge assist
  on and off, so you can feel the difference. They also unlock the later
  abilities early for testing (double jump, wing glide, wall-kick), and turn on
  infinite dash, 70 % slow motion and the hitbox.
- The readout shows fps, speed, the live coyote and buffer timers and how the last
  jump happened (normal / coyote / buffered / double / wall-kick). A pink tag flashes
  when coyote time, the jump buffer, corner correction or ledge assist saves a jump.
- **Copy values** copies the numbers as code, ready to paste over `DEFAULT_TUNING`
  in `src/tuning.js`, so a good feel becomes the default for everyone.
- **Reset** goes back to the defaults.

## Replacing the unicorn with your own model

Put a GLB at `assets/models/unicorn.glb` and it replaces the primitive unicorn
automatically. The model should:

- be about 1.5 units long, with feet at y = 0 and facing +x
- have animation clips named `run`, `jump`, `fall`, `dash`, `idle` and `cheer`

Also add `./assets/models/unicorn.glb` to `FILES` in `sw.js` and bump `VERSION`.
Until a model exists, the browser logs a harmless 404 for it.

## Files

```
index.html               page, styles, overlays
manifest.webmanifest     Home Screen app settings (fullscreen, landscape)
sw.js                    offline cache
icons/                   app icons (180, 192, 512, maskable, apple-touch-icon)
lib/three.module.min.js  Three.js r187 + GLTFLoader, bundled locally (no CDN)
levels/sandbox.json      the Practice field, in the level format from handover §8
levels/w1-l1..l6.json    World 1 levels (made by tools/make_levels.py)
levels/w2-l1..l6.json    World 2 levels (made by tools/make_levels.py)
tools/make_levels.py     builds the level files
src/main.js              boot and game loop (fixed 60 Hz physics, interpolated drawing)
src/tuning.js            every movement number, plus the debug panel slider ranges
src/player.js            unicorn controller: run, jump, dash, coyote, buffer, abilities
src/physics.js           tile collision, one-way platforms, corner correction, ledge assist
src/camera.js            follow camera: look-ahead, dead-zone, dash push-in, landing bob
src/unicorn.js           primitive unicorn rig, rainbow mane, GLB swap slot
src/input.js             touch pad, jump button, swipe-to-dash, keyboard
src/audio.js             synthesized sound effects and the rhythm-run music (no audio files)
src/particles.js         glowing star sparkles and soft dust
src/save.js              localStorage, all wrapped in try/catch
src/world/levelLoader.js builds the land, clouds, plants and the layered backdrop from a level file
src/world/entities.js    wishing wells, springs, dash crystals
src/world/tiles.js       bouncy clouds, crumble clouds, crystal walls
src/world/rails.js       rainbow rails and mine-cart tracks: shape, drawing, where the hooves slide
src/world/movers.js      floating crystal platforms, icicles, glowing mushrooms
src/world/enemies.js     bees, puffballs, rain clouds
src/world/collectibles.js gems, golden apples, moon shard, the finish
src/levels.js            worlds and level list, map positions, unlocking, saved best gems / apples / moon
src/math/mathEngine.js   fact choice, spaced repetition, mastery, near-miss answers
src/math/rainbowGate.js  the gate, its sign and the answer bubbles
src/math/hints.js        draws the question, dot-grid and counting-ladder hints
src/ui/                  rotate overlay, tuning panel, menus, world map, grown-ups screen
```

## What's next (handover milestones)

1. ~~Movement sandbox~~ done
2. ~~Level loader + World 1 level 1~~ done
3. ~~2.5D dressing~~ first pass done: layered backdrop, soft land, sparkles. Still to come: foreground layer and wind-swept leaves
4. ~~Math Mode~~ first pass done: Rainbow Gates with bubbles, hints, spaced repetition, grown-ups screen. Still to come: other gate types (stepping stones, missing factor, treasure chest, finale), number-pad answers, speedy star
5. Offline packaging: manifest, service worker and icons are in; only the airplane-mode check on a phone is left
6. ~~World 1 levels and rhythm run~~ done, ~~world map~~ done. Still to come: save slots, wardrobe, level editor, Night versions (the moon shards)
7. ~~World 2 with the double jump~~ done. Still to come: Worlds 3–4 + finale (wall kick, glide), Wish Stars, Night versions, Herd Replay
8. Polish: music, juice, performance pass on a real iPhone

Still open from the handover: whether to add same-device co-op later.
