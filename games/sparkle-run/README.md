# Sparkle Run

A relaxed, kid-friendly 2.5D jump-and-run starring a unicorn, built from the
Starmane handover. It runs fully offline on iPhone in landscape once it has
been opened once.

**Current stage: milestone 1, the movement sandbox.** One test level that
exercises every movement feature, the rotate overlay, touch controls and a live
tuning panel. The feel is meant to be signed off here before levels, parallax
and Math Mode are built.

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
`sparkle-run-v2`) so phones pick up the new files. Any new file must also be
added to `FILES` in `sw.js`.

Opening `index.html` straight from disk doesn't work, because browsers block
JavaScript modules on `file://`. For desktop testing, run a local server in the
folder (for example `python3 -m http.server`) and open `http://localhost:8000`.

## Controls

Hold the phone sideways. If it's upright, the game pauses and asks you to turn it.

| | Phone | Keyboard |
|---|---|---|
| Run | Left thumb on **◀ ▶** (slide between them) | ← → or A D |
| Jump | **JUMP** button. Tap for a hop, hold for a big jump | Space |
| Rainbow Dash | Swipe on the right half of the screen, 8 directions | Shift or X (hold ↑ ↓ to aim) |
| Drop through a cloud | – | ↓ + Space |
| Pause | ❚❚ button, top right | – |
| Tuning panel | ⚙ button, top right | ` key |

Younger kids can switch dashing to a button in the pause menu (**🌈 Dash: button**).
It then dashes the way the unicorn is facing, or the way the ◀ ▶ pad is pressed.

The mane shows whether a dash is ready: full rainbow means ready, grey means
used. It flashes back to rainbow when the dash refills, which happens on
landing, at a crystal or on a spring.

No lives and no game over. Touching brambles or falling into a pit poofs the
unicorn back to the last wishing well in under half a second.

## The sandbox level

Left to right, each section tests one thing:

1. **Step-up.** Small hops.
2. **Ceiling with a one-tile hole.** Corner correction: jump up slightly off-centre
   and the unicorn slips through instead of bonking.
3. **Gaps of 3 and 4 tiles.** Comfortable jumps, and coyote time when you jump late.
4. **Ledges 3 tiles high.** These need a full held jump (3.5 tiles).
5. **Cloud platforms.** Jump up through them, and press ↓ + Space to drop down.
6. **Bramble patch.** Instant respawn.
7. **Spring.** Launches you onto the high ledge.
8. **Wide gap.** Jump, dash, grab the crystal mid-air, then dash again.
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
levels/sandbox.json      the test level, in the level format from handover §8
src/main.js              boot and game loop (fixed 60 Hz physics, interpolated drawing)
src/tuning.js            every movement number, plus the debug panel slider ranges
src/player.js            unicorn controller: run, jump, dash, coyote, buffer, abilities
src/physics.js           tile collision, one-way platforms, corner correction, ledge assist
src/camera.js            follow camera: look-ahead, dead-zone, dash push-in, landing bob
src/unicorn.js           primitive unicorn rig, rainbow mane, GLB swap slot
src/input.js             touch pad, jump button, swipe-to-dash, keyboard
src/audio.js             synthesized sound effects (no audio files)
src/particles.js         pooled sparkles and dust
src/save.js              localStorage, all wrapped in try/catch
src/world/levelLoader.js builds tiles and the simple backdrop from a level file
src/world/entities.js    wishing wells, springs, dash crystals
src/ui/                  rotate overlay, tuning panel, menus
```

## What's next (handover milestones)

1. ~~Movement sandbox~~ ← done, waiting for a feel check on a real iPhone
2. Level loader + World 1 level 1 (Puffcloud Meadow): gems, goal, more tile types
3. 2.5D dressing: full parallax layers, foreground, particles
4. Math Mode: Rainbow Gates, spaced repetition, hints, parent screen with heat map
5. Offline packaging: manifest, service worker and icons are already in, so only the airplane-mode check on a phone is left
6. World 1 content, world map, save slots, wardrobe, level editor
7. Worlds 2–4 + finale, abilities, Wish Stars, Night versions, Herd Replay
8. Polish: music, juice, performance pass on a real iPhone

Still open from the handover: the unicorn's name (placeholder **Pip**), the
child's age and current times tables (these become default settings), and
whether to add same-device co-op later.
