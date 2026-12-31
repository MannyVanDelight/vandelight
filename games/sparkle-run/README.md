# Sparkle Run Readme

A relaxed, kid-friendly 2.5D jump-and-run starring a unicorn, built from the
Starmane handover, with a built-in times-tables mode (**Rainbow Gates**). It runs
fully offline on iPhone in landscape once it has been opened once.

The unicorn is called **Sparklemane**.

**Current stage:** all twenty worlds of eight stops each (Acts 1, 2 and 3 are complete: the rainbow and the Moon are restored; Act 4 has begun), picked from a **world map**,
with a story that runs through them. The plan for all 20 worlds is in
[ROADMAP.md](ROADMAP.md).

- **World 1 (Sunny Meadow):** five levels, each with a finish, 100 gems, 3 golden
  apples, a hidden moon shard, friendly opponents and four Rainbow Gates. Then the
  sky level **Rainbow Skies**, the rhythm run **Meadow Beat** and the boss **King Grumblecloud**.
- **World 2 (Glimmer Caves):** five cave levels, the sky level **Crystal Updraft**,
  the rhythm run **Cave Beat** and the boss **Rumblestone**.
- **World 3 (Candy Cliffs):** five levels with the new **glide** and pink candy
  **updrafts**, the sky level **Sprinkle Skies**, the rhythm run **Candy Beat**
  and the boss **Big Bonbon**. Opens after Rumblestone.
- **World 4 (Whispering Woods):** the new **wall-kick**, Pip the star-owl, five
  levels, the sky level **Treetop Flight**, the rhythm run **Woods Beat** and the
  boss **Old Grumblebark**. Opens after Big Bonbon.
- **World 5 (Rainbow Castle):** **horn shine**, five levels, the sky level
  **Over the Towers**, the rhythm run **Castle Beat** and the boss **The Grumble
  Storm**. Opens after Old Grumblebark. Ends Act 1.
- **Wings** instead of the old Rainbow Dash: press Jump in the air to flap
  (once in World 1, twice in World 2).
- The movement sandbox stays in as the **Practice field**.

## The story

The rainbow over the **Rainbow Castle** keeps every land bright and happy. One
night the Grumble Storm broke it into four pieces, and everyone got grumpy.
Sparklemane wakes up with new wings and sets off to bring the pieces home. The
story plays the first time you choose a mode (and from the **Story** button on
the title screen). Each boss you cheer up gives back one rainbow piece, with a
short story card. The map shows how many pieces you have. Worlds 3 and 4 bring
the last two pieces, then the Rainbow Castle finale.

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

1. A rainbow arch with a big sign blocks the path, e.g. `7 × 6 = ?`. Each gate
   asks **3 questions in a row**; little stars on the sign count them off, and the
   gate opens after the third.
2. Three answer bubbles float in front of it, reachable with a normal hop.
3. Jump into the right bubble: rainbow burst, cheerful chord, the wings refill and
   you get gems (2 per question first try, 5 for the last one), then the next
   question appears. After the third, the gate opens.
4. Wrong bubble: soft pop, a gentle push back, and a hint on the sign. First miss:
   a dot grid (7 rows of 6 dots). Second miss: a counting ladder (6, 12, 18 … 42)
   with the answer glowing. The bubbles shuffle and the child always finishes the
   gate. A missed fact is marked tricky and comes back within the next 3 questions.

### The times-tables engine

- Only the tables chosen on the grown-ups screen are asked (default: all of 1–12,
  each up to × 12).
- Questions are **random** from all active tables (no easy-to-hard order): any
  fact from 1 × 1 to 12 × 12 can come up. Facts not yet mastered come up three
  times as often as mastered ones, and none of the last 6 questions repeats
  (except a missed one coming back).
- Progress boxes (0–4) are still kept for the grown-ups screen: right first try
  moves a fact up, wrong sends it back to 0.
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
- sound on or off
- open all levels at once, or open them one by one
- reset progress (tap twice to confirm)

## Controls

Hold the phone sideways. If it's upright, the game pauses and asks you to turn it.

| | Phone | Keyboard |
|---|---|---|
| Run | Left thumb on **‹ ›** (slide between them) | ← → or A D |
| Jump | Round button bottom right. Tap for a hop, hold for a big jump | Space |
| Flap (wings) | Press Jump again in the air. Tapping anywhere on the right half works too | Space, ↑ or W in the air |
| Glide (World 3 on) | Keep holding Jump while falling. Let go to drop | hold Space |
| Wall-kick (World 4 on) | In the air against a wall, tap Jump. Keep pushing toward the wall and tapping to climb it. Walls with thorns can't be climbed | Space against a wall |
| Horn shine (World 5 on) | Nothing to press: the horn glows by itself and lights up dark halls | – |
| Swim (World 8 on) | In water, tap Jump for each stroke up. Hold Jump to float. Tap at the surface to leap out | Space in water |
| Ride a bubble (World 8 on) | Touch a big bubble to ride it up. Tap Jump to hop off | Space |
| Horn stomp (World 7 on) | In the air, press the small round **↓** button left of Jump: slam straight down. Smashes ice blocks | ↓ or S in the air |
| Drop through a cloud | – | ↓ + Space |
| Pause, levels | ❚❚ button, top right | – |
| Tuning panel | ⚙ button, top right | ` key |

Each flap lifts Sparklemane about 2.5 tiles. World 1 gives one flap per jump,
World 2 two. The mane shows whether a flap is left: full rainbow means yes, grey
means the wings are tired. They rest on landing, on a rail or spring, when you
hop on someone, when a gate opens, or at a **feather crystal** in the air.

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
| 1-7 Meadow Beat | The **rhythm run**. Sparklemane runs by herself, the music plays, and every bramble, gap, cloud, bee and step sits on the beat. The gem arcs show when to jump. No Rainbow Gates in this one. | Apples and the moon shard need a jump plus a flap |
| 1-3 Crystal Hollow | **Cracked crystal** breaks when you bump it in the air: jump into it from the side or below, or land on it. Plus **springs**. | An apple in a room under a crystal floor (land on it), one on a shelf above a spring, one behind a crystal block; the moon shard sits in a crystal block on a high ledge |
| 1-6 Rainbow Skies | The first **sky level**: Sparklemane flies the whole way by herself. Tap to flap up, let go to float down. Fly around **storm clouds**: single ones, gaps between a low and a high one, then clouds that bob up and down. A sea of bouncy clouds below means you never fall. Wishing wells float on little clouds. | An apple high between two storm clouds, one low under a bee, one high in the victory rings; the moon shard right at the top of the sky between two flat storm clouds |
| 1-8 King Grumblecloud | The first **boss**. The king floats after you, rumbles, then rains on the spot below. After the rain it is tired and sinks low: hop on top. Three hops cheer it up, and it gets a bit quicker each time. Then the finish appears. | Apples on the two cloud ledges and one high in the middle (bounce off the king) |

**Opponents** (never scary, nothing to lose):

- **Sleepy bees** float left-right or up-down.
- **Grumpy puffballs** waddle along the ground and turn at walls and edges.
- **Grumpy rain clouds** drift overhead and rain every few seconds (they go darker
  and wobble just before). The rain is what to avoid; the cloud itself is soft.

Touching a bee or puffball, or standing in the rain, poofs you back to the last
wishing well (in Rainbow Gates mode it just bounces you back). Hop on any of
them and they cheer up, float away and give a gem.

**The rhythm run:** at running speed 7 tiles a second and 140 beats a minute,
one beat is 3 tiles and a full jump lasts about 2 beats. The music (drums, bass
and a tune, all synthesized) follows Sparklemane's position, so after a poof it
picks up in step again. It stops while paused.

## The world map

Levels are picked on a map: a path of numbered stops through the meadow (and
through the caves for World 2). Tap a stop and Sparklemane trots there, then the
level starts. Finishing a level opens the next stop; cheering up the World 1 boss opens World 2
(◀ ▶ at the top switch worlds). Apples and the moon shard you found show as dots
under each stop. Sky levels are blue stops, rhythm runs pink, bosses gold with a
crown. Levels you had already opened before the sky levels and bosses were
added stay open. "Unlock all levels" on the Grown-ups screen opens everything.

## World 2: Glimmer Caves

A dark purple cave with glowing crystals and drifting light motes. From here on
Sparklemane has **bigger wings**: two flaps per jump (about 2.5 tiles each, so
about 8.5 tiles high in total). The first time World 2 starts, a note explains it.

| Level | New idea | Secrets |
|---|---|---|
| 2-1 Glow Grotto | **Two flaps**: up ledges you can't reach with one jump, over wide gaps, then a long chasm with **feather crystals** in the air to rest your wings. | An apple above the first high ledge, one on a high shelf, one above the victory hops; the moon shard behind a crystal wall (bump it) |
| 2-2 Drifting Crystals | **Floating crystal platforms** that glide sideways or up and down. Ride one up a cliff, hop between two over a pit, then a chain of three. The last one carries you across a long chasm; just stand on it and collect. | An apple off the top of the elevator, one above the first ledge, one above the long glide; the moon shard behind a crystal wall at the top of the cliff |
| 2-3 Icicle Hall | **Icicles** wobble for half a second when you run under, then drop and grow back. Keep running and they miss. Then gaps under icicles, and grey crumble clouds over a pit. | An apple tucked under the ceiling, one above the crumble clouds, one above the victory hops; the moon shard behind a crystal door in the hall wall |
| 2-4 Mushroom Dark | A **dark level**: Sparklemane carries a soft light and **glowing mushrooms** light the way. Steps, gaps and three floating platforms that move in step, so each one waits for you at the meeting point. | An apple above the steps, one above the floating platforms, one over the mushroom avenue; the moon shard behind a crystal wall |
| 2-5 Crystal Mine | The World 2 set piece: a **mine cart** on rails. Land on the track to ride at a steady speed, jump over gaps and broken track, and the cart catches you on the next piece. | An apple over an upper track you jump up to, one above the last gap, one over the swoop to the station; the moon shard high above the hill (flap off the cart) |
| 2-6 Crystal Updraft | The cave **sky level**: thorny crystal gates from the floor and ceiling, icicles that drop as you fly under them, bobbing storm clouds, and a crystal room to fly through (or over). | An apple high between two gates, one between two storm clouds, one in the victory rings; the moon shard inside the crystal room |
| 2-7 Cave Beat | The second **rhythm run**, with a minor-key cave tune with bells. Flaps on the beat up walls and over long gaps, big cloud bounces, sleeping bees and falling icicles. | An apple above the clouds (big bounce), two that need flaps; the moon shard under the ceiling in the icicle hall |
| 2-8 Rumblestone | The second **boss**, a crystal rock. It stamps (warning), then charges across the cave: jump or flap over it. It bonks into the wall and is dizzy: hop on its head. After the first hop, the bonk shakes crystal shards from the ceiling; a sparkle shows where each will fall. | Apples on the two ledges and one high in the middle |

Pressing Jump while standing on a pink cloud now always gives the big bounce,
and pressing it just after a small bounce still turns it into the big one.

The level files are made by `tools/make_levels.py` (run it from the game folder).
It also checks every level has exactly 100 gems (40 in the boss arenas).

## World 3: Candy Cliffs

Cake cliffs with white icing, sprinkles in the rock, ice-cream mountains, candy
canes and gumdrop trees. From here on Sparklemane can **glide**: keep holding
Jump while falling and she sinks only 2 tiles a second while running 7 a second.
A held jump on flat ground crosses about 14 tiles; from a high cliff she glides
much further. Let go of Jump to drop down onto something. She still has two
flaps per jump. The first time World 3 starts, a note explains the glide.

**Candy updrafts** are columns of warm pink air with rings rising through them.
In the air inside one, Sparklemane slows down sideways and floats up; holding
Jump makes her rise fast (7 tiles a second). At the top she glides out.

| Level | New idea | Secrets |
|---|---|---|
| 3-1 Sugar Slopes | **Glide**: down a cake hill over safe ground along a gem trail, then gaps that need a glide, then a spring up a tower and a stair of long glides from cliff to cliff. Ends with one long glide to the finish. | An apple over the first gap (jump + flap), one high above the tower, one above the last hill; the moon shard behind a crystal door low in a pillar (drop onto the little porch, jump into the door, then jump and flap back up) |
| 3-2 Cotton Candy Drafts | **Updrafts**: one beside a tall wall, one in the middle of a pit, a chain of two over a long gap, then up onto a plateau and a glide under a rain cloud. Ends with three updrafts over the last gap. | An apple at the top of a taller updraft in the chain, one above the ledge after the rainy glide, one above the last updraft; the moon shard at the top of an updraft on the plateau |
| 3-3 Gumdrop Bounce | **Bounce, then glide**: a big bounce (hold Jump as you land on a pink cloud) up a wall, then across a pit, then bounce + flap onto a high ledge and a long glide under a rain cloud (wait on the ledge for the rain to stop). | An apple above the first cloud island, one above the high ledge, one above the last bounce; the moon shard behind a crystal door at the foot of a cake block |
| 3-4 Wafer Bridges | **Wafers** (crumbly clouds) that drop a moment after you land: hop wafer to wafer over a pit, up a wafer staircase and glide off the top, then glide from wafer to wafer over a long gap (cotton candy at the bottom bounces you back up if you miss). Ends with a wafer staircase down and a glide to the finish. | An apple above the top of the staircase, one above the long gap, one above the last staircase; the moon shard behind a crystal door under a wafer |

| 3-5 Peppermint Rails | **Rails + glide**: ride off the end of a rail and glide to the next rail or the ground; up an updraft onto a high rail over brambles. Ends with one long swooping rail to the finish. | An apple at the end of the first high rail (jump), one above the second rail over the brambles, one above the last rail; the moon shard high above the first bramble rail (jump and both flaps) |
| 3-6 Sprinkle Skies | **Sky level**: cloud gates that zig-zag, then a wiggly tunnel of gates that climbs and falls, a bee, and two clouds that bob together. | An apple above a cloud between two gates, one high before the bobbing pair, one in the victory rings; the moon shard between two little clouds near the top |
| 3-7 Candy Beat | **Rhythm run** with a new candy tune: glide gaps (jump on the beat, keep holding Jump), cake blocks to glide off, bouncy cotton candy before long gaps | Apples above a glide gap, above a bounce, and near the end; the moon shard above the second cake block (jump + both flaps) |
| 3-8 Big Bonbon | **Boss**: a giant sweet that squishes (warning) and hops to where you stood. Each landing rolls two gumballs along the floor: jump them. After two hops it is out of breath: hop on top. Three hops cheer it up. | Apples on the two wafer ledges and high in the middle |

**Bosses** never scare or hurt: the dangerous part (rain, a charging rock, a
falling shard) poofs Sparklemane back to the wishing well, and hops already made
stay counted. A row of hearts at the top shows the hops. In Rainbow Gates mode
the bosses are the same, with the usual bounce-back instead of a poof. In the
sky levels, touching a storm cloud always poofs you back to the last well.

## World 4: Whispering Woods

Tall dark trees at dusk, glowing blue flowers and mushrooms, fireflies. From here
on Sparklemane can **wall-kick**: in the air against a wall, tap Jump and she
kicks off it 2.8 tiles up. Holding toward the wall and tapping Jump climbs it.
Thorny walls (brambles on the bark) can't be climbed. **Pip the star-owl**
flies along and carries a little light. Floating leaves are the moving
platforms here; they rest for a moment at each end. Green leaf whirlwinds work
like the candy updrafts.

| Level | New idea | Secrets |
|---|---|---|
| 4-1 Tall Trunks | **Wall-kick**: up a trunk, over stumps (kick back up if you drop into the pit), up a giant tree and a long glide | Apples above the second stump, above the giant tree and above the last trunk; the moon shard behind a crystal door at the foot of a tree |
| 4-2 Leaf Lifts | **Leaf lifts** past thorny cliffs, a drifting leaf and a bobbing one over a pit, a tall lift with a bee | Apples over the pit, on the tall cliff and above the last leaf; the moon shard in a tunnel under the tall cliff |
| 4-3 Glow Path | **At night**: Pip and glowing mushrooms show the way; jump over a thorny stump, kick up out of a deep well | Apples above the thorny stump, the tall trunk and the last trunk; the moon shard inside a hollow trunk |
| 4-4 Thorn Hollow | **Thorns**: bramble floors, thorny walls (glide in above the thorns, then kick), a branch under a thorn ceiling | Apples above the thorny hollow, the tall trunk and the last trunk; the moon shard behind a crystal door |
| 4-5 Whirlwind Glade | **Leaf whirlwinds**: beside a trunk, in a pit, and one that lifts you most of the way up a cliff with thorns low on it (kick the rest) | Apples between the pit whirlwinds, on the cliff and above the last whirlwind; the moon shard at the very top of the cliff whirlwind |
| 4-6 Treetop Flight | **Sky level** over the treetops: bramble tops below, storm clouds above, bees, a hollow tree to fly through | Apples between gates, low under a bee and in the victory rings; the moon shard inside the hollow tree |
| 4-7 Woods Beat | **Rhythm run** with a flute tune: kick up trunks on the beat, glide gaps, a long glide from a tall trunk | Apples above a trunk and in the hops; the moon shard above the tall trunk |
| 4-8 Old Grumblebark | **Boss**: a grumpy old tree. It shakes its crown and pinecones drop where the sparkles show, then roots poke up under little dirt puffs (move away). Then it yawns and bends down: hop on its head. | Apples on the two branches and above the tree |

## World 5: Rainbow Castle

High above the clouds, under the Grumble Storm. Towers with pink and purple
roofs, a sea of clouds below (bouncy if you fall). Sparklemane's horn now
**shines** by itself and lights up dark halls. No new move: every move so far
comes together here (two flaps, glide, wall-kick, springs, crumbly steps,
crystal doors).

| Level | New idea | Secrets |
|---|---|---|
| 5-1 Castle Gate | **Everything at once**: spring, kick up the gate tower, bounce across the moat, kick up a courtyard tower, long glide, steps to the great door | Apples over the moat, above the courtyard tower and above the steps; the moon shard behind a crystal door |
| 5-2 Crystal Halls | **Dark halls**: the horn lights the way; crystal doors to bump, a pillar to kick up, a soft pit, a tall hall | Apples in the upper hall, above the tall hall and on the stairs; the moon shard in a treasure room (jump over it, then come back to bump its door) |
| 5-3 Floating Steps | **Crumbly steps and rainbow air** over the cloud sea, a floating pillar to kick up | Apples over the step chain, beside the step tower and over the last rainbow air; the moon shard on top of the floating pillar |
| 5-4 Bell Tower | **Up the bell tower** in rainbow air, out of the top window, then kicks under a rain cloud | Apples by the bell, above the last pillar and over the last spring; the moon shard behind a crystal door |
| 5-5 Storm Ramparts | **Rain clouds** over the castle wall, crumbly bridges, a tall tower in the rain | Apples over a wall gap, above the tower and on the crumbly battlements; the moon shard behind a crystal door |
| 5-6 Over the Towers | **Sky level** between tower roofs and the storm, bobbing storm clouds, a bell arch | Apples between towers, low under a bee and in the victory rings; the moon shard inside the bell arch |
| 5-7 Castle Beat | **Rhythm run** with a bell tune: hops, pillars to kick on the beat, glide gaps | Apples above a pillar and in the hops; the moon shard above the tall pillar |
| 5-8 The Grumble Storm | **Boss**: a huge storm cloud. It drifts after you and rains; lightning strikes where the floor sparkles (move away). Then it sinks low and tired: hop on top. | Apples up in the air over the arena |

After the Grumble Storm the rainbow is whole, but the castle is empty, the herd
is gone and the Moon is fading. That is the start of Act 2 (see ROADMAP.md).

## World 6: Cloud Kingdom (Act 2 begins)

Bright sky, cloud hills and kites. **Wind currents** (white streaks) push
Sparklemane sideways: a tailwind carries a glide much further, a headwind slows
running. Some winds blow in **gusts** (the streaks fade while the wind rests).
The friend to free is **Breeze**.

| Level | New idea | Secrets |
|---|---|---|
| 6-1 Breezy Bridges | **Wind**: tailwind glides over gaps, a headwind to run into, a headwind jump (glide!) | Apples over the bee gap, above the cloud steps and over the last glide; the moon shard behind a crystal door |
| 6-2 Gusty Gaps | **Gusts**: wait for a strong headwind to rest, ride tailwinds between cloud islands | Apples by the bee, between the islands and over the last glide; the moon shard behind a crystal door |
| 6-3 Puff Towers | **Puffs and winds**: an updraft lifts you, a side wind at the top carries you onto a cloud tower | Apples over a pit puff, in the puff chain and above the finish tower; the moon shard on the high tower |
| 6-4 Thistle Breeze | **Thistles in the wind**: jump with the wind, a gusty crosswind over a thistle pit, thistle-topped pillars | Apples over the thistle floor, on the pit step and over the pillars; the moon shard behind a crystal door |
| 6-5 Windmill Heights | **Climb into the wind**: steps in a headwind, a wind that helps a wall-kick, crumbly steps between gusts | Apples above the cloud wall, over the crumbly steps and over the last glide; the moon shard behind a crystal door |
| 6-6 Kite Race | **Sky level** with cloud pillars, rain clouds and bees | Apples between pillars, low under a bee and in the victory rings; the moon shard inside the cloud arch |
| 6-7 Cloud Beat | **Rhythm run** with a flute tune | Apples above a pillar and in the hops; the moon shard above the tall pillar |
| 6-8 Sir Huffalot | **Boss**: a big puffy cloud. It breathes in, then blows a long gust toward the thistles (run toward it); then it blows little puffs along the floor (jump them). Out of breath, it sags low: hop on top. | Apples on the two cloud ledges and above the boss |

## World 7: Frosty Peaks

Snowy mountains, pine trees and falling snow. **Slippery ice** (shiny sheets on
the ground): Sparklemane is slow to speed up and slow to stop. New move: the
**horn stomp**. In the air, press the round **↓** button (or the Down arrow / S
key) to slam straight down. A stomp on top of an **ice block** smashes it. The
friend to free is **Snowdrop**.

| Level | New idea | Secrets |
|---|---|---|
| 7-1 Slippery Slopes | **Ice and the stomp**: an ice sheet, an ice plug that drops you into a tunnel under a thorny cliff, an ice slope ending in brambles | Apples above the bramble, in the hidden room and above the last spring; the moon shard in the room under the second plug |
| 7-2 Frozen Lake | **Ice islands** over gaps, a stomp tunnel, a long ice sheet with small gaps | Apples over the ice gaps, on the high ledge and over the last glide; the moon shard behind a crystal door |
| 7-3 Snowball Slide | **Snowballs on ice**, icy steps up a hill, a stomp tunnel with a snowball inside | Apples above the icy steps, on the ledge and above the spring; the moon shard behind a crystal door |
| 7-4 Avalanche Pass | **Ice blocks**: a tall block to stomp, two stomp tunnels, crumbly snow steps | Apples between the tunnels, on the crumbly steps and above the spring; the moon shard behind a crystal door |
| 7-5 Glacier Cave | **Dark ice cave**: an ice plug in the floor, crystal doors on ice | Apples between the doors, in the treasure room and at the finish; the moon shard in the treasure room |
| 7-6 Snowflake Flight | **Sky level** with ice pillars, snow clouds and bees | As in 6-6 |
| 7-7 Jingle Run | **Rhythm run** with a bell tune | As in 6-7 |
| 7-8 Grumblefrost | **Boss**: a big snow bear on an icy floor. It charges wall to wall; each bonk shakes icicles loose. When it is dizzy, hop (or stomp) on its head. 3 hops. | Apples on the two ledges and above the boss |

## World 8: Bubble Lagoon

A sandy lagoon with palm trees and a turquoise sea. New move: **swimming**. In
water every Jump press is a stroke up (as many as you like), holding Jump
floats, and you sink slowly otherwise. A stroke at the surface leaps you out
onto the bank. **Big bubbles** rise in columns: touch one to ride it up, press
Jump to hop off (wings refill). **Jellyfish** sting. The land is higher here
(top 7), so pools can be five tiles deep. The friend to free is **Coral**.

| Level | New idea | Secrets |
|---|---|---|
| 8-1 Splash Cove | **Swimming**: two pools, a bubble ride up a cliff, a swim under a rock wall, a bubble pit | Apples above the pool rock, under the wall and above the spring; the moon shard on the cliff |
| 8-2 Bubble Bay | **Bubble rides**: bubble pits, a long pit of bubbles and stone pillars, bubbles under a bramble ceiling | Apples on the high ledge, between the bramble bubbles and above the last pit; the moon shard above the pillars |
| 8-3 Coral Caves | **Over and under**: a long swim over coral, an underwater zig-zag, a flooded tunnel | Apples in the zig-zag, in the tunnel and above the spring; the moon shard at the end of the tunnel |
| 8-4 Jellyfish Reef | **Jellyfish**: swim under them in a deep pool, over a bubble pit, through a reef | Apples above the bubble pit, deep in the reef and above the spring; the moon shard in the reef floor |
| 8-5 Sunken Ship | **Dark ship**: flooded holds, a cabin wall to swim under, crystal doors, a bubble up through the hatch | Apples under the cabin wall, above the treasure room and near the finish; the moon shard in the treasure room |
| 8-6 Seagull Sky | **Sky level** with sea stacks, rain clouds and bees | As in 6-6 |
| 8-7 Steel Drum Beat | **Rhythm run** | As in 6-7 |
| 8-8 Captain Pinch | **Boss**: a big crab. It crouches, then hops toward you; pearls roll out when it lands. After two hops it is tired: hop on its shell. 3 hops. | Apples on the two ledges and above the boss |

## World 9: Tinker Gardens

A neat garden full of clockwork, with big brass gears turning in the
distance. **Gear wheels**: brass plates ride round a big turning gear; hop on,
ride, hop off. **Switches**: a blue floor switch makes the blue blocks solid and
the red ones open; a red switch does the opposite (red is solid at the start).
Switches set a colour rather than toggling, so missing one never breaks a later
puzzle. **Brass lifts and sliding plates** move up and down or side to side.
The friend to free is **Cogsworth**.

| Level | New idea | Secrets |
|---|---|---|
| 9-1 Cogwheel Path | **Gear wheels and switches**: a wheel over a pit, a red wall and a blue bridge, red steps, two wheels in a row | Apples over the bridge, between the two wheels and above the spring; the moon shard on the high ledge |
| 9-2 Switch Garden | **Red and blue**: walls and bridges, a switch on a ledge that builds a blue stair, red-blue-red bridges | Apples above the stair, above the middle island and above the last wheel; the moon shard above the blue switch island |
| 9-3 Gearworks | **Lifts and wheels**: a wheel up to a ledge, four brass lifts rising together, a switch island and a sliding plate | Apples on the high ledge, above the bridge and above the spring; the moon shard above the sliding plate |
| 9-4 Clocktower Climb | **Up the tower**: wall-kick to a switch that opens a red door, lifts up a clock face, a big wheel | Apples above the tower, on the high ledge and over the sliding plates; the moon shard on top of the clock face |
| 9-5 Midnight Workshop | **Dark switches**: switch walls in the dark, crystal doors, a switch-locked treasure room, a wheel up to the exit | Apples above the treasure room, near the switch and at the exit; the moon shard in the treasure room |
| 9-6 Kite Factory | **Sky level** with brass towers, rain clouds and bees | As in 6-6 |
| 9-7 Tick-Tock Beat | **Rhythm run** | As in 6-7 |
| 9-8 Sprocket | **Boss**: a wind-up robot. It charges wall to wall; each bonk shakes loose bolts. When it is dizzy, hop (or stomp) on its head. 3 hops. | Apples on the two ledges and above the boss |

## World 10: Moonrise Observatory (end of Act 2)

A starry night with a big pale Moon and the domed observatory on the hill.
**Star steps**: ledges of starlight that are only there while Sparklemane's
horn is close (they light up as she comes near; you can jump up through them).
**Telescopes**: stand on the pad and the telescope shows a hidden **star
bridge** for 6–9 seconds; it blinks for the last two seconds before it fades.
The friend to free is **Stella**, who shows that the moon shards are pieces of
the Moon. Act 3 (gathering moonlight) starts after this world.

| Level | New idea | Secrets |
|---|---|---|
| 10-1 Starlight Steps | **Star steps** over a pit, up to a high ledge, far apart over a long pit | Apples on the high ledge, over the long pit and above the spring; the moon shard at the end of the long pit |
| 10-2 Telescope Hill | **Telescopes**: a bridge over a pit, a star stair to a high ledge, two telescopes in a row | Apples on the high ledge, over the second bridge and over the last star steps; the moon shard above the middle telescope |
| 10-3 Comet Climb | **Climbing on starlight**: star steps beside a tall wall, a wall-kick shaft, star steps with a sliding plate | Apples on the tall wall, between the star steps and above the spring; the moon shard above the star steps |
| 10-4 Night Garden | **Night roses**: a star bridge over brambles, star steps over a rose bed, a crystal door, a telescope bridge to rising star steps | Apples above the rose bed, on the rising steps and above the spring; the moon shard above the rising steps |
| 10-5 The Dark Side | **Dark**: star steps and a telescope bridge lit only by the horn, crystal doors, a raised treasure room | Apples above the treasure room, near the gate and at the exit; the moon shard in the treasure room |
| 10-6 Shooting Stars | **Sky level** with stone pillars, clouds and bees | As in 6-6 |
| 10-7 Moonlight Waltz | **Rhythm run** | As in 6-7 |
| 10-8 Duskwing | **Boss**: a big night moth. Like King Grumblecloud it floats, sprinkles sleepy moon dust (stay out from under it), gets tired and sinks low: hop on its head. 3 hops. | Apples on the two ledges and above the boss |

## World 11: Firefly Marsh (Act 3 begins)

Act 3 is about gathering five **moonbeams** to relight the Moon; each Act 3
boss gives one. A warm dusk over the marsh with willows and fireflies. The pits
are murky **bog water** (falling in is a poof). **Lily pads** float on the bog:
stand still on one for a second and it sinks, then comes back. **Floating logs**
drift across, and small mossy islands give you a safe spot to wait for them.
In the dark, **fireflies** wait for Sparklemane, then fly ahead to the next spot
and light the way.

| Level | New idea | Secrets |
|---|---|---|
| 11-1 Lily Pond | **Lily pads**: close together, further apart with a mossy log, quick-sinking pads | Apples on the mossy log, over the quick pads and above the spring; the moon shard above the quick pads |
| 11-2 Reed Ridge | **Reeds** (brambles), ledges above the bog, a high ridge with logs and one pad | Apples above the ledges, above the first log and above the spring; the moon shard above the pad |
| 11-3 Willow Hollow | **Floating logs**, a willow wall to wall-kick, logs and an island in turn | Apples on top of the willow, above the island and above the spring; the moon shard above the second log |
| 11-4 Buzzing Bog | **Bees and toadstools**: bees high over the pads, bouncy toadstools, quick pads with a log | Apples between the toadstools, over the pads and above the spring; the moon shard above the log |
| 11-5 Firefly Night | **Dark**: fireflies lead over the pads, up a ridge of ledges and across a long bog | Apples above the top ledge, over the pads and above the spring; the moon shard above the log |
| 11-6 Dragonfly Flight | **Sky level** with willow trunks, clouds and bees | As in 6-6 |
| 11-7 Frog Chorus | **Rhythm run** | As in 6-7 |
| 11-8 Old Croaker | **Boss**: a big grumpy frog. Like Captain Pinch it hops toward you and seed pods roll out: run when it crouches, jump the pods, hop on its head when it is tired. 3 hops. | Apples on the two logs and above the boss |

## World 12: Starsand Desert

A golden evening over rolling dunes, with cacti and the first stars. **Sand
slides** (streaming sand with arrows) carry Sparklemane fast; jump off the end
and the leap keeps its speed, so it goes much further. **Sinking sand** is slow
going; stand still in it and she sinks, and her jumps get small (keep moving
to jump high). Cacti are prickly (brambles), sandstone crumbles, and there is
an oasis to swim across.

| Level | New idea | Secrets |
|---|---|---|
| 12-1 Dune Slide | **Sand slides**: a long leap over a wide gap, dunes stepping down, a long slide with cacti | Apples between the dunes, above the cacti and above the spring; the moon shard over the last gap |
| 12-2 Sinking Sands | **Sinking sand**: a low rock in the sand, rock steps rising out of it, a slide that throws you over a long pool | Apples on the high ledge, on the far ledge and above the spring; the moon shard above the rock |
| 12-3 Cactus Canyon | **Cacti**, a canyon wall to wall-kick, a slide off the top over a wide gap, sand and a slide in turn | Apples over the canyon gap, above the cactus and above the spring; the moon shard over the last gap |
| 12-4 Oasis | **Crumbly sandstone** pieces over a gap, the **oasis** to swim, a floating plate and crumbly steps up | Apples above the oasis, above the island and above the spring; the moon shard on the high ledge |
| 12-5 Starlit Tomb | **Dark**: a slide in the dark, crystal doors in sinking sand, a treasure room | Apples above the sand, in the treasure room and near the exit; the moon shard in the treasure room |
| 12-6 Shooting Star Sky | **Sky level** with sandstone towers, clouds and bees | As in 6-6 |
| 12-7 Desert Drums | **Rhythm run** | As in 6-7 |
| 12-8 Whirly Dune | **Boss**: a spinning swirl of sand. Like Sir Huffalot it breathes in and blows (run toward it so the wind can't push you onto the cactus), then blows little sand puffs to jump; when it runs out of breath and sags, hop on top. 3 hops. | Apples on the two ledges and above the boss |

## World 13: Ember Hills

A smoky orange sky with a big friendly volcano puffing steam. **Steam geysers**:
a vent hisses (a little steam), then puffs a tall column; stand on it when it
puffs and it launches Sparklemane up high (her wings refill). Some vents puff
all the time. **Hot coals** are prickly (brambles) and the pits glow with lava.

| Level | New idea | Secrets |
|---|---|---|
| 13-1 Steam Vents | **Geysers**: an always-on vent up to a high ledge, a timed vent, a vent that throws you over hot coals to an island vent | Apples on the high ledge, above the coals and above the spring; the moon shard above the coals |
| 13-2 Hissing Hollow | **A vent in a pit**, a tall wall with two timed vents, vents on islands over lava | Apples on the tall wall, over the lava and above the spring; the moon shard over the lava |
| 13-3 Coal Creek | **Hot coals**, floating basalt plates, a vent up to a high ledge, vents on rocks across a coal bed | Apples on the high ledge, over the coals and above the spring; the moon shard over the coals |
| 13-4 Chimney Climb | **Kick and puff**: a vent into a chimney to wall-kick, a staircase of timed vents, a vent onto a ledge with a vent, then a long glide | Apples on the chimney top, along the long glide and above the spring; the moon shard high above the glide |
| 13-5 Inside the Volcano | **Dark**: coals, a vent up to a crystal door, vents over lava, a vent up to the exit | Apples behind the crystal door, over the lava and near the exit; the moon shard over the lava |
| 13-6 Ember Sky | **Sky level** with basalt columns, clouds and bees | As in 6-6 |
| 13-7 Fire Dance | **Rhythm run** | As in 6-7 |
| 13-8 Puffy the Ember Drake | **Boss**: a round little dragon. Like King Grumblecloud it flies over and drops warm embers (stay out from under it), gets tired and sinks low: hop on its head. 3 hops. | Apples on the two ledges and above the boss |

## World 14: Sleepy Ghost Manor

A purple night, the old manor on the hill with warm windows and a crooked
tower. **Sleepy ghosts** float in the air and you can stand on their flat
backs; every few seconds one wobbles (nodding off), fades away for a moment,
then wakes again. Neighbouring ghosts nod off one after another, left to
right, so you can follow the wave. **Friendly ghosts** carry you along like
moving plates. **See-through walls** look solid, but you walk right through
them into secret rooms and tunnels. Thorny roses are brambles and old
floorboards crumble.

| Level | New idea | Secrets |
|---|---|---|
| 14-1 Sleepy Ghosts | **Sleepy ghosts** over a gap, friendly ghosts that carry you, sleepy ghosts like stairs to a balcony | Apples between the carrying ghosts, on the stairs and above the spring; the moon shard above the balcony |
| 14-2 Secret Passages | **See-through walls**: a way on that looks blocked, a secret tunnel through a block, a hidden attic | Apples in the tunnel, above the balcony and above the spring; the moon shard in the hidden attic |
| 14-3 Haunted Hall | **Creaky floorboards**, friendly ghosts over thorny roses, sleepy ghosts and floorboards in turn | Apples on the safe rug, above the ghosts and above the spring; the moon shard above the floorboards |
| 14-4 Creaky Attic | **A chimney** to wall-kick up to an attic room, sleepy ghosts over roses, ghosts that go up and down | Apples in the attic, on the far ledge and above the spring; the moon shard above the moving ghost |
| 14-5 The Cellar | **Dark**: sleepy ghosts, see-through walls with crystal doors behind, a treasure room | Apples between the doors, in the treasure room and near the exit; the moon shard in the treasure room |
| 14-6 Bat Flight | **Sky level** with chimney stacks, clouds and bees | As in 6-6 |
| 14-7 Spooky Shuffle | **Rhythm run** | As in 6-7 |
| 14-8 Grandpa Snooze | **Boss**: a big old ghost in a nightcap. Like Sir Huffalot he takes a big sleepy breath and yawns a gust (run toward him so it can't push you onto the thorns), then puffs little dream clouds to jump; when he runs out of breath and sags, hop on top. 3 hops. | Apples on the two ledges and above the boss |

## World 15: Silver Lake

The end of Act 3. A soft blue twilight over a still lake that mirrors the sky,
white birches on the shore and the nearly full Moon above. **Magic mirrors**
stand along the path, each with a faint beam of light above it. Run (or jump)
through one and the whole world flips: on the **sun side** the gold blocks are
solid and the silver ones are just shimmer; on the **moon side** it is the
other way round. Every level starts on the sun side. Mirrors always stand on
fixed ground, never on a block. Reeds are brambles.

| Level | New idea | Secrets |
|---|---|---|
| 15-1 Mirror, Mirror | **Magic mirrors**: a gold wall opens and a silver bridge appears; a mirror on an island between two bridges; mirror after mirror over a long gap | Apples above the island mirror, over the long gap and above the spring; the moon shard above the long gap |
| 15-2 Two Sides | Silver steps up to a ledge, **swimming** past a gold wall in the lake, a zigzag of gold and silver ledges over reeds | Apples on the ledge, above the zigzag and above the spring; the moon shard above the zigzag |
| 15-3 Birch Grove | Reeds, a **birch wall to wall-kick**, silver steps down, crumbly boards between mirrors | Apples above the silver steps, over the boards and above the spring; the moon shard above the boards |
| 15-4 Reflections | A silver floor under gold walls, a moving plate, **flipping in mid-air** by jumping through mirrors over a gap | Apples above the plate's mirror, above the mid-air mirror and above the spring; the moon shard above the mid-air mirror |
| 15-5 Moonlit Shore | **Dark**: mirrors, crystal doors over a gold bridge, a treasure room behind a silver wall that opens on the sun side | Apples between the doors, above the treasure room and near the exit; the moon shard in the treasure room |
| 15-6 Swan Flight | **Sky level** with birch trunks, clouds and bees | As in 6-6 |
| 15-7 Moonlight Sonata | **Rhythm run** | As in 6-7 |
| 15-8 Glimmerfin | **Boss**: a big silver fish with a little gold crown. Like Big Bonbon it flops toward you and silver bubbles roll out; jump them, and when it is tired, hop on its head. 3 hops. Then the Moon shines again and tells who sent the storm: Gloom, a lonely shadow. | Apples on the driftwood ledges and above the boss |

## World 16: Dreamy Clouds

Act 4 begins: the road to Gloom. A pink and lilac dream sky full of stars,
soft pillow clouds everywhere. **Dream bubbles** flip gravity: touch a
**pink** bubble (arrow up) and Sparklemane falls UP and runs along the
ceiling, upside down; Jump now jumps "down" from the ceiling, and wings and
gliding work the same way. A **blue** bubble (arrow down) puts her the right
way up. A hole in the ceiling is a pit (you would fall up into the sky), and
thorns can hang from the ceiling. Bosses in Act 4 give a **friendship star**
(four light the way to Gloom).

| Level | New idea | Secrets |
|---|---|---|
| 16-1 Upside Down | **Gravity flip**: run along the ceiling over a gap, holes in the ceiling, thorns hanging from the ceiling | Apples below the ceiling holes and above the spring; the moon shard below the thorns |
| 16-2 Pillow Fort | Over a pillow wall on the ceiling, ceiling steps up and down, floor and ceiling taking turns | Apples below the ceiling steps, in the turn-taking stretch and above the spring; the moon shard between the flips |
| 16-3 Sweet Dreams | Thorns on the floor with a safe ceiling, cloud steps, a ceiling with holes and thorns | Apples above the gap, below the last hole and above the spring; the moon shard below a hole |
| 16-4 Topsy-Turvy | Cross where the floor ends, wall-kick up a pillow tower to a high bubble, long ceiling holes to flap across | Apples in the tower stretch, below a hole and above the spring; the moon shard between the holes |
| 16-5 Night Light | **Dark**: flips with glowing mushrooms, crystal doors to go around on the ceiling | Apples between the doors, below the ceiling and near the exit; the moon shard below the hole |
| 16-6 Pillow Flight | **Sky level** with pillow towers, clouds and bees | As in 6-6 |
| 16-7 Lullaby Run | **Rhythm run** | As in 6-7 |
| 16-8 Dozy the Dream Sheep | **Boss**: a woolly cloud sheep in a nightcap. Like King Grumblecloud it floats above and drops sleepy dream clouds; stay out from under them, and when it gets tired and floats low, hop on its head. 3 hops. | Apples on the pillow ledges and above the boss |

## World 17: Toybox Tower

A warm nursery: wooden floorboards with a teal rug, giant toy blocks and a
beach ball behind, the tall block tower far away. **Wind-up cars** wait at
the edge of a gap; hop on and the car drives off with you (its key turns),
and left alone it drives back home. **Jack-in-the-boxes** sit on the floor:
stand on the lid, and when the box wobbles it is about to pop you up high.
**Toy blocks** are the crumbly tiles here: coloured blocks that tumble soon
after you step on them, with solid posts between the pieces. Marbles are
brambles.

| Level | New idea | Secrets |
|---|---|---|
| 17-1 Wind-Up Cars | **Wind-up cars** over gaps, a **jack-in-the-box** up to a shelf, **toy blocks** and a car over a pit | Apples on the shelf, over the blocks and above the spring; the moon shard above the car |
| 17-2 Jack in the Box | Jacks up two shelves, a jack in a pit over a block wall, jacks on posts over marbles | Apples on the top shelf, above the posts and above the spring; the moon shard above the posts |
| 17-3 Block Party | A long toy-block bridge, block steps, a wall-kick up the toy chest, up-and-down blocks and a car | Apples on the chest, above the car and above the spring; the moon shard above the blocks |
| 17-4 Clockwork Climb | Two cars in a row, two jacks up to a high shelf, a car to a jack that throws you over marbles to a toy shelf | Apples on the high shelf, above the car and above the spring; the moon shard above the toy shelf |
| 17-5 Bedtime | **Dark**: cars, jacks and crystal doors, a toy-block bridge, a jack up to a hidden shelf, a car to the exit | Apples between the doors, above the blocks and near the exit; the moon shard on the hidden shelf |
| 17-6 Paper Plane | **Sky level** with block towers, clouds and bees | As in 6-6 |
| 17-7 Music Box | **Rhythm run** | As in 6-7 |
| 17-8 Teddy Tumble | **Boss**: a big wind-up teddy bear with a key in his back. Like Big Bonbon he hops toward you and marbles roll out; jump them, and when his key stops turning he is tired: hop on his head. 3 hops. | Apples on the toy shelves and above the boss |

## World 18: Starlight Garden

A deep blue night garden in space: a starfield, pastel planets (one with a
ring), glowing teal moss and shining flowers. In the platform levels
**gravity is light**: jumps go about 4.6 tiles high and 8–9 tiles far, and
falling is slow. **Hop stars** float in the air: touch a golden star while
in the air for a fresh, full jump (and your wing flaps back); it comes back
after a moment. A chain of stars is spaced about one hop apart. Star-thistles
are brambles.

| Level | New idea | Secrets |
|---|---|---|
| 18-1 Moon Jumps | **Low gravity**: wide gaps and tall steps, a chain of **hop stars** over a chasm, stars over thistles | Apples above the star chain, above the thistles and above the spring; the moon shard above the thistle stars |
| 18-2 Star Hopping | One star, then two over gaps; a star stair up to a high garden; a long up-and-down star chain | Apples in the high garden, above the chain and above the spring; the moon shard above the chain |
| 18-3 Comet Trail | Floating crystal islands, moving crystal plates with a star between, crumbly star clouds and stars over thistles | Apples above the star, above the first cloud and above the spring; the moon shard above the middle cloud |
| 18-4 Moonflower Spires | Leaping between tall spires, a slow wall-kick up a narrow chimney, stars between spires over the void | Apples on the tallest spire, above the second star and above the spring; the moon shard above the middle spire |
| 18-5 Twilight Bloom | **Dark**: floaty gaps, stars over a chasm, crystal doors, a star stair up to a hidden balcony | Apples above the stars, on the balcony and near the exit; the moon shard on the balcony |
| 18-6 Shooting Stars | **Sky level** with crystal spires, clouds and bees | As in 6-6 |
| 18-7 Star Song | **Rhythm run** (normal gravity) | As in 6-7 |
| 18-8 Nebula the Star Whale | **Boss**: a round little sky whale with star freckles. Like King Grumblecloud it floats above and sprinkles falling stars; stay out from under them, and when it gets tired and floats low, hop on its head. 3 hops. | Apples on the crystal ledges and above the boss |

## World 19: Storm's Eye

The centre of the old storm: slate rock, silver-blue grass and great rings
of storm cloud wheeling around a bright, calm eye in the sky. Almost every
move from the earlier worlds comes back here, mixed together. New:
**thunderclouds** hang above the path. One flickers yellow (and a spot on
the ground glows) for about a second, then zaps a lightning bolt straight
down. Wait for the zap, then dash under before the next one. Thorns are
brambles.

| Level | Mix | Secrets |
|---|---|---|
| 19-1 Thunder Road | **Thunderclouds** on flat ground, crumbly cushions with a safe rock under a thundercloud, then a head wind with five thunderclouds | Apples above the safe rock, above the head wind and above the spring; the moon shard above the middle thundercloud |
| 19-2 Whirlwind | A tail wind over a gap, a wall-kick up a tall tower with thunderclouds on top, moving plates and a rest rock under gusts that come and go | Apples on the tower, above the first plate and above the spring; the moon shard above the second plate |
| 19-3 Mixed-Up Sky | Bouncy clouds, a jack-in-the-box, a geyser to a high ledge under a thundercloud, a long chain of hop stars (normal gravity, so they are close together) | Apples on the high ledge, above the star chain and above the spring; the moon shard above the chain |
| 19-4 Gale Tower | A dream bubble up to walk on the ceiling over thorns, magic mirrors that swap sun and moon blocks, wind-up cars and a rock with a thundercloud | Apples above the mirror bridge, above the first car and above the spring; the moon shard above the rock |
| 19-5 Blackout | **Dark**: thunderclouds, a sleepy ghost bridge, crystal doors, a jack up to a hidden ledge | Apples above the ghost bridge, above the ledge and near the exit; the moon shard on the ledge |
| 19-6 Lightning Flight | **Sky level** | As in 6-6 |
| 19-7 Thunder Drums | **Rhythm run** | As in 6-7 |
| 19-8 Thundertot | **Boss**: the storm's littlest grey cloud with a lightning-bolt cap. Like Sir Huffalot he takes a big breath and blows, sends little rain clouds, and sags when he runs out of breath. Hop on him 3 times. | Apples on the ledges and above the boss |

## World 20: Heart of the Sky

The finale. The storm has cleared into a golden sunrise; the castle stands
far away under a rainbow, with rosy rock and flowers in every colour. The
whole herd (Breeze, Snowdrop, Coral, Cogsworth and Stella) runs along behind
Sparklemane in every level, a little further back each. One level recaps
each act, then the last climb leads to Gloom. In Rainbow Gates mode, half
the questions here are **missing-number** questions: 7 × ? = 56, with three
numbers from 1–12 to choose from.

| Level | Recap | Secrets |
|---|---|---|
| 20-1 Rainbow Homecoming | Act 1: a rainbow rail, rails over a pit, a candy updraft up to a long glide | Apples above the first rail, above the glide and above the spring; the moon shard above the high ledge |
| 20-2 The Herd Runs | Act 2: a tail wind, moving plates with a rest rock, bouncy clouds and crumbly clouds | Apples above the rest rock, above the bouncy clouds and above the spring; the moon shard above the crumbly clouds |
| 20-3 Moonbeam Path | Act 3: a geyser to a ledge, a sleepy ghost bridge, a magic mirror bridge | Apples above the ghosts, above the mirror bridge and above the spring; the moon shard high above the mirror bridge |
| 20-4 Friendship Bridge | Act 4: jack-in-the-boxes up toy towers, wind-up cars, a long chain of hop stars | Apples above the cars, above the star chain and above the spring; the moon shard above the chain |
| 20-5 Heart of the Sky | The last climb: a spring staircase and a glide, a tail wind over crumbly clouds, a geyser and a wall-kick | Apples above the clouds, above the geyser ledge and above the spring; the moon shard above the wall |
| 20-6 Rainbow Flight | **Sky level** | As in 6-6 |
| 20-7 Celebration Song | **Rhythm run** | As in 6-7 |
| 20-8 Gloom | **Boss**, but a friendly one: Gloom is a soft little shadow with big eyes and a tiny star on an antenna. Their sad shadow-drops fall from above; when they get tired and float low, give them a friendly boop on the head. After 3 boops Gloom glows lilac and smiles. The ending: Gloom joins the herd, a big celebration at the castle, then **The End**. | Apples on the ledges and above Gloom |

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
8. **Wide gap.** Jump, flap, touch the feather crystal mid-air, then flap again. **Rainbow Gate 4** follows.
9. **Tower with walls.** An optional climb for testing wall-kick (switch it on in the tuning panel).
10. **Cloud ladder.** Climb up, then drop down to test wing glide.

## The tuning panel (⚙)

- Every movement number from handover §5 is a slider. Changes apply instantly and
  are remembered on that device. Changed values turn yellow.
- Toggles switch coyote time, the jump buffer, corner correction and ledge assist
  on and off, so you can feel the difference. They also unlock the later
  abilities early for testing (wing glide, wall-kick), and turn on
  infinite flaps, 70 % slow motion and the hitbox.
- The readout shows fps, speed, the live coyote and buffer timers and how the last
  jump happened (normal / coyote / buffered / flap / wall-kick). A pink tag flashes
  when coyote time, the jump buffer, corner correction or ledge assist saves a jump.
- **Copy values** copies the numbers as code, ready to paste over `DEFAULT_TUNING`
  in `src/tuning.js`, so a good feel becomes the default for everyone.
- **Reset** goes back to the defaults.

## Replacing the unicorn with your own model

Put a GLB at `assets/models/unicorn.glb` and it replaces the primitive unicorn
automatically. The model should:

- be about 1.5 units long, with feet at y = 0 and facing +x
- have animation clips named `run`, `jump`, `fall`, `flap`, `idle` and `cheer`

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
levels/w1-sky, w2-sky    sky levels; w1-boss, w2-boss: boss arenas
levels/w3-*.json         World 3 levels, sky level, rhythm run and boss arena
levels/w4-*.json         World 4 (Whispering Woods)
levels/w5-*.json         World 5 (Rainbow Castle)
levels/w6-*.json         World 6 (Cloud Kingdom)
levels/w7-*.json         World 7 (Frosty Peaks)
levels/w8-*.json         World 8 (Bubble Lagoon)
levels/w9-*.json         World 9 (Tinker Gardens)
levels/w10-*.json        World 10 (Moonrise Observatory)
levels/w11-*.json        World 11 (Firefly Marsh)
levels/w12-*.json        World 12 (Starsand Desert)
levels/w13-*.json        World 13 (Ember Hills)
levels/w14-*.json        World 14 (Sleepy Ghost Manor)
levels/w15-*.json        World 15 (Silver Lake)
levels/w16-*.json        World 16 (Dreamy Clouds)
levels/w17-*.json        World 17 (Toybox Tower)
levels/w18-*.json        World 18 (Starlight Garden)
levels/w19-*.json        World 19 (Storm's Eye)
levels/w20-*.json        World 20 (Heart of the Sky)
tools/make_levels.py     builds the level files
src/main.js              boot and game loop (fixed 60 Hz physics, interpolated drawing)
src/tuning.js            every movement number, plus the debug panel slider ranges
src/player.js            unicorn controller: run, jump, wings, glide, updrafts, sky flight, coyote, buffer
src/physics.js           tile collision, one-way platforms, corner correction, ledge assist
src/camera.js            follow camera: look-ahead, dead-zone, landing bob, taller view in the sky and boss levels
src/unicorn.js           primitive unicorn rig, rainbow mane, GLB swap slot
src/input.js             touch pad, jump button, tap-to-flap zone, keyboard
src/audio.js             synthesized sound effects and the rhythm-run music (no audio files)
src/particles.js         glowing star sparkles and soft dust
src/save.js              localStorage, all wrapped in try/catch
src/world/levelLoader.js builds the land, clouds, plants and the layered backdrop from a level file
src/world/entities.js    wishing wells (also floating ones), springs, feather crystals, candy updrafts
src/world/tiles.js       bouncy clouds, crumble clouds, crystal walls
src/world/rails.js       rainbow rails and mine-cart tracks: shape, drawing, where the hooves slide
src/world/movers.js      floating crystal platforms, icicles, glowing mushrooms
src/world/enemies.js     bees, puffballs, rain clouds, storm clouds
src/world/boss.js        the bosses, their falling shards and rolling gumballs
src/world/collectibles.js gems, golden apples, moon shard, the finish (hidden until a boss is happy)
src/levels.js            worlds and level list, map positions, unlocking, saved best gems / apples / moon
src/math/mathEngine.js   fact choice, spaced repetition, mastery, near-miss answers
src/math/rainbowGate.js  the gate, its sign and the answer bubbles
src/math/hints.js        draws the question, dot-grid and counting-ladder hints
src/ui/                  rotate overlay, tuning panel, menus, world map, story cards, grown-ups screen
```

## What's next (handover milestones)

1. ~~Movement sandbox~~ done
2. ~~Level loader + World 1 level 1~~ done
3. ~~2.5D dressing~~ first pass done: layered backdrop, soft land, sparkles. Still to come: foreground layer and wind-swept leaves
4. ~~Math Mode~~ first pass done: Rainbow Gates with bubbles, hints, spaced repetition, grown-ups screen. Still to come: other gate types (stepping stones, missing factor, treasure chest, finale), number-pad answers, speedy star
5. Offline packaging: manifest, service worker and icons are in; only the airplane-mode check on a phone is left
6. ~~World 1 levels and rhythm run~~ done, ~~world map~~ done. Still to come: save slots, wardrobe, level editor, Night versions (the moon shards)
7. ~~World 2~~ done, with wings instead of the dash, a sky level and a boss in each world, and the story. ~~World 3~~, ~~World 4~~ and ~~World 5~~, ~~World 6~~, ~~World 7~~, ~~World 8~~, ~~World 9~~, ~~World 10~~, ~~World 11~~, ~~World 12~~, ~~World 13~~, ~~World 14~~, ~~World 15~~, ~~World 16~~, ~~World 17~~, ~~World 18~~, ~~World 19~~ and ~~World 20~~ done (glide, updrafts, wall-kick, Pip, horn shine, the Grumble Storm, wind, ice, horn stomp, swimming, bubbles, gears, switches, star steps, telescopes, lily pads, fireflies, sand slides, sinking sand, steam geysers, friendly ghosts, see-through walls, magic mirrors, gravity flip, wind-up toys, jack-in-the-boxes, low gravity, hop stars, thunderclouds) and the finale with the herd and Gloom. All four acts are complete. as laid out in ROADMAP.md, Wish Stars, Night versions, Herd Replay
8. Polish: music, juice, performance pass on a real iPhone

Still open from the handover: whether to add same-device co-op later.
