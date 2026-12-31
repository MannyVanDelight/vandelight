// The story, told in short picture cards: the intro (first time you play, and
// from the Story button on the title screen) and a card after each boss.
// The rainbow over the castle lights up one piece for every boss cheered up.

const BANDS = [['#ff5c8a', '#ffb35c'], ['#ffe066', '#7fe08a'], ['#6fc8ff', '#4f8bff'], ['#b98cff', '#ff9fd6']];

// A rainbow (pieces lit = `lit`, cracked = broken) over the Rainbow Castle
function art({ lit = 4, broken = false, storm = false, unicorn = false, night = false, empty = false }) {
  let bands = '';
  BANDS.forEach(([a, b], i) => {
    const r = 150 - i * 22, on = i < lit;
    const cut = broken && !on ? ' stroke-dasharray="40 26"' : '';
    bands += `<path d="M${200 - r} 190a${r} ${r} 0 0 1 ${2 * r} 0" fill="none" stroke="${on ? a : '#ddd6ea'}" stroke-width="20"${cut}/>`;
    if (on) bands += `<path d="M${200 - r} 190a${r} ${r} 0 0 1 ${2 * r} 0" fill="none" stroke="${b}" stroke-width="8" opacity=".6"/>`;
  });
  const castle = `<g fill="#f4ecff" stroke="#7a4fb3" stroke-width="3">
    <rect x="150" y="120" width="100" height="70"/><rect x="138" y="96" width="26" height="94"/><rect x="236" y="96" width="26" height="94"/><rect x="186" y="84" width="28" height="56"/>
    <path d="M138 96l13-22 13 22zM236 96l13-22 13 22zM186 84l14-26 14 26z" fill="#ff9fd6"/><path d="M188 190v-26a12 12 0 0 1 24 0v26z" fill="#b98cff"/></g>`;
  const cloud = storm ? `<g fill="#7d74a3"><ellipse cx="90" cy="60" rx="60" ry="26"/><ellipse cx="130" cy="44" rx="40" ry="26"/><ellipse cx="60" cy="48" rx="30" ry="20"/>
    <path d="M110 80l-14 24h12l-10 22 26-32h-13l10-14z" fill="#ffe066"/></g>` : '';
  // night: a dark sky with a pale, fading moon; empty: the castle door stands open
  const sky = night ? `<rect width="400" height="200" fill="#1d1538" opacity=".82"/><g fill="#fff"><circle cx="40" cy="30" r="1.5"/><circle cx="330" cy="24" r="1.5"/><circle cx="260" cy="50" r="1"/><circle cx="90" cy="80" r="1"/></g>
    <circle cx="340" cy="56" r="26" fill="#e8e6f5" opacity=".45"/><circle cx="352" cy="50" r="24" fill="#1d1538" opacity=".7"/>` : '';
  const door = empty ? `<path d="M188 190v-26a12 12 0 0 1 24 0v26z" fill="#2a2148"/>` : '';
  const uni = unicorn ? `<image href="icons/icon-192.png" x="290" y="110" width="80" height="80" clip-path="inset(0 round 18px)"/>` : '';
  return `<svg viewBox="0 0 400 200" class="art"><ellipse cx="200" cy="196" rx="190" ry="16" fill="#9fd889"/>${bands}${castle}${door}${cloud}${sky}${uni}</svg>`;
}

export const INTRO = [
  { title: 'The Rainbow Castle', text: 'High above the clouds stands the Rainbow Castle. Its rainbow keeps every land bright and happy.', art: { lit: 4 } },
  { title: 'The Grumble Storm', text: 'One night a big Grumble Storm crashed into the rainbow and broke it into four pieces. They fell far, far away.', art: { lit: 0, broken: true, storm: true } },
  { title: 'Everyone got grumpy', text: 'Without the rainbow, the bees got grumpy. The clouds got grumpy. Even the rocks got grumpy!', art: { lit: 0, broken: true } },
  { title: 'Sparklemane’s wings', text: 'But that morning, Sparklemane woke up with brand-new wings. “I will find every piece and bring the rainbow home!”', art: { lit: 0, broken: true, unicorn: true } },
];

export const BOSS_STORY = {
  'w1-boss': [
    { title: 'King Grumblecloud smiles!', text: '“Thank you! The storm made me so grumpy. I kept this safe for you.” You found the first rainbow piece: red and orange!', art: { lit: 1, broken: true } },
    { title: 'Your wings grew!', text: 'The next piece fell deep into the Glimmer Caves. Down there, Sparklemane can flap twice in the air.', art: { lit: 1, broken: true, unicorn: true } },
  ],
  'w2-boss': [
    { title: 'Rumblestone giggles!', text: '“The storm shook my cave all night. I found this shining in the dark.” The second rainbow piece: yellow and green!', art: { lit: 2, broken: true } },
    { title: 'Your wings grew again!', text: 'The Rainbow Castle is starting to glow. The third piece fell on the sweet Candy Cliffs. Now Sparklemane can glide: hold Jump while falling.', art: { lit: 2, broken: true, unicorn: true } },
  ],
  'w3-boss': [
    { title: 'Big Bonbon giggles!', text: '“All that bouncing made me dizzy, but I feel sweet again! This fell into my wrapper.” The third rainbow piece: blue!', art: { lit: 3, broken: true } },
    { title: 'Into the Whispering Woods', text: 'The last piece fell into the Whispering Woods, where the trees grow tall and the paths are dark. A little star-owl called Pip will light the way.', art: { lit: 3, broken: true, storm: true } },
    { title: 'Wall-kick!', text: 'Sparklemane can now kick off walls: jump at a wall and press Jump again to bounce off it and climb higher.', art: { lit: 3, broken: true, unicorn: true } },
  ],
  'w20-boss': [
    { title: 'Gloom smiles', text: 'Gloom gives a tiny, wobbly smile. “You came all this way… to play with me?” Sparklemane nods. The whole herd crowds round, and for the very first time, Gloom laughs.', art: { lit: 4, unicorn: true } },
    { title: 'A new friend', text: 'Gloom is not a shadow any more. They glow a soft, happy lilac, like the sky just after sunset. “I am sorry about the storm. I was so lonely.” “Then come home with us,” says Sparklemane. “You are part of the herd now.”', art: { lit: 4, unicorn: true } },
    { title: 'The big celebration', text: 'Back at the castle the rainbow shines, the Moon glows, and every friend from every world comes to the party: King Grumblecloud, Rumblestone, Old Croaker, Nebula, Thundertot and all the rest. Gloom and Sparklemane dance until the stars come out.', art: { lit: 4, night: true } },
    { title: 'The End', text: 'Sparkle Run. Starring Sparklemane, Breeze, Snowdrop, Coral, Cogsworth, Stella and Gloom. Thank you for playing, and for being such a good friend! Every level stays open, so come back any time to find every gem, apple and moon shard.', art: { lit: 4 } },
  ],
  'w19-boss': [
    { title: 'Thundertot giggles', text: '“Boom! Hee hee, sorry. I am the storm’s littlest cloud. I only rumble because Gloom is so sad, and I do not know how to help.” The last friendship star pops out of his fluffy tummy.', art: { lit: 4, night: true, unicorn: true } },
    { title: 'Four friendship stars', text: 'The four stars spin together into a bright bridge of light. It leads up, past the eye of the storm, to the very Heart of the Sky. Gloom is waiting there, all alone. Time to go and make a friend.', art: { lit: 4, night: true, storm: true } },
  ],
  'w18-boss': [
    { title: 'Nebula sings', text: 'The star whale gives a long, happy song that echoes across the sky. “You came all this way just to play with me?” A third friendship star twinkles out of its spout.', art: { lit: 4, night: true, unicorn: true } },
    { title: 'Three friendship stars', text: '“Gloom lives in the eye of the old storm,” Nebula whispers. “It is dark and windy there. But I think Gloom is waiting for somebody to come.” One more star to find, in Storm’s Eye…', art: { lit: 4, night: true, storm: true } },
  ],
  'w17-boss': [
    { title: 'Teddy Tumble giggles', text: '“Wheee! Nobody has wound me up in years!” Teddy Tumble does a happy little spin, and out of his tummy pocket comes a second friendship star.', art: { lit: 4, unicorn: true } },
    { title: 'Two friendship stars', text: '“Gloom used to watch us play from the window,” says Teddy. “But they were too shy to come in.” Beyond the tower, the sky sparkles: the Starlight Garden, where everything floats…', art: { lit: 4 } },
  ],
  'w16-boss': [
    { title: 'Dozy wakes up smiling', text: '“Baa-ah! I was having such a lonely dream. Nobody ever visits the Dreamy Clouds.” Dozy gives Sparklemane a warm, glowing friendship star.', art: { lit: 4, unicorn: true } },
    { title: 'Four friendship stars', text: 'Gloom’s home is hidden beyond the clouds. Four friendship stars will light the way. The next one waits in the Toybox Tower, where the toys come alive…', art: { lit: 4 } },
  ],
  'w15-boss': [
    { title: 'Glimmerfin smiles', text: '“A unicorn! I have not had a visitor since the Moon went dark.” With a flick of its tail, Glimmerfin splashes the last moonbeam up into the sky.', art: { lit: 4, night: true, unicorn: true } },
    { title: 'The Moon shines again', text: 'All five moonbeams fly home and the Moon lights up, round and bright. It looks down kindly and says: “Thank you, Sparklemane. Now I can tell you the truth.”', art: { lit: 4, night: true } },
    { title: 'Who sent the storm?', text: '“It was Gloom, a little shadow far beyond the clouds. Nobody ever played with Gloom. So Gloom made a storm, so that everybody would feel as lonely as they did.”', art: { lit: 4, night: true, storm: true } },
    { title: 'A new journey', text: 'Sparklemane thinks for a long time. “Then I will not fight Gloom,” she says. “I will go and be their friend.” The road to Gloom’s Realm begins in the Dreamy Clouds…', art: { lit: 4, unicorn: true } },
  ],
  'w14-boss': [
    { title: 'Grandpa Snooze wakes up', text: '“Oh my, I must have dozed off for a hundred years! Without the Moon, everyone here just kept sleeping.” He tips his nightcap, and out falls a moonbeam.', art: { lit: 4, night: true, unicorn: true } },
    { title: 'Four moonbeams of five', text: 'The friendly ghosts wave goodbye. The last moonbeam is waiting at the Silver Lake, where the water shows a whole other world…', art: { lit: 4, night: true } },
  ],
  'w13-boss': [
    { title: 'Puffy lands with a bump', text: '“Achoo! Sorry, I sneeze sparks when I am grumpy. It is so dark without the Moon.” Puffy breathes a warm little flame, and in it glows a moonbeam.', art: { lit: 4, night: true, unicorn: true } },
    { title: 'Three moonbeams of five', text: 'The Moon is half bright now. Up on the hill an old manor sits in the dark, and somebody in there is giggling…', art: { lit: 4, night: true } },
  ],
  'w12-boss': [
    { title: 'Whirly Dune settles down', text: '“Whoosh… sorry! I was spinning around looking for the Moon, and I made a sandstorm.” When the sand settles, a silver moonbeam is lying on the dune.', art: { lit: 4, night: true, unicorn: true } },
    { title: 'Two moonbeams of five', text: 'The Moon glows a tiny bit brighter. Far away, steam is rising from the Ember Hills…', art: { lit: 4, night: true } },
  ],
  'w11-boss': [
    { title: 'Old Croaker smiles', text: '“Ribbit! Sorry. The marsh got so dark that I got grumpy.” Under his lily crown a silver light is glowing: the first moonbeam!', art: { lit: 4, night: true, unicorn: true } },
    { title: 'One moonbeam of five', text: 'Stella says the Moon needs five moonbeams to shine again. The fireflies point the way to the next one: across the Starsand Desert…', art: { lit: 4, night: true } },
  ],
  'w10-boss': [
    { title: 'Duskwing flutters down', text: '“Oh! I only wanted to be close to the Moon. Its light was going out, and I was so scared of the dark.” Duskwing opens the dome, and Stella steps out.', art: { lit: 4, empty: true, night: true, unicorn: true } },
    { title: 'Stella shows the Moon', text: 'Through the big telescope the Moon is pale and cracked. “Its light broke into pieces,” says Stella. “The moon shards! Every one you found is a piece of the Moon.”', art: { lit: 4, empty: true, night: true } },
    { title: 'Five friends found!', text: 'Breeze, Snowdrop, Coral, Cogsworth and Stella are safe. Now: gather the moonlight and relight the Moon. Next: Firefly Marsh…', art: { lit: 4, empty: true, night: true, unicorn: true } },
  ],
  'w9-boss': [
    { title: 'Sprocket winds down', text: '“Click… whirr… Thank you! My key was wound far too tight. I could not stop rushing about.” Sprocket opens a little brass cage.', art: { lit: 4, empty: true, night: true } },
    { title: 'Cogsworth is free!', text: 'Out trots Cogsworth, a golden unicorn with a copper mane. “I fixed the big telescope at the Observatory before they caught me. Stella is up there. She knows what is wrong with the Moon.”', art: { lit: 4, empty: true, night: true, unicorn: true } },
    { title: 'Next: Moonrise Observatory', text: 'Four friends found. Cogsworth waits at the castle with the others. High on the last hill, a silver dome points at the pale Moon…', art: { lit: 4, empty: true, night: true } },
  ],
  'w8-boss': [
    { title: 'Captain Pinch lets go', text: '“Snip! Sorry! I only pinch when I’m scared. Nobody ever visits my lagoon.” Captain Pinch snips open a cage of shells.', art: { lit: 4, empty: true, night: true } },
    { title: 'Coral is free!', text: 'Out splashes Coral, a pink unicorn with a sea-green mane. “The last of the herd were taken up into the hills, where the clockwork gardens tick.”', art: { lit: 4, empty: true, night: true, unicorn: true } },
    { title: 'Next: Tinker Gardens', text: 'Three friends found. Coral waits at the castle with Breeze and Snowdrop. Up ahead, gears turn among the flowers…', art: { lit: 4, empty: true, night: true } },
  ],
  'w7-boss': [
    { title: 'Grumblefrost sneezes', text: '“Ah-CHOO! Oh, that’s better. My nose was so cold I couldn’t stop grumbling.” Grumblefrost hugs Sparklemane, and an ice cage melts away.', art: { lit: 4, empty: true, night: true } },
    { title: 'Snowdrop is free!', text: 'Out skips Snowdrop, a snow-white unicorn with a frosty blue mane. “Thank you! The others were taken on, down the mountain, toward the sea.”', art: { lit: 4, empty: true, night: true, unicorn: true } },
    { title: 'Next: Bubble Lagoon', text: 'Two friends found. Snowdrop will wait at the castle with Breeze. Far below, a blue lagoon sparkles with bubbles…', art: { lit: 4, empty: true, night: true } },
  ],
  'w6-boss': [
    { title: 'Sir Huffalot laughs', text: '“Whoosh! I huffed and puffed because I was so lonely up here.” He blows a soft breeze, and a cloud cage opens.', art: { lit: 4, empty: true, night: true } },
    { title: 'Breeze is free!', text: 'Out trots Breeze, a sky-blue unicorn with a cloud-white mane. “The herd was carried off across the sky. I heard them heading for the cold mountains.”', art: { lit: 4, empty: true, night: true, unicorn: true } },
    { title: 'Next: Frosty Peaks', text: 'One friend found. Breeze will wait at the castle. Up ahead the mountains glitter with ice…', art: { lit: 4, empty: true, night: true } },
  ],
  'w5-boss': [
    { title: 'The Grumble Storm smiles', text: 'It rains one last soft little rain and turns into a fluffy white cloud. “I’m sorry. I was just so grumpy.” The rainbow over the castle is whole again!', art: { lit: 4 } },
    { title: 'But where is everyone?', text: 'Sparklemane runs inside to tell the herd. The halls are quiet. The castle is empty. Her whole unicorn family is gone!', art: { lit: 4, empty: true } },
    { title: 'The Moon is fading', text: 'Up in the sky the Moon grows pale, and night falls over every land. Pip whispers: “The moon shards! The Moon needs them back.” The adventure goes on…', art: { lit: 4, empty: true, night: true, unicorn: true } },
  ],
  'w4-boss': [
    { title: 'Old Grumblebark yawns and smiles', text: '“Hoo! I have not slept so well in a hundred years. This was tangled in my branches.” The last rainbow piece: purple!', art: { lit: 4, broken: true } },
    { title: 'All four pieces!', text: 'Pip hoots with joy. Up ahead, the Rainbow Castle shines through the trees. But the Grumble Storm is still sitting right on top of it.', art: { lit: 4, broken: true, storm: true } },
    { title: 'The horn shines', text: 'With all four pieces, Sparklemane’s horn starts to glow and lights up dark places. Now: up to the castle!', art: { lit: 4, unicorn: true } },
  ],
};

export function initStory(h) {
  const box = document.getElementById('story');
  const body = box.querySelector('.page'), next = box.querySelector('.next'), skip = box.querySelector('.skip');
  let pages = [], i = 0, done = null;
  const draw = () => {
    const p = pages[i];
    body.innerHTML = `${art(p.art || {})}<h2>${p.title}</h2><p>${p.text}</p>`;
    next.textContent = i < pages.length - 1 ? 'Next ▶' : 'Let’s go!';
    skip.hidden = i >= pages.length - 1;
  };
  const close = () => { box.hidden = true; const d = done; done = null; d?.(); };
  next.onclick = () => { h.click(); if (++i >= pages.length) close(); else draw(); };
  skip.onclick = () => { h.click(); close(); };
  return {
    show(list, then) { pages = list; i = 0; done = then; draw(); box.hidden = false; },
  };
}
