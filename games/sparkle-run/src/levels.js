// Worlds, levels, unlocking, and saved progress per level.
// Progress: { [id]: { done, bestGems, apples: [bool, bool, bool], moon } }
// Map nodes are positions on the world map (0–1000 × 0–420).

import { load, save } from './save.js';

export const PRACTICE = { id: 'sandbox', name: 'Practice field', blurb: 'Try every move', node: [55, 335] };
// (`was`: the level that used to come before this one, so levels opened before
// the sky levels and bosses were added stay open)
export const WORLDS = [
  {
    n: 1, name: 'Sunny Meadow', theme: 'meadow', practice: PRACTICE, piece: 'red and orange',
    levels: [
      { id: 'w1-l1', name: 'Puffcloud Meadow', blurb: 'Bouncy clouds', node: [160, 300] },
      { id: 'w1-l2', name: 'Crumble Clouds', blurb: 'Clouds that drop', node: [265, 185] },
      { id: 'w1-l3', name: 'Crystal Hollow', blurb: 'Bump the crystal', node: [375, 300] },
      { id: 'w1-l4', name: 'Rainbow Rails', blurb: 'Slide along rainbows', node: [485, 185] },
      { id: 'w1-l5', name: 'Springtop Hills', blurb: 'Springs everywhere', node: [595, 300] },
      { id: 'w1-sky', name: 'Rainbow Skies', blurb: 'Fly!', node: [705, 185], sky: true },
      { id: 'w1-l6', name: 'Meadow Beat', blurb: 'Run to the music', node: [815, 300], beat: true, was: 'w1-l5' },
      { id: 'w1-boss', name: 'King Grumblecloud', blurb: 'Cheer up the king', node: [920, 175], boss: true },
    ],
  },
  {
    n: 2, name: 'Glimmer Caves', theme: 'cave', ability: 'Bigger wings', abilityHint: 'Now you can flap twice in the air.', piece: 'yellow and green',
    levels: [
      { id: 'w2-l1', name: 'Glow Grotto', blurb: 'Two flaps!', node: [75, 300], was: 'w1-l6' },
      { id: 'w2-l2', name: 'Drifting Crystals', blurb: 'Moving platforms', node: [195, 185] },
      { id: 'w2-l3', name: 'Icicle Hall', blurb: 'Watch the ceiling', node: [315, 300] },
      { id: 'w2-l4', name: 'Mushroom Dark', blurb: 'Glowing mushrooms', node: [435, 185] },
      { id: 'w2-l5', name: 'Crystal Mine', blurb: 'Mine-cart ride', node: [555, 300] },
      { id: 'w2-sky', name: 'Crystal Updraft', blurb: 'Fly through the cave', node: [675, 185], sky: true },
      { id: 'w2-l6', name: 'Cave Beat', blurb: 'Run to the music', node: [795, 300], beat: true, was: 'w2-l5' },
      { id: 'w2-boss', name: 'Rumblestone', blurb: 'Cheer up the rock', node: [915, 175], boss: true },
    ],
  },
  {
    n: 3, name: 'Candy Cliffs', theme: 'candy', ability: 'Glide', abilityHint: 'Hold Jump while falling to glide far.', piece: 'blue',
    levels: [
      { id: 'w3-l1', name: 'Sugar Slopes', blurb: 'Glide!', node: [75, 300] },
      { id: 'w3-l2', name: 'Cotton Candy Drafts', blurb: 'Ride the warm air', node: [195, 185] },
      { id: 'w3-l3', name: 'Gumdrop Bounce', blurb: 'Bounce, then glide', node: [315, 300] },
      { id: 'w3-l4', name: 'Wafer Bridges', blurb: 'Wafers that drop', node: [435, 185] },
      { id: 'w3-l5', name: 'Peppermint Rails', blurb: 'Rails and glides', node: [555, 300] },
      { id: 'w3-sky', name: 'Sprinkle Skies', blurb: 'Fly!', node: [675, 185], sky: true },
      { id: 'w3-l6', name: 'Candy Beat', blurb: 'Run to the music', node: [795, 300], beat: true },
      { id: 'w3-boss', name: 'Big Bonbon', blurb: 'Cheer up the sweet', node: [915, 175], boss: true },
    ],
  },
  {
    n: 4, name: 'Whispering Woods', theme: 'woods', ability: 'Wall-kick', abilityHint: 'Jump at a wall, then tap Jump again to kick off it. Keep pushing toward the wall to climb.', piece: 'purple',
    levels: [
      { id: 'w4-l1', name: 'Tall Trunks', blurb: 'Kick up the trees', node: [75, 300] },
      { id: 'w4-l2', name: 'Leaf Lifts', blurb: 'Ride the leaves', node: [195, 185] },
      { id: 'w4-l3', name: 'Glow Path', blurb: 'Pip lights the way', node: [315, 300] },
      { id: 'w4-l4', name: 'Thorn Hollow', blurb: 'Not on the thorns!', node: [435, 185] },
      { id: 'w4-l5', name: 'Whirlwind Glade', blurb: 'Leaf whirlwinds', node: [555, 300] },
      { id: 'w4-sky', name: 'Treetop Flight', blurb: 'Fly!', node: [675, 185], sky: true },
      { id: 'w4-l6', name: 'Woods Beat', blurb: 'Run to the music', node: [795, 300], beat: true },
      { id: 'w4-boss', name: 'Old Grumblebark', blurb: 'Cheer up the tree', node: [915, 175], boss: true },
    ],
  },
  {
    n: 5, name: 'Rainbow Castle', theme: 'castle', ability: 'Horn shine', abilityHint: 'Sparklemane’s horn now glows by itself and lights up dark halls. Every move so far comes together here.', piece: 'rainbow',
    levels: [
      { id: 'w5-l1', name: 'Castle Gate', blurb: 'Up to the great door', node: [75, 300] },
      { id: 'w5-l2', name: 'Crystal Halls', blurb: 'Your horn shines', node: [195, 185] },
      { id: 'w5-l3', name: 'Floating Steps', blurb: 'Over the cloud sea', node: [315, 300] },
      { id: 'w5-l4', name: 'Bell Tower', blurb: 'Up and up', node: [435, 185] },
      { id: 'w5-l5', name: 'Storm Ramparts', blurb: 'Mind the rain', node: [555, 300] },
      { id: 'w5-sky', name: 'Over the Towers', blurb: 'Fly!', node: [675, 185], sky: true },
      { id: 'w5-l6', name: 'Castle Beat', blurb: 'Run to the bells', node: [795, 300], beat: true },
      { id: 'w5-boss', name: 'The Grumble Storm', blurb: 'Cheer up the storm', node: [915, 175], boss: true },
    ],
  },
  {
    n: 6, name: 'Cloud Kingdom', theme: 'clouds', ability: 'Wind currents', abilityHint: 'White streaks show the wind. It carries a glide far, and slows you down when you run into it. Some winds blow in gusts: wait for them to rest.', friend: 'Breeze',
    levels: [
      { id: 'w6-l1', name: 'Breezy Bridges', blurb: 'Glide with the wind', node: [75, 300] },
      { id: 'w6-l2', name: 'Gusty Gaps', blurb: 'Wait for the gust', node: [195, 185] },
      { id: 'w6-l3', name: 'Puff Towers', blurb: 'Up and across', node: [315, 300] },
      { id: 'w6-l4', name: 'Thistle Breeze', blurb: 'Jump with the wind', node: [435, 185] },
      { id: 'w6-l5', name: 'Windmill Heights', blurb: 'Climb into the wind', node: [555, 300] },
      { id: 'w6-sky', name: 'Kite Race', blurb: 'Fly!', node: [675, 185], sky: true },
      { id: 'w6-l6', name: 'Cloud Beat', blurb: 'Run to the music', node: [795, 300], beat: true },
      { id: 'w6-boss', name: 'Sir Huffalot', blurb: 'Free Breeze', node: [915, 175], boss: true },
    ],
  },
  {
    n: 7, name: 'Frosty Peaks', theme: 'frost', ability: 'Horn stomp', abilityHint: 'In the air, press the ↓ button to slam straight down. A stomp on top of an ice block smashes it. Ice floors are slippery: slow down early!', friend: 'Snowdrop',
    levels: [
      { id: 'w7-l1', name: 'Slippery Slopes', blurb: 'Stomp the ice', node: [75, 300] },
      { id: 'w7-l2', name: 'Frozen Lake', blurb: 'Slide and hop', node: [195, 185] },
      { id: 'w7-l3', name: 'Snowball Slide', blurb: 'Watch out below', node: [315, 300] },
      { id: 'w7-l4', name: 'Avalanche Pass', blurb: 'Smash through', node: [435, 185] },
      { id: 'w7-l5', name: 'Glacier Cave', blurb: 'Ice in the dark', node: [555, 300] },
      { id: 'w7-sky', name: 'Snowflake Flight', blurb: 'Fly!', node: [675, 185], sky: true },
      { id: 'w7-l6', name: 'Jingle Run', blurb: 'Run to the music', node: [795, 300], beat: true },
      { id: 'w7-boss', name: 'Grumblefrost', blurb: 'Free Snowdrop', node: [915, 175], boss: true },
    ],
  },
  {
    n: 8, name: 'Bubble Lagoon', theme: 'lagoon', ability: 'Swimming', abilityHint: 'In water, tap Jump to swim up, as often as you like. Tap at the top to leap out. Touch a big bubble to ride it up; tap Jump to hop off.', friend: 'Coral',
    levels: [
      { id: 'w8-l1', name: 'Splash Cove', blurb: 'Swim!', node: [75, 300] },
      { id: 'w8-l2', name: 'Bubble Bay', blurb: 'Ride the bubbles', node: [195, 185] },
      { id: 'w8-l3', name: 'Coral Caves', blurb: 'Over and under', node: [315, 300] },
      { id: 'w8-l4', name: 'Jellyfish Reef', blurb: 'Swim low', node: [435, 185] },
      { id: 'w8-l5', name: 'Sunken Ship', blurb: 'Dark waters', node: [555, 300] },
      { id: 'w8-sky', name: 'Seagull Sky', blurb: 'Fly!', node: [675, 185], sky: true },
      { id: 'w8-l6', name: 'Steel Drum Beat', blurb: 'Run to the music', node: [795, 300], beat: true },
      { id: 'w8-boss', name: 'Captain Pinch', blurb: 'Free Coral', node: [915, 175], boss: true },
    ],
  },
  {
    n: 9, name: 'Tinker Gardens', theme: 'tinker', ability: 'Gears and switches', abilityHint: 'Hop onto the brass plates riding round the big gears. Step on a blue switch to make blue blocks solid; a red switch brings the red blocks back.', friend: 'Cogsworth',
    levels: [
      { id: 'w9-l1', name: 'Cogwheel Path', blurb: 'Ride the gears', node: [75, 300] },
      { id: 'w9-l2', name: 'Switch Garden', blurb: 'Red and blue', node: [195, 185] },
      { id: 'w9-l3', name: 'Gearworks', blurb: 'Lifts and wheels', node: [315, 300] },
      { id: 'w9-l4', name: 'Clocktower Climb', blurb: 'Up the tower', node: [435, 185] },
      { id: 'w9-l5', name: 'Midnight Workshop', blurb: 'Switches in the dark', node: [555, 300] },
      { id: 'w9-sky', name: 'Kite Factory', blurb: 'Fly!', node: [675, 185], sky: true },
      { id: 'w9-l6', name: 'Tick-Tock Beat', blurb: 'Run to the music', node: [795, 300], beat: true },
      { id: 'w9-boss', name: 'Sprocket', blurb: 'Free Cogsworth', node: [915, 175], boss: true },
    ],
  },
  {
    n: 10, name: 'Moonrise Observatory', theme: 'moon', ability: 'Star steps and telescopes', abilityHint: 'Star steps light up when your horn comes close: then you can stand on them. Stand on a telescope and it shows a star bridge for a few seconds. Hurry before it blinks away!', friend: 'Stella',
    levels: [
      { id: 'w10-l1', name: 'Starlight Steps', blurb: 'Steps of light', node: [75, 300] },
      { id: 'w10-l2', name: 'Telescope Hill', blurb: 'Look, then hurry', node: [195, 185] },
      { id: 'w10-l3', name: 'Comet Climb', blurb: 'Up to the stars', node: [315, 300] },
      { id: 'w10-l4', name: 'Night Garden', blurb: 'Roses and stars', node: [435, 185] },
      { id: 'w10-l5', name: 'The Dark Side', blurb: 'Stars in the dark', node: [555, 300] },
      { id: 'w10-sky', name: 'Shooting Stars', blurb: 'Fly!', node: [675, 185], sky: true },
      { id: 'w10-l6', name: 'Moonlight Waltz', blurb: 'Run to the music', node: [795, 300], beat: true },
      { id: 'w10-boss', name: 'Duskwing', blurb: 'Free Stella', node: [915, 175], boss: true },
    ],
  },
  {
    n: 11, name: 'Firefly Marsh', theme: 'marsh', ability: 'Lily pads and fireflies', abilityHint: 'Lily pads sink if you stand still on them, so keep hopping. In the dark, the fireflies fly ahead and show the way.', moonbeam: true,
    levels: [
      { id: 'w11-l1', name: 'Lily Pond', blurb: 'Hop, hop, hop', node: [75, 300] },
      { id: 'w11-l2', name: 'Reed Ridge', blurb: 'Mind the reeds', node: [195, 185] },
      { id: 'w11-l3', name: 'Willow Hollow', blurb: 'Ride the logs', node: [315, 300] },
      { id: 'w11-l4', name: 'Buzzing Bog', blurb: 'Bees and toadstools', node: [435, 185] },
      { id: 'w11-l5', name: 'Firefly Night', blurb: 'Follow the lights', node: [555, 300] },
      { id: 'w11-sky', name: 'Dragonfly Flight', blurb: 'Fly!', node: [675, 185], sky: true },
      { id: 'w11-l6', name: 'Frog Chorus', blurb: 'Run to the music', node: [795, 300], beat: true },
      { id: 'w11-boss', name: 'Old Croaker', blurb: 'Win a moonbeam', node: [915, 175], boss: true },
    ],
  },
  {
    n: 12, name: 'Starsand Desert', theme: 'desert', ability: 'Sand slides and sinking sand', abilityHint: 'Sand slides carry you fast: jump off the end for a long leap. Sinking sand is slow, and if you stand still you sink and your jumps get small. Keep moving!', moonbeam: true,
    levels: [
      { id: 'w12-l1', name: 'Dune Slide', blurb: 'Whoosh!', node: [75, 300] },
      { id: 'w12-l2', name: 'Sinking Sands', blurb: 'Keep moving', node: [195, 185] },
      { id: 'w12-l3', name: 'Cactus Canyon', blurb: 'Prickly!', node: [315, 300] },
      { id: 'w12-l4', name: 'Oasis', blurb: 'A cool swim', node: [435, 185] },
      { id: 'w12-l5', name: 'Starlit Tomb', blurb: 'Down in the dark', node: [555, 300] },
      { id: 'w12-sky', name: 'Shooting Star Sky', blurb: 'Fly!', node: [675, 185], sky: true },
      { id: 'w12-l6', name: 'Desert Drums', blurb: 'Run to the music', node: [795, 300], beat: true },
      { id: 'w12-boss', name: 'Whirly Dune', blurb: 'Win a moonbeam', node: [915, 175], boss: true },
    ],
  },
  {
    n: 13, name: 'Ember Hills', theme: 'ember', ability: 'Steam geysers', abilityHint: 'A steam vent hisses a little, then puffs. Stand on it when it puffs and it launches you up high. Some vents puff all the time.', moonbeam: true,
    levels: [
      { id: 'w13-l1', name: 'Steam Vents', blurb: 'Up, up, up!', node: [75, 300] },
      { id: 'w13-l2', name: 'Hissing Hollow', blurb: 'Wait for the puff', node: [195, 185] },
      { id: 'w13-l3', name: 'Coal Creek', blurb: 'Hot, hot, hot!', node: [315, 300] },
      { id: 'w13-l4', name: 'Chimney Climb', blurb: 'Kick and puff', node: [435, 185] },
      { id: 'w13-l5', name: 'Inside the Volcano', blurb: 'Down in the dark', node: [555, 300] },
      { id: 'w13-sky', name: 'Ember Sky', blurb: 'Fly!', node: [675, 185], sky: true },
      { id: 'w13-l6', name: 'Fire Dance', blurb: 'Run to the music', node: [795, 300], beat: true },
      { id: 'w13-boss', name: 'Puffy the Ember Drake', blurb: 'Win a moonbeam', node: [915, 175], boss: true },
    ],
  },
  {
    n: 14, name: 'Sleepy Ghost Manor', theme: 'manor', ability: 'Friendly ghosts and see-through walls', abilityHint: 'You can stand on the friendly ghosts. When one wobbles it is nodding off, so hop away! Some walls are not really there: walk into them to find secret rooms.', moonbeam: true,
    levels: [
      { id: 'w14-l1', name: 'Sleepy Ghosts', blurb: 'Shh, they are napping', node: [75, 300] },
      { id: 'w14-l2', name: 'Secret Passages', blurb: 'Walk through walls', node: [195, 185] },
      { id: 'w14-l3', name: 'Haunted Hall', blurb: 'Creaky floors', node: [315, 300] },
      { id: 'w14-l4', name: 'Creaky Attic', blurb: 'Up the chimney', node: [435, 185] },
      { id: 'w14-l5', name: 'The Cellar', blurb: 'Down in the dark', node: [555, 300] },
      { id: 'w14-sky', name: 'Bat Flight', blurb: 'Fly!', node: [675, 185], sky: true },
      { id: 'w14-l6', name: 'Spooky Shuffle', blurb: 'Run to the music', node: [795, 300], beat: true },
      { id: 'w14-boss', name: 'Grandpa Snooze', blurb: 'Win a moonbeam', node: [915, 175], boss: true },
    ],
  },
  {
    n: 15, name: 'Silver Lake', theme: 'lake', ability: 'Magic mirrors', abilityHint: 'Run through a magic mirror to flip the world. On the sun side the gold blocks are solid; on the moon side the silver ones are. Jumping over a mirror counts too!', moonbeam: true,
    levels: [
      { id: 'w15-l1', name: 'Mirror, Mirror', blurb: 'Flip the world', node: [75, 300] },
      { id: 'w15-l2', name: 'Two Sides', blurb: 'Sun and moon', node: [195, 185] },
      { id: 'w15-l3', name: 'Birch Grove', blurb: 'Up the white trees', node: [315, 300] },
      { id: 'w15-l4', name: 'Reflections', blurb: 'Flip in mid-air', node: [435, 185] },
      { id: 'w15-l5', name: 'Moonlit Shore', blurb: 'Mirrors in the dark', node: [555, 300] },
      { id: 'w15-sky', name: 'Swan Flight', blurb: 'Fly!', node: [675, 185], sky: true },
      { id: 'w15-l6', name: 'Moonlight Sonata', blurb: 'Run to the music', node: [795, 300], beat: true },
      { id: 'w15-boss', name: 'Glimmerfin', blurb: 'Win the last moonbeam', node: [915, 175], boss: true },
    ],
  },
  {
    n: 16, name: 'Dreamy Clouds', theme: 'dream', ability: 'Gravity flip', abilityHint: 'Touch a pink dream bubble and you fall UP: run along the ceiling, and Jump jumps down! A blue bubble puts you the right way up again.', star: true,
    levels: [
      { id: 'w16-l1', name: 'Upside Down', blurb: 'Fall up!', node: [75, 300] },
      { id: 'w16-l2', name: 'Pillow Fort', blurb: 'Over the wall', node: [195, 185] },
      { id: 'w16-l3', name: 'Sweet Dreams', blurb: 'Holes and thorns', node: [315, 300] },
      { id: 'w16-l4', name: 'Topsy-Turvy', blurb: 'Up the pillow tower', node: [435, 185] },
      { id: 'w16-l5', name: 'Night Light', blurb: 'Dreams in the dark', node: [555, 300] },
      { id: 'w16-sky', name: 'Pillow Flight', blurb: 'Fly!', node: [675, 185], sky: true },
      { id: 'w16-l6', name: 'Lullaby Run', blurb: 'Run to the music', node: [795, 300], beat: true },
      { id: 'w16-boss', name: 'Dozy the Dream Sheep', blurb: 'Win a friendship star', node: [915, 175], boss: true },
    ],
  },
  {
    n: 17, name: 'Toybox Tower', theme: 'toybox', ability: 'Wind-up toys and jack-in-the-boxes', abilityHint: 'Hop on a wind-up car and it drives off with you. Stand on a jack-in-the-box: when it wobbles it is about to pop you up high! Coloured toy blocks tumble soon after you step on them.', star: true,
    levels: [
      { id: 'w17-l1', name: 'Wind-Up Cars', blurb: 'Beep beep!', node: [75, 300] },
      { id: 'w17-l2', name: 'Jack in the Box', blurb: 'Pop goes the jack', node: [195, 185] },
      { id: 'w17-l3', name: 'Block Party', blurb: 'Tumbling blocks', node: [315, 300] },
      { id: 'w17-l4', name: 'Clockwork Climb', blurb: 'Up the toy shelves', node: [435, 185] },
      { id: 'w17-l5', name: 'Bedtime', blurb: 'Lights out', node: [555, 300] },
      { id: 'w17-sky', name: 'Paper Plane', blurb: 'Fly!', node: [675, 185], sky: true },
      { id: 'w17-l6', name: 'Music Box', blurb: 'Run to the music', node: [795, 300], beat: true },
      { id: 'w17-boss', name: 'Teddy Tumble', blurb: 'Win a friendship star', node: [915, 175], boss: true },
    ],
  },
  {
    n: 18, name: 'Starlight Garden', theme: 'starlight', ability: 'Low gravity and hop stars', abilityHint: 'Gravity is light here: you jump higher and float down slowly. Touch a golden star in the air for a fresh jump, and hop from star to star!', star: true,
    levels: [
      { id: 'w18-l1', name: 'Moon Jumps', blurb: 'Floaty and far', node: [75, 300] },
      { id: 'w18-l2', name: 'Star Hopping', blurb: 'Star to star', node: [195, 185] },
      { id: 'w18-l3', name: 'Comet Trail', blurb: 'Islands in the sky', node: [315, 300] },
      { id: 'w18-l4', name: 'Moonflower Spires', blurb: 'Up the tall spires', node: [435, 185] },
      { id: 'w18-l5', name: 'Twilight Bloom', blurb: 'Glowing in the dark', node: [555, 300] },
      { id: 'w18-sky', name: 'Shooting Stars', blurb: 'Fly!', node: [675, 185], sky: true },
      { id: 'w18-l6', name: 'Star Song', blurb: 'Run to the music', node: [795, 300], beat: true },
      { id: 'w18-boss', name: 'Nebula the Star Whale', blurb: 'Win a friendship star', node: [915, 175], boss: true },
    ],
  },
  {
    n: 19, name: 'Storm’s Eye', theme: 'storm', ability: 'Everything mixed, and lightning', abilityHint: 'Every move you have learned comes back here. Little thunderclouds flicker before they zap: wait for the bolt, then dash under!', star: true,
    levels: [
      { id: 'w19-l1', name: 'Thunder Road', blurb: 'Wait, then dash', node: [75, 300] },
      { id: 'w19-l2', name: 'Whirlwind', blurb: 'Wind and gusts', node: [195, 185] },
      { id: 'w19-l3', name: 'Mixed-Up Sky', blurb: 'A bit of everything', node: [315, 300] },
      { id: 'w19-l4', name: 'Gale Tower', blurb: 'Flips, mirrors and toys', node: [435, 185] },
      { id: 'w19-l5', name: 'Blackout', blurb: 'Lightning in the dark', node: [555, 300] },
      { id: 'w19-sky', name: 'Lightning Flight', blurb: 'Fly!', node: [675, 185], sky: true },
      { id: 'w19-l6', name: 'Thunder Drums', blurb: 'Run to the music', node: [795, 300], beat: true },
      { id: 'w19-boss', name: 'Thundertot', blurb: 'Win the last friendship star', node: [915, 175], boss: true },
    ],
  },
  {
    n: 20, name: 'Heart of the Sky', theme: 'heart', ability: 'The whole herd runs with you', abilityHint: 'Breeze, Snowdrop, Coral, Cogsworth and Stella run along behind you! One last run through everything you have learned. Some Rainbow Gates ask for the missing number: 7 × ? = 56.', finale: true,
    levels: [
      { id: 'w20-l1', name: 'Rainbow Homecoming', blurb: 'Rails and updrafts', node: [75, 300] },
      { id: 'w20-l2', name: 'The Herd Runs', blurb: 'Wind and clouds', node: [195, 185] },
      { id: 'w20-l3', name: 'Moonbeam Path', blurb: 'Ghosts and mirrors', node: [315, 300] },
      { id: 'w20-l4', name: 'Friendship Bridge', blurb: 'Toys and stars', node: [435, 185] },
      { id: 'w20-l5', name: 'Heart of the Sky', blurb: 'The last climb', node: [555, 300] },
      { id: 'w20-sky', name: 'Rainbow Flight', blurb: 'Fly!', node: [675, 185], sky: true },
      { id: 'w20-l6', name: 'Celebration Song', blurb: 'Run to the music', node: [795, 300], beat: true },
      { id: 'w20-boss', name: 'Gloom', blurb: 'Make a friend', node: [915, 175], boss: true },
    ],
  },
];
export const CHAIN = WORLDS.flatMap(w => w.levels);
export const ALL_LEVELS = [PRACTICE, ...CHAIN];

export const progress = load('progress', {});
export const levelInfo = (id) => ALL_LEVELS.find(l => l.id === id);
export const worldOf = (id) => WORLDS.find(w => w.levels.some(l => l.id === id) || w.practice?.id === id) || WORLDS[0];
export const nextLevel = (id) => { const i = CHAIN.findIndex(l => l.id === id); return i >= 0 ? CHAIN[i + 1] || null : CHAIN[0]; };

export function unlocked(id, settings) {
  if (id === PRACTICE.id || settings.unlockAll) return true;
  const i = CHAIN.findIndex(l => l.id === id);
  const l = CHAIN[i];
  return i <= 0 || !!progress[id]?.done || !!progress[CHAIN[i - 1].id]?.done || !!(l.was && progress[l.was]?.done);
}
export const worldUnlocked = (w, settings) => unlocked(w.levels[0].id, settings);
// Rainbow pieces: one for every boss cheered up
export const rainbowPieces = () => WORLDS.filter(w => w.levels.some(l => l.boss && progress[l.id]?.done)).length;

// Keep the best of each: gems, every apple ever found, the moon shard.
export function recordRun(id, run) {
  const p = progress[id] ||= { done: false, bestGems: 0, apples: [false, false, false], moon: false };
  p.done = p.done || run.done;
  p.bestGems = Math.max(p.bestGems, run.gems);
  run.apples.forEach((a, i) => { if (a) p.apples[i] = true; });
  p.moon = p.moon || run.moon;
  save('progress', progress);
  return p;
}
