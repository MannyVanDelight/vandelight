// Sparkle Run: boot + game loop.
// Physics runs at a fixed 60 Hz; rendering interpolates between steps.

import * as THREE from '../lib/three.module.min.js';
import { toggles } from './tuning.js';
import { Player } from './player.js';
import { Unicorn, RAINBOW } from './unicorn.js';
import { FollowCam } from './camera.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';
import { Particles } from './particles.js';
import { loadLevel, buildLevel, buildBackdrop, themeOf } from './world/levelLoader.js';
import { buildEntities, stepEntities, animateEntities } from './world/entities.js';
import { DynamicTiles } from './world/tiles.js';
import { buildEnemies, stepEnemies, animateEnemies } from './world/enemies.js';
import { buildCollectibles } from './world/collectibles.js';
import { railData, buildRails, buildCart } from './world/rails.js';
import { buildMovers } from './world/movers.js';
import { buildBoss, HITS, BOSS_TIPS } from './world/boss.js';
import { recordRun, worldOf } from './levels.js';
import { initLevelSelect } from './ui/levelSelect.js';
import { initStory, INTRO, BOSS_STORY } from './ui/story.js';
import { MathEngine, ALL_TABLES } from './math/mathEngine.js';
import { RainbowGate } from './math/rainbowGate.js';
import { watchOrientation, tryLockLandscape } from './ui/rotateOverlay.js';
import { initDebugPanel } from './ui/debugPanel.js';
import { initMenus } from './ui/menus.js';
import { initParentScreen } from './ui/parentScreen.js';
import { load, save } from './save.js';

const STEP = 1 / 60;
const FOV = 30;

async function boot() {
  // ---- Renderer & light ----
  const canvas = document.getElementById('game');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#a9dcff');
  const hemi = new THREE.HemisphereLight('#fff6fb', '#9fc77f', 0.85);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff1dc', 1.5);
  sun.position.set(-8, 14, 12);
  scene.add(sun);
  const fill = new THREE.DirectionalLight('#fff4fa', 1.1);   // soft front light so the unicorn reads bright
  fill.position.set(2, 4, 20);
  scene.add(fill);
  const rim = new THREE.DirectionalLight('#c9b8ff', 1.1);   // cool back light outlines shapes
  rim.position.set(6, 6, -10);
  scene.add(rim);
  // Dark caves: a warm glow around Sparklemane, and a few lights that hop to the nearest glowing mushrooms
  const lantern = new THREE.PointLight('#fff0c8', 0, 11, 1.2);
  scene.add(lantern);
  const hornPos = new THREE.Vector3();
  const hornLight = new THREE.PointLight('#fff4c0', 0, 9, 1.3);   // horn shine (World 5 on)
  scene.add(hornLight);
  // Pip the star-owl (World 4 on): flies along with Sparklemane and carries the light
  const pip = new THREE.Group();
  {
    const feather = new THREE.MeshStandardMaterial({ color: '#b9a2ff', roughness: 0.7, emissive: '#5a3fb0', emissiveIntensity: 0.25 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10), feather); body.scale.set(1, 1.1, 0.9); pip.add(body);
    for (const sd of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff7c0' })); eye.position.set(sd * 0.12, 0.08, 0.26); pip.add(eye);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: '#2b1d3a' })); pupil.position.set(sd * 0.12, 0.08, 0.35); pip.add(pupil);
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 5), feather); tuft.position.set(sd * 0.18, 0.36, 0); tuft.rotation.z = -sd * 0.4; pip.add(tuft);
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), feather); wing.scale.set(0.5, 1, 0.8); wing.position.set(sd * 0.32, -0.02, 0); wing.name = 'wing'; pip.add(wing);
    }
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 5), new THREE.MeshBasicMaterial({ color: '#ffb35c' })); beak.rotation.x = Math.PI / 2 + 0.6; beak.position.set(0, -0.02, 0.32); pip.add(beak);
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), new THREE.MeshBasicMaterial({ color: '#ffe066' })); star.position.set(0, 0.5, 0); star.name = 'star'; pip.add(star);
    pip.visible = false; scene.add(pip);
  }
  const shroomLights = Array.from({ length: 5 }, () => { const l = new THREE.PointLight('#7fe8ff', 0, 8, 1.3); scene.add(l); return l; });
  const cart = buildCart();
  cart.visible = false;
  scene.add(cart);

  // ---- Level: everything a level builds lives under levelRoot, so it can be thrown away ----
  let levelId = null, level, world, levelRoot = null, backdrop, entities = [], spawn, gates = [], tiles, enemies, items, moving, boss = null;
  const disposeTree = (root) => root.traverse((o) => {
    o.geometry?.dispose();
    for (const m of [].concat(o.material || [])) { for (const v of Object.values(m)) if (v && v.isTexture) v.dispose(); m.dispose(); }
  });
  async function enterLevel(id) {
    const data = await loadLevel(id);
    if (levelRoot) { scene.remove(levelRoot); disposeTree(levelRoot); }
    levelRoot = new THREE.Group();
    scene.add(levelRoot);
    level = data; levelId = id;
    let group;
    ({ world, group } = buildLevel(level));
    levelRoot.add(group);
    backdrop = buildBackdrop({ add: (o) => levelRoot.add(o), userData: scene.userData, set fog(f) { scene.fog = f; } }, level);
    ({ list: entities, spawn } = buildEntities(level, null, levelRoot));
    gates = level.entities.filter(e => e.type === 'rainbowGate').map(e => new RainbowGate(e, levelRoot));
    for (const g of gates) g.finale = (level.world || 0) === 20;   // finale gates also ask for the missing number: 7 × ? = 56
    tiles = new DynamicTiles(world, levelRoot, level.theme);
    enemies = buildEnemies(level, world, levelRoot);
    items = buildCollectibles(level, levelRoot);
    cam.w = level.size[0]; cam.h = level.size[1];
    const rails = railData(level);
    buildRails(rails, world, levelRoot);
    player = new Player(world, spawn, emit);
    player.rails = rails;
    moving = buildMovers(level, world, levelRoot);
    boss = buildBoss(level, world, levelRoot);
    cam.setView(level.flight || boss ? 15 : 11.5);
    player.movers = moving.movers;
    document.body.classList.toggle('rhythm', !!level.rhythm || !!level.flight);   // (hides the ◀ ▶ pad)
    // Wings grow with each world: one flap per jump in World 1, two from World 2 on,
    // and from World 3 on, holding Jump while falling glides
    player.maxFlaps = level.id === 'sandbox' ? 2 : Math.min(2, Math.max(1, level.world || 1));
    player.canGlide = (level.world || 1) >= 3;
    player.canWallKick = (level.world || 1) >= 4;
    player.canStomp = (level.world || 1) >= 7 || level.id === 'sandbox';
    document.body.classList.toggle('canstomp', player.canStomp && !level.flight);
    player.flying = !!level.flight;
    player.lowGrav = level.lowGravity ? 0.55 : 1;
    herdOn((level.world || 0) === 20 && !level.flight);   // (the herd runs with you in Heart of the Sky)
    player.reset(spawn.x, spawn.y);
    // Light and abilities follow the world
    const L = themeOf(level).light, dark = !!level.dark;
    hemi.intensity = dark ? 0.07 : L.hemi; sun.intensity = dark ? 0 : L.sun; fill.intensity = dark ? 0.14 : L.fill; rim.intensity = dark ? 0.35 : L.rim;
    hemi.groundColor.set(L.ground); scene.background.set(dark ? '#05030c' : L.bg);
    lantern.intensity = dark ? 4 : level.theme === 'cave' ? 1.2 : level.theme === 'woods' ? 1.0 : level.theme === 'castle' ? 0.8 : 0;
    pip.visible = (level.world || 1) >= 4 && !boss; pip.userData.on = false;
    const shine = (level.world || 1) >= 5;
    hornLight.intensity = shine ? (dark ? 3.2 : 0.6) : 0;
    if (unicorn.hornGlow) unicorn.hornGlow.material.opacity = shine ? 0.35 : 0;
    shroomLights.forEach(l => (l.intensity = 0));
    window.sparkle = { player, toggles, cam, engine, gates, items, enemies, tiles, world, moving, boss };
  }

  // ---- Settings & progress ----
  const settings = load('settings', { muted: false, tables: [...ALL_TABLES], unlockAll: false, v: 3 });
  if ((settings.v || 0) < 3) { settings.tables = [...ALL_TABLES]; settings.v = 3; save('settings', settings); }   // new default: all tables
  const engine = new MathEngine();
  const sfx = new Sfx();
  const input = new Input(document.body);
  const applySettings = () => {
    sfx.setMuted(settings.muted);
    engine.setTables(settings.tables);
  };
  const saveSettings = () => { save('settings', settings); applySettings(); };
  applySettings();
  let mode = 'adventure';
  let gems = 0;
  const gemsEl = document.getElementById('gems');
  const factsEl = document.getElementById('facts-today');
  const badge = document.getElementById('mathbadge');
  const addGems = (n) => { gems += n; gemsEl.textContent = gems; };
  const appleEls = [...document.querySelectorAll('#applepill .apl')];
  const moonEl = document.querySelector('#applepill .mn');
  const showFinds = () => {
    appleEls.forEach((el, i) => el.classList.toggle('on', !!items?.apples.find(a => a.i === i)?.got));
    moonEl.hidden = !items?.moon; moonEl.classList.toggle('on', !!items?.moon?.got);
    document.getElementById('applepill').hidden = !items?.apples.length;
  };
  // Boss: a heart fills for every hop
  const bossEl = document.getElementById('bosspill');
  const showBoss = () => {
    bossEl.hidden = !boss;
    if (!boss) return;
    bossEl.innerHTML = `${boss.name} ` + Array.from({ length: HITS }, (_, i) => `<i class="bh${i < boss.hits ? ' on' : ''}"></i>`).join('');
  };
  let gemCombo = 0, gemComboT = 0;

  // ---- Actors ----
  const sparks = new Particles(scene, { max: 360, kind: 'star' });
  const dust = new Particles(scene, { max: 160, kind: 'puff' });
  const unicorn = new Unicorn();
  scene.add(unicorn.root);
  unicorn.tryLoadGLB();

  // Heart of the Sky (World 20): the whole herd runs along behind Sparklemane.
  // Each friend replays where Sparklemane was a moment ago, a little further back.
  const HERD = [
    { name: 'Breeze', coat: '#bfe4ff', mane: ['#ffffff', '#e8f4ff'] },
    { name: 'Snowdrop', coat: '#ffffff', mane: ['#9fd8ff', '#c8ecff'] },
    { name: 'Coral', coat: '#ffc4dc', mane: ['#6fe0c0', '#a8f0dc'] },
    { name: 'Cogsworth', coat: '#ffd98a', mane: ['#d8844a', '#f0a060'] },
    { name: 'Stella', coat: '#d8c8ff', mane: ['#f4f0ff', '#fff27a'] },
  ];
  let herd = null, herdTrail = [];
  const herdOn = (on) => {
    if (on && !herd) {
      herd = HERD.map((h) => { const u = new Unicorn(null, h); u.root.scale.setScalar(0.85); scene.add(u.root); return u; });
    }
    if (herd) for (const u of herd) u.root.visible = on;
    herdTrail = [];
  };

  const shadowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(60,30,90,0.55)'); r.addColorStop(1, 'rgba(60,30,90,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);

  // Rescue cloud (Rainbow Gates mode: catches the unicorn over pits)
  const rescueCloud = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#efe6ff', emissiveIntensity: 0.4 }));
    const s = i === 2 ? 0.45 : 0.32;
    p.scale.set(s * 1.3, s, s); p.position.set((i - 2) * 0.32, Math.sin(i / 4 * Math.PI) * 0.12, 0);
    rescueCloud.add(p);
  }
  rescueCloud.visible = false;
  scene.add(rescueCloud);

  const hitbox = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 0.01)),
    new THREE.LineBasicMaterial({ color: '#ff2266' }));
  scene.add(hitbox);

  const cam = new FollowCam({ size: [200, 24] });
  let player;
  let debug;
  const now = () => performance.now();

  // ---- Events from the player, objects and gates ----
  const DUST = ['#ffffff', '#f4ebff'];
  const emit = (type, e = {}) => {
    switch (type) {
      case 'jump':
        sfx.play('jump'); unicorn.jumped();
        dust.burst(player.x, player.y + 0.1, 5, { speed: 2, angle: Math.PI / 2, spread: Math.PI, life: 0.35, size: 0.35, colors: DUST });
        if (e.how === 'coyote') debug.flash('coyote jump!');
        if (e.how === 'buffered') debug.flash('buffered jump!');
        break;
      case 'flap':
        sfx.play('flap');
        if (!player.flying) unicorn.jumped();
        dust.burst(player.x - player.facing * 0.2, player.y + 0.6, player.flying ? 4 : 9, { speed: 2.5, angle: -Math.PI / 2, spread: Math.PI * 0.9, life: 0.5, size: 0.45, g: -0.5, colors: ['#ffffff', '#ffe3f1', '#e8dcff'] });
        break;
      case 'wallkick':
        sfx.play('wallkick'); unicorn.jumped();
        dust.burst(player.x - player.facing * 0.45, player.y + 0.6, 7, { speed: 3, angle: player.facing > 0 ? 0 : Math.PI, spread: 1.4, life: 0.3, size: 0.35, colors: DUST });
        break;
      case 'land':
        if (e.speed > 2) {
          sfx.play('land', { speed: e.speed });
          unicorn.landed(e.speed); cam.landBob(e.speed);
          const n = Math.min(10, 2 + e.speed * 0.5);
          dust.burst(e.x - 0.3, e.y + 0.1, n / 2, { speed: 2.2, angle: Math.PI * 0.92, spread: 0.5, life: 0.4, size: 0.35, colors: DUST });
          dust.burst(e.x + 0.3, e.y + 0.1, n / 2, { speed: 2.2, angle: Math.PI * 0.08, spread: 0.5, life: 0.4, size: 0.35, colors: DUST });
        }
        break;
      case 'refill':
        if (e.source === 'water') { unicorn.refilled(); break; }   // quiet in water: every stroke would chime
        unicorn.refilled(); sfx.play('refill');
        sparks.burst(player.x, player.y + 1, 8, { speed: 2.5, life: 0.45, size: 0.4, colors: RAINBOW });
        break;
      case 'poof':
        sfx.play('poof');
        sparks.burst(e.x, e.y, 24, { speed: 5, life: 0.6, size: 0.6, drag: 4, colors: RAINBOW.concat(['#ffffff']) });
        break;
      case 'respawn':
        herdTrail = [];
        sfx.play('respawn'); musicSync();
        if (Math.abs(cam.x - player.x) > 18) cam.snap(player);
        sparks.burst(e.x, e.y, 16, { speed: 3.5, life: 0.5, size: 0.5, colors: RAINBOW.concat(['#ffffff']) });
        break;
      case 'boing':
        sfx.play('spring');
        sparks.burst(e.x, e.y + 0.6, 10, { speed: 3, life: 0.4, size: 0.4, colors: ['#ffffff', '#e0a6ff'] });
        break;
      case 'rescue':
        sfx.play('whee');
        dust.burst(e.x, e.y, 14, { speed: 2, life: 0.6, size: 0.6, colors: DUST });
        break;
      case 'rescued':
        dust.burst(e.x, e.y + 0.1, 12, { speed: 2.5, life: 0.5, size: 0.6, colors: DUST });
        break;
      case 'checkpoint':
        sfx.play('checkpoint');
        sparks.burst(e.x, e.y, 20, { speed: 4, angle: Math.PI / 2, spread: Math.PI, g: 4, life: 0.9, size: 0.5, colors: ['#ffe066', '#fff3a8', '#ffffff'] });
        break;
      case 'spring':
        sfx.play('spring');
        sparks.burst(e.x, e.y, 10, { speed: 3, angle: Math.PI / 2, spread: 2, life: 0.4, size: 0.4, colors: ['#ff6fa5', '#ffffff'] });
        break;
      case 'crystal':
        sparks.burst(e.x, e.y, 16, { speed: 4, life: 0.5, size: 0.5, colors: ['#7ff0ff', '#ffffff', '#b8f7ff'] });
        break;
      case 'crystalBack':
        sparks.burst(e.x, e.y, 8, { speed: 2, life: 0.4, size: 0.35, colors: ['#7ff0ff', '#ffffff'] });
        break;
      case 'gateRight':
        sfx.play('gateRight');
        sparks.burst(e.x, e.y, 30, { speed: 6, life: 0.8, size: 0.7, drag: 2.5, colors: RAINBOW.concat(['#ffffff']) });
        sparks.burst(e.gx, e.gy, 40, { speed: 7, life: 1.1, size: 0.7, g: 3, colors: RAINBOW.concat(['#ffffff']) });
        addGems(e.gems);
        factsEl.textContent = engine.data.practised.length;
        break;
      case 'zap':
        sfx.play('zap');
        sparks.burst(e.x, e.y + 0.2, 10, { speed: 4, life: 0.35, size: 0.35, colors: ['#fff4a0', '#ffffff', '#ffe04a'] });
        break;
      case 'hopStar':
        sfx.play('flap'); sfx.play('gem');
        sparks.burst(e.x, e.y, 16, { speed: 3.5, life: 0.6, size: 0.4, colors: ['#fff27a', '#ffffff', '#ffcc33'] });
        break;
      case 'jack':
        sfx.play('spring'); sfx.play('railOn');
        sparks.burst(e.x, e.y + 1, 18, { speed: 4, life: 0.6, size: 0.4, colors: ['#ff6a8a', '#ffe060', '#4ab0ff', '#ffffff'] });
        break;
      case 'windUp':
        sfx.play('click');
        break;
      case 'flip':
        sfx.play('flap'); sfx.play('railOn');
        sparks.burst(e.x, e.y, 20, { speed: 3.5, life: 0.7, size: 0.4, colors: e.up ? ['#ffb8f0', '#ffffff', '#ffe0fa'] : ['#b8d8ff', '#ffffff', '#e0f0ff'] });
        break;
      case 'mirror':
        sfx.play('click'); sfx.play('railOn');
        sparks.burst(e.x, e.y, 24, { speed: 4, life: 0.8, size: 0.45, colors: e.moon ? ['#b8d0ff', '#ffffff', '#8aa8ff'] : ['#ffd060', '#ffffff', '#fff4a0'] });
        cam.shake = Math.max(cam.shake || 0, 0.12);
        break;
      case 'fakeWall':
        sfx.play('gem', { quiet: true });
        sparks.burst(e.x, e.y, 10, { speed: 2, life: 0.6, size: 0.35, colors: ['#e8e0ff', '#ffffff'] });
        break;
      case 'geyser':
        sfx.play('spring');
        dust.burst?.(e.x, e.y, 8, { colors: ['#ffffff', '#f0f0f0'] });
        break;
      case 'lilySink':
        sfx.play('splash');
        break;
      case 'fireflies':
        sfx.play('gem', { quiet: true });
        break;
      case 'telescope':
        sfx.play('moon');
        sparks.burst(e.x, e.y, 20, { speed: 3, life: 0.9, size: 0.45, colors: ['#fff4a0', '#bfe0ff', '#ffffff'] });
        break;
      case 'starOn':
        sfx.play('gem', { quiet: true });
        break;
      case 'switch':
        sfx.play('click'); sfx.play('railOn');
        sparks.burst(e.x + 0.5, e.y + 0.4, 12, { speed: 3, life: 0.5, size: 0.4, colors: e.on ? ['#4a8aff', '#9fc8ff', '#ffffff'] : ['#ff4a6a', '#ff9fb0', '#ffffff'] });
        break;
      case 'splash':
        sfx.play('bounce');
        dust.burst(e.x, e.y, 16, { speed: 4 + Math.min(4, (e.speed || 0) * 0.3), angle: Math.PI / 2, spread: 1.6, life: 0.6, size: 0.45, g: 9, colors: ['#ffffff', '#9fe8ff', '#5fd0ff'] });
        break;
      case 'swim':
        sfx.play('pop');
        dust.burst(e.x, e.y - 0.4, 5, { speed: 1.5, angle: -Math.PI / 2, spread: 1.2, life: 0.8, size: 0.3, g: -3, colors: ['#ffffff', '#cff4ff'] });
        break;
      case 'bubbleCatch':
        sfx.play('whee');
        break;
      case 'bubblePop':
        if (!e.quiet) sfx.play('pop');
        sparks.burst(e.x, e.y, 12, { speed: 3, life: 0.5, size: 0.4, colors: ['#ffffff', '#cff4ff', '#9fe8ff'] });
        break;
      case 'stomp':
        sfx.play('land', { speed: 16 }); cam.shake = Math.max(cam.shake || 0, 0.2);
        dust.burst(e.x, e.y + 0.1, 14, { speed: 4, angle: Math.PI / 2, spread: 2.6, life: 0.5, size: 0.5, colors: ['#ffffff', '#cfeeff'] });
        break;
      case 'iceBreak':
        sfx.play('shatter'); cam.shake = Math.max(cam.shake || 0, 0.3);
        sparks.burst(e.x, e.y, 30, { speed: 6, life: 0.8, size: 0.6, g: 6, colors: ['#bfeaff', '#ffffff', '#7fd8ff'] });
        break;
      case 'gateWrong':
        sfx.play('pop');
        dust.burst(e.x, e.y, 12, { speed: 3, life: 0.4, size: 0.4, colors: ['#ffffff', '#e8dcff'] });
        break;
      case 'bounce':
        tiles.onBounce(e.tiles); sfx.play('bounce', { high: player.vy > 13 }); unicorn.jumped();
        sparks.burst(e.x, e.y, 12, { speed: 3.5, angle: Math.PI / 2, spread: 2.2, life: 0.45, size: 0.45, colors: ['#ff9fd0', '#ffffff', '#ffd1ea'] });
        break;
      case 'crumble':
        if (tiles.onCrumble(e.tiles)) sfx.play('crumble');
        break;
      case 'crumbled':
        dust.burst(e.x, e.y, 6, { speed: 1.5, life: 0.5, size: 0.5, g: 2, colors: ['#d7cfe8', '#ffffff'] });
        break;
      case 'crumbleBack':
        dust.burst(e.x, e.y, 4, { speed: 1, life: 0.4, size: 0.4, colors: ['#ffffff'] });
        break;
      case 'breakCrystal': {
        const bits = tiles.onBreak(e.tiles);
        if (bits.length) {
          sfx.play('shatter'); cam.shake = Math.max(cam.shake || 0, 0.25);
          for (const [x, y] of bits) sparks.burst(x, y, 6, { speed: 5, life: 0.6, size: 0.5, g: 6, colors: ['#9ff0ff', '#ffffff', '#c8f6ff', '#7f9cff'] });
        }
        break;
      }
      case 'enemyHappy':
        sfx.play('stomp'); addGems(1);
        sparks.burst(e.x, e.y, 18, { speed: 4, life: 0.6, size: 0.5, colors: ['#ffe066', '#ff9fd0', '#ffffff'] });
        break;
      case 'icicleShake':
        sfx.play('crumble');
        break;
      case 'icicleShatter':
        sfx.play('shatter');
        sparks.burst(e.x, e.y, 14, { speed: 4, life: 0.5, size: 0.45, g: 7, colors: ['#cdf6ff', '#ffffff', '#7ff0ff'] });
        break;
      case 'icicleBack':
        sparks.burst(e.x, e.y - 0.5, 4, { speed: 1, life: 0.3, size: 0.3, colors: ['#cdf6ff'] });
        break;
      case 'railOn':
        sfx.play('railOn');
        sparks.burst(e.x, e.y, 10, { speed: 3, life: 0.4, size: 0.45, colors: RAINBOW });
        break;
      case 'gem':
        gemCombo = gemComboT > 0 ? gemCombo + 1 : 0; gemComboT = 0.5;
        sfx.play('gem', { combo: gemCombo }); addGems(1);
        sparks.burst(e.x, e.y, 5, { speed: 2, life: 0.35, size: 0.35, colors: ['#8ff3ff', '#c9a2ff', '#ffffff'] });
        break;
      case 'apple':
        sfx.play('apple'); showFinds();
        sparks.burst(e.x, e.y, 26, { speed: 4.5, life: 0.8, size: 0.6, drag: 2.5, colors: ['#ffcc33', '#fff3a8', '#ffffff'] });
        break;
      case 'moon':
        sfx.play('moon'); showFinds();
        sparks.burst(e.x, e.y, 36, { speed: 5, life: 1.1, size: 0.6, drag: 2, colors: ['#d9e6ff', '#a9bfff', '#ffffff'] });
        break;
      case 'goal': {
        sfx.play('fanfare');
        for (let i = 0; i < 4; i++) sparks.burst(e.x + (i - 1.5) * 1.5, e.y + 3 + (i % 2), 30, { speed: 6, life: 1.2, size: 0.7, g: 3, colors: RAINBOW.concat(['#ffffff']) });
        const run = {
          id: levelId, done: true, gems,
          apples: [0, 1, 2].map(i => !!items.apples.find(a => a.i === i)?.got), moon: !!items.moon?.got,
        };
        recordRun(levelId, run);
        finishT = 1.4; finishRun = run;
        break;
      }
      case 'bossRain':
        sfx.play('crumble'); cam.shake = Math.max(cam.shake || 0, 0.15);
        break;
      case 'bossTired':
        sfx.play('whee');
        break;
      case 'bossStamp':
        sfx.play('land', { speed: 14 }); cam.shake = Math.max(cam.shake || 0, 0.2);
        break;
      case 'bossBonk':
        sfx.play('shatter'); cam.shake = Math.max(cam.shake || 0, 0.4);
        dust.burst(e.x, e.y, 14, { speed: 4, life: 0.6, size: 0.5, colors: ['#c9b8f0', '#ffffff'] });
        break;
      case 'bossHit':
        sfx.play('stomp'); sfx.play('bounce', { high: true }); unicorn.jumped(); showBoss();
        sparks.burst(e.x, e.y, 30, { speed: 5, life: 0.8, size: 0.6, drag: 2, colors: RAINBOW.concat(['#ffffff']) });
        if (e.hits < HITS) toast(['Hooray!', 'Again!', 'One more!'][e.hits - 1] || 'Hooray!', `${HITS - e.hits} more hop${HITS - e.hits > 1 ? 's' : ''} to cheer up ${boss.name}`);
        break;
      case 'bossHappy':
        sfx.play('fanfare'); showBoss();
        for (let i = 0; i < 5; i++) sparks.burst(e.x + (i - 2) * 1.2, e.y + 1 + (i % 2), 26, { speed: 6, life: 1.2, size: 0.7, g: 3, colors: RAINBOW.concat(['#ffffff']) });
        items.goal?.unlock();
        toast(`${e.name} is happy!`, boss.kind === 'storm' ? 'The storm is gone! Run to the finish.' : worldOf(levelId)?.friend ? `${worldOf(levelId).friend} is free! Run to the finish.` : worldOf(levelId)?.moonbeam ? 'A moonbeam shines where the finish is. Go and get it!' : worldOf(levelId)?.finale ? 'Gloom is smiling! Run to the finish together.' : worldOf(levelId)?.star ? 'A friendship star shines where the finish is. Go and get it!' : 'A rainbow piece shines where the finish is. Go and get it!');
        break;
      case 'corner': debug.flash('corner correction'); break;
      case 'ledge': debug.flash('ledge assist'); break;
    }
  };

  let finishT = 0, finishRun = null;
  await enterLevel('w1-l1');
  cam.snap(player);

  // ---- Modes, pausing ----
  const paused = new Set(['title']);
  const setPaused = (why, on) => { on ? paused.add(why) : paused.delete(why); input.clear(); };

  const resetLevel = () => {
    player.checkpoint = { ...spawn };
    for (const e of entities) if (e.type === 'checkpoint') { e.active = false; e.star.visible = false; }
    for (const e of entities) if (e.type === 'iceBlock' || e.type === 'lily') { e.placed = false; e.state = 'up'; e.t = 0; }   // ice blocks come back on a restart
    for (const e of entities) if (e.type === 'swBlock') e.solid = undefined; // switch blocks back to red
    if (entities.sw) { entities.sw.on = false; entities.sw.star = {}; entities.sw.mirror = false; }
    for (const e of entities) { if (e.type === 'mirror') e.side = -1; if (e.type === 'hopStar') { e.wait = 0; e.mesh.visible = true; } }
    for (const e of entities) { if (e.type === 'telescope') e.timer = 0; if (e.type === 'sleepy') e.t = (e.phase ?? 0) * (e.period ?? 4); }
    player.safeMode = mode === 'math';
    player.reset(spawn.x, spawn.y); cam.snap(player);
    for (const g of gates) g.reset(mode === 'math');
    tiles.reset(); enemies.reset(); items.reset(); moving.reset(); boss?.reset(); showBoss();
    finishT = 0; finishRun = null;
    gems = 0; addGems(0); showFinds();
    badge.hidden = mode !== 'math';
    factsEl.textContent = engine.data.practised.length;
  };

  debug = initDebugPanel({});
  watchOrientation((portrait) => setPaused('rotate', portrait));
  document.addEventListener('visibilitychange', () => setPaused('hidden', document.hidden));

  const toTitle = () => { setPaused('menu', false); setPaused('done', false); setPaused('title', true); document.body.classList.remove('playing'); };
  const click = () => sfx.play('click');
  const start = async (m, id) => {
    sfx.unlock(); tryLockLandscape();
    if (m !== mode || id !== levelId) { mode = m; if (mode === 'math') engine.startSession(); }
    if (id !== levelId) await enterLevel(id);
    resetLevel();
    setPaused('done', false); setPaused('title', false);
    document.body.classList.add('playing');
    // A new world brings a new move: say so once
    const w = worldOf(id);
    if (w.ability && !settings.seen?.[w.n]) {
      settings.seen = { ...settings.seen, [w.n]: true }; save('settings', settings);
      toast(`${w.ability}!`, w.abilityHint);
    } else if (level.flight) toast('Fly, Sparklemane!', 'Tap anywhere to flap up. Let go to float down.');
    else if (level.rhythm) toast('Run to the music!', 'Sparklemane runs by herself. Jump where the gems arc.');
    else if (level.dark && level.theme === 'castle') toast('Your horn shines', 'Sparklemane’s horn lights up the dark halls. Bump the crystal doors open.');
    else if (level.gimmick === 'gust') toast('Gusts!', 'Some winds come and go. When the white streaks fade, the wind is resting: go!');
    else if (level.gimmick === 'herd') toast('Heart of the Sky', 'The whole herd runs with you now! One last run through everything you have learned, up to Gloom. Some Rainbow Gates ask for the missing number: 7 × ? = 56.');
    else if (level.gimmick === 'storm') toast('Storm’s Eye', 'Little thunderclouds flicker before they zap: wait for the bolt, then dash under. Everything you have learned comes back here!');
    else if (level.dark && level.theme === 'storm') toast('Into the dark storm', 'Only the lightning and the glowing mushrooms light the way.');
    else if (level.gimmick === 'stars') toast('Starlight Garden', 'Gravity is light here: you jump higher and float down slowly. Touch a golden star in the air for a fresh jump, and hop from star to star!');
    else if (level.dark && level.theme === 'starlight') toast('The garden at night', 'The stars and glowing flowers show the way.');
    else if (level.gimmick === 'toys') toast('Wind-up toys', 'Hop on a toy car and it drives off with you! Stand on a jack-in-the-box: when it wobbles, it is about to pop you up high. Colourful toy blocks tumble down soon after you step on them.');
    else if (level.dark && level.theme === 'toybox') toast('Lights out in the toybox', 'It is bedtime in the toybox. The night lights show the way.');
    else if (level.gimmick === 'flip') toast('Dream bubbles', 'Touch a pink bubble and you fall UP: run along the ceiling! A blue bubble puts you the right way up again.');
    else if (level.gimmick === 'mirror') toast('Magic mirrors', 'Run through a mirror to flip sides. On the sun side the gold blocks are solid; on the moon side the silver ones are!');
    else if (level.dark && level.theme === 'lake') toast('The lake at night', 'It is dark under the trees. The glowing mushrooms show the way.');
    else if (level.gimmick === 'sleepy') toast('Sleepy ghosts', 'You can stand on the friendly ghosts. When one starts to wobble it is nodding off, so hop away!');
    else if (level.gimmick === 'fakewall') toast('See-through walls', 'Some walls are not really there. Walk into them to find secret rooms!');
    else if (level.dark && level.theme === 'manor') toast('Lights out', 'It is dark in the cellar. The glowing mushrooms show the way.');
    else if (level.gimmick === 'geyser') toast('Steam geysers', 'Watch the vent: it hisses, then puffs. Stand on it when it puffs to fly up high!');
    else if (level.dark && level.theme === 'ember') toast('Inside the volcano', 'It is dark in here. The glowing mushrooms show the way.');
    else if (level.gimmick === 'slide') toast('Sand slides', 'The sand slides carry you fast. Jump off the end for a long leap!');
    else if (level.gimmick === 'sand') toast('Sinking sand', 'Sinking sand is slow. Stand still and you sink, so your jumps get small. Keep moving!');
    else if (level.dark && level.theme === 'desert') toast('Starlit tombs', 'It is dark down here. The glowing mushrooms show the way.');
    else if (level.gimmick === 'lily') toast('Lily pads', 'Lily pads sink if you stand still on them. Keep hopping!');
    else if (level.dark && level.theme === 'marsh') toast('Follow the fireflies', 'The fireflies fly ahead and light the way. Go after them!');
    else if (level.gimmick === 'telescope') toast('Telescopes', 'Stand on the telescope: a star bridge appears. Hurry, it blinks before it fades!');
    else if (level.gimmick === 'stars') toast('Star steps', 'Star steps light up when your horn is close. Then you can stand on them.');
    else if (level.dark && level.theme === 'moon') toast('The dark side', 'Your horn lights the star steps. The glowing mushrooms show the way.');
    else if (level.gimmick === 'switch') toast('Red and blue', 'A blue switch makes the blue blocks solid and the red ones open. A red switch does the opposite.');
    else if (level.gimmick === 'climb') toast('Up the clocktower', 'Wall-kick up, ride the brass lifts, and step on the switch at the top.');
    else if (level.dark && level.theme === 'tinker') toast('The midnight workshop', 'It is dark in here. The glowing mushrooms show the way.');
    else if (level.gimmick === 'bubble') toast('Bubble rides!', 'Touch a big bubble to ride it up. Tap Jump to hop off before it pops.');
    else if (level.gimmick === 'jelly') toast('Jellyfish!', 'Don’t touch the jellyfish. Swim low, or wait for them to drift away.');
    else if (level.dark && level.theme === 'lagoon') toast('Inside the ship', 'It is dark down here. The glowing mushrooms show the way.');
    else if (level.gimmick === 'ice') toast('Slippery ice!', 'On shiny ice you slide. Let go early to stop in time.');
    else if (level.gimmick === 'stomp') toast('Ice blocks', 'Jump on top, then press ↓ to stomp. Crack!');
    else if (level.gimmick === 'windHazard') toast('Watch the thistles', 'Jump with the wind, never into it.');
    else if (level.gimmick === 'storm') toast('Under the storm', 'Wait for the rain to stop, then run under the cloud.');
    else if (level.dark && level.theme === 'woods') toast('Pip lights the way', 'Stay close to Pip the star-owl. The glowing mushrooms show the path.');
    else if (level.dark) toast('It is dark in here', 'The glowing mushrooms show the way.');
    else if (level.gimmick === 'updraft') toast('Warm candy air!', 'Jump into a pink updraft and hold Jump to float up.');
    else if (level.gimmick === 'whirlwind') toast('Leaf whirlwinds!', 'Jump into the green swirl and hold Jump to float up.');
    else if (level.gimmick === 'wallKick') toast('Kick off the walls!', 'Jump at a wall, then tap Jump again. Keep pushing toward it to climb. Not on thorns!');
    else if (boss) toast(`${boss.name}!`, boss.tip || BOSS_TIPS[boss.kind] || BOSS_TIPS.grumblecloud);
  };
  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  const toast = (big, small) => {
    toastEl.innerHTML = `${big}<small>${small}</small>`; toastEl.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => (toastEl.hidden = true), 3800);
  };
  const levelSel = initLevelSelect({ settings, start, toTitle, click });
  const story = initStory({ click });
  document.getElementById('btn-story').onclick = () => { click(); story.show(INTRO); };
  initMenus({
    settings, saveSettings,
    // The very first time: the story, then the map
    chooseMode: (m) => {
      if (settings.storySeen || m === undefined) return levelSel.show(m);
      settings.storySeen = true; save('settings', settings);
      story.show(INTRO, () => levelSel.show(m));
    },
    toTitle, setPaused,
    restart: resetLevel,
    click,
  });
  initParentScreen({ engine, settings, saveSettings });
  // Every tap wakes the sound (iOS needs a tap; touchend and click count as one there)
  for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) addEventListener(ev, () => sfx.unlock(), { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && sfx.ctx && sfx.ctx.state !== 'running') sfx.ctx.resume().catch(() => {}); });

  // ---- Resize ----
  const resize = () => {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    cam.setAspect(w / h);
    const px = h * renderer.getPixelRatio();
    sparks.setViewport(px, FOV); dust.setViewport(px, FOV);
  };
  addEventListener('resize', resize);
  resize();

  // ---- Loop ----
  let last = now(), acc = 0, fps = 60, time = 0, dustT = 0, grindT = 0, flipK = 0;
  const musicSync = () => { if (level.rhythm) sfx.syncMusic((player.x - level.rhythm.x0) / level.rhythm.tilesPerBeat); };
  const gateCtx = { engine, emit, now: 0 };
  const enemyCtx = {
    get world() { return world; }, emit, jumpHeld: false,
    rain: (x, y) => dust.spawn({ x, y, z: 0.1 + Math.random() * 0.2, vx: 0, vy: -7, g: 8, drag: 0, life: 0.55, size: 0.18, color: '#7fb6ff' }),
  };
  const frame = (t) => {
    requestAnimationFrame(frame);
    let dt = Math.min(0.1, (t - last) / 1000);
    last = t;
    fps += (1 / Math.max(dt, 0.001) - fps) * 0.05;
    const running = paused.size === 0;
    if (running) {
      if (toggles.slowMotion) dt *= 0.7;
      acc += dt;
      while (acc >= STEP) {
        const inp = input.read();
        if (level.rhythm && !items.goal?.reached) inp.moveX = 1;   // the rhythm run runs by itself
        enemyCtx.jumpHeld = inp.jumpHeld;
        player.step(STEP, inp);
        stepEntities(entities, player, STEP, emit);
        tiles.step(STEP, player, emit);
        moving.step(STEP, player, emit);
        stepEnemies(enemies.list, player, STEP, enemyCtx);
        boss?.step(STEP, player, enemyCtx);
        items.step(player, emit);
        gateCtx.now = now();
        if (!player.rescue && !player.dead) for (const g of gates) g.step(STEP, player, gateCtx);
        acc -= STEP;
      }
    } else dt = 0;
    time += dt;
    gemComboT -= dt;
    // A short victory moment at the finish, then the level-complete card
    if (finishT > 0 && running) {
      finishT -= dt;
      if (finishT <= 0 && finishRun) {
        const run = finishRun; finishRun = null;
        setPaused('done', true);
        // After a boss: the story goes on, then the level-complete card
        if (BOSS_STORY[run.id]) story.show(BOSS_STORY[run.id], () => levelSel.complete(run));
        else levelSel.complete(run);
      }
    }

    // Interpolated render position
    const a = running ? acc / STEP : 1;
    const rx = player.px + (player.x - player.px) * a;
    const ry = player.py + (player.y - player.py) * a;
    flipK += ((player.flip ? 1 : 0) - flipK) * Math.min(1, dt * 12);   // Dreamy Clouds: turn upside down
    if (Math.abs(flipK - (player.flip ? 1 : 0)) < 0.01) flipK = player.flip ? 1 : 0;
    unicorn.root.position.set(rx, ry - Math.min(0.55, player.sandStill * 0.5) + flipK * player.h, 0);   // (sinking sand)
    unicorn.root.rotation.x = flipK * Math.PI;
    unicorn.root.visible = !player.dead;
    unicorn.update(dt, player);
    if (herd && herd[0].root.visible) {
      if (running) {
        herdTrail.push({ t: time, x: rx, y: ry, state: player.state, facing: player.facing, vx: player.vx, vy: player.vy, grounded: player.grounded, flapTime: player.flapTime, flying: player.flying, dead: player.dead });
        while (herdTrail.length > 2 && herdTrail[0].t < time - 2) herdTrail.shift();
      }
      herd.forEach((u, i) => {
        const want = time - 0.22 * (i + 1);
        let k = herdTrail.length - 1;
        while (k > 0 && herdTrail[k].t > want) k--;
        const s = herdTrail[k];
        if (!s || player.dead) { u.root.visible = !!s && !s.dead; if (!s) return; }
        else u.root.visible = !s.dead;
        u.root.position.set(s.x - 0.3 * (i + 1), s.y, -0.5 - 0.32 * i);
        u.update(dt, { ...s, flaps: 1, rail: null, x: s.x, y: s.y });
      });
    }

    rescueCloud.visible = !!player.rescue;
    if (player.rescue) rescueCloud.position.set(rx, ry - 0.05 + Math.sin(time * 8) * 0.03, 0.1);

    // Gliding: a soft trail of sugar sparkles
    if (running && player.gliding && !player.dead && Math.random() < 0.35) {
      sparks.spawn({ x: rx - player.facing * 0.6, y: ry + 0.8, z: (Math.random() - 0.5) * 0.3, vx: -player.vx * 0.15, vy: 0.4, life: 0.6, size: 0.3, drag: 2,
        color: ['#ffffff', '#ffd1ea', '#c9e8ff'][(Math.random() * 3) | 0] });
    }
    // Sky flight: a rainbow trail behind Sparklemane
    if (running && player.flying && !player.grounded && !player.dead && !player.hover && Math.random() < 0.6) {
      sparks.spawn({ x: rx - 0.7, y: ry + 0.7, z: (Math.random() - 0.5) * 0.3, vx: -1.5, vy: (Math.random() - 0.5) * 0.4, life: 0.5, size: 0.4, drag: 2,
        color: RAINBOW[(Math.random() * RAINBOW.length) | 0] });
    }
    // Rhythm run: keep the music in step with where Sparklemane is on the beat grid
    if (level.rhythm) {
      const want = running && !items.goal?.reached && !player.dead;
      if (want && !sfx.mus) { sfx.startMusic(level.rhythm.bpm, level.rhythm.tune); musicSync(); }
      else if (!want && sfx.mus) sfx.stopMusic();
    } else if (sfx.mus) sfx.stopMusic();
    // Grinding: rainbow sparks off the rail and a soft hiss
    grindT -= dt;
    if (running && player.rail && grindT <= 0) {
      grindT = 0.08; sfx.play('grind');
      sparks.spawn({ x: rx - player.facing * 0.3, y: ry, z: 0.3, vx: -player.vx * 0.2 + (Math.random() - 0.5), vy: 1 + Math.random() * 1.5, g: 6, life: 0.4, size: 0.35,
        color: RAINBOW[(Math.random() * RAINBOW.length) | 0] });
    }
    dustT -= dt;
    if (running && player.grounded && Math.abs(player.vx) > 5 && dustT <= 0) {
      dustT = 0.1;
      dust.spawn({ x: rx - player.facing * 0.4, y: ry + 0.1, vx: -player.facing * 0.8, vy: 0.7, life: 0.35, size: 0.3, color: '#ffffff' });
    }

    // Soft blob shadow
    const floor = flipK > 0.01 ? null : world.floorBelow(rx, ry + 0.05);   // (no shadow while upside down)
    if (floor !== null && !player.dead && !player.rescue) {
      const s = Math.max(0.3, 1 - (ry - floor) * 0.12);
      shadow.visible = true;
      shadow.position.set(rx, floor + 0.03, 0);
      shadow.scale.set(s, s, 1);
      shadow.material.opacity = s;
    } else shadow.visible = false;

    hitbox.visible = toggles.showHitbox;
    if (hitbox.visible) {
      hitbox.scale.set(player.hw * 2, player.h, 1);
      hitbox.position.set(rx, ry + player.h / 2, 0.8);
    }

    animateEntities(entities, dt, time);
    tiles.animate(dt, time);
    moving.animate(dt, time);
    // Mine cart: under Sparklemane on a cart track, and while she jumps between tracks
    cart.visible = !player.dead && (!!player.rail?.r.cart || player.cartAir);
    if (cart.visible) {
      cart.position.set(rx, ry, 0);
      const d = player.rail ? Math.atan2(player.vy, player.vx) : Math.atan2(Math.max(-8, player.vy), 10) * 0.4;
      cart.rotation.z += (d - cart.rotation.z) * Math.min(1, dt * 12);
    }
    if (lantern.intensity > 0) lantern.position.set(rx + player.facing * 0.6, ry + 1.6, 1.5);
    if (hornLight.intensity > 0 && unicorn.horn) {
      const hp = unicorn.horn.getWorldPosition(hornPos);
      hornLight.position.set(hp.x + player.facing * 0.3, hp.y + 0.3, 1.2);
      unicorn.hornGlow.scale.setScalar(1 + Math.sin(time * 5) * 0.12);
    }
    if (pip.visible) {
      // Pip flutters a little behind and above, and turns the way Sparklemane runs
      const tx = rx - player.facing * 1.3, ty = ry + 2.3 + Math.sin(time * 3) * 0.15;
      if (!pip.userData.on) { pip.position.set(tx, ty, 0.6); pip.userData.on = true; }
      pip.position.x += (tx - pip.position.x) * Math.min(1, dt * 4);
      pip.position.y += (ty - pip.position.y) * Math.min(1, dt * 4);
      pip.rotation.y = player.facing * 0.5;
      pip.children.forEach(c => { if (c.name === 'wing') c.rotation.z = Math.sin(time * 18) * 0.6 * Math.sign(c.position.x); if (c.name === 'star') c.rotation.y = time * 3; });
      if (lantern.intensity > 0) lantern.position.set(pip.position.x, pip.position.y, 1.5);
    }
    if (moving.shrooms.length) {
      const near = [...moving.shrooms].sort((a, b) => Math.abs(a.x - cam.x) - Math.abs(b.x - cam.x));
      shroomLights.forEach((l, i) => {
        const sh = near[i];
        if (!sh || Math.abs(sh.x - cam.x) > 24) { l.intensity = 0; return; }
        l.color.set(sh.color); l.intensity = 2.4; l.position.set(sh.x, sh.y + 0.6, 0.6);
      });
    }
    animateEnemies(enemies.list, dt, time);
    boss?.animate(dt, time);
    items.animate(dt, time);
    for (const g of gates) g.animate(dt, time);
    sparks.update(dt); dust.update(dt);
    cam.update(dt || 0.0001, player, rx, ry);
    backdrop.update(dt, cam.cam.position.x);
    debug.update(dt, player, fps);
    renderer.render(scene, cam.cam);
  };
  requestAnimationFrame(frame);
}

boot().catch((e) => {
  console.error(e);
  const el = document.getElementById('error');
  el.hidden = false;
  el.textContent = 'Sparkle Run could not start: ' + e.message;
});

// Offline support (skipped where service workers aren't allowed)
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  // Look for a new version on every start and whenever the game comes back to the
  // front; when one has been saved for offline play, reload once to use it.
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !reloading) { reloading = true; location.reload(); }
  });
  addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {}));
}
