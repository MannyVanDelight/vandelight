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
import { loadLevel, buildLevel, buildBackdrop } from './world/levelLoader.js';
import { buildEntities, stepEntities, animateEntities } from './world/entities.js';
import { MathEngine } from './math/mathEngine.js';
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
  scene.add(new THREE.HemisphereLight('#fff6fb', '#9fc77f', 0.85));
  const sun = new THREE.DirectionalLight('#fff1dc', 1.5);
  sun.position.set(-8, 14, 12);
  scene.add(sun);
  const fill = new THREE.DirectionalLight('#fff4fa', 1.1);   // soft front light so the unicorn reads bright
  fill.position.set(2, 4, 20);
  scene.add(fill);
  const rim = new THREE.DirectionalLight('#c9b8ff', 1.1);   // cool back light outlines shapes
  rim.position.set(6, 6, -10);
  scene.add(rim);

  const level = await loadLevel('sandbox');
  const { world, group } = buildLevel(level);
  scene.add(group);
  const backdrop = buildBackdrop(scene, level);
  const { list: entities, spawn } = buildEntities(level, null, scene);
  const gates = level.entities.filter(e => e.type === 'rainbowGate').map(e => new RainbowGate(e, scene));

  // ---- Settings & progress ----
  const settings = load('settings', { muted: false, dashButton: false, tables: [2, 5, 10] });
  const engine = new MathEngine();
  const sfx = new Sfx();
  const input = new Input(document.body);
  const applySettings = () => {
    sfx.setMuted(settings.muted);
    input.setDashButton(settings.dashButton);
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

  // ---- Actors ----
  const sparks = new Particles(scene, { max: 360, kind: 'star' });
  const dust = new Particles(scene, { max: 160, kind: 'puff' });
  const unicorn = new Unicorn();
  scene.add(unicorn.root);
  unicorn.tryLoadGLB();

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

  const cam = new FollowCam(level);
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
      case 'doublejump':
        sfx.play('doublejump'); unicorn.jumped();
        dust.burst(player.x, player.y, 12, { speed: 3, angle: -Math.PI / 2, spread: Math.PI * 1.2, life: 0.5, size: 0.5, g: -1, colors: DUST });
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
      case 'dash':
        sfx.play('dash');
        sparks.burst(player.x, player.y + 0.6, 12, { speed: 4, life: 0.4, size: 0.5, colors: RAINBOW });
        break;
      case 'refill':
        unicorn.refilled(); sfx.play('refill');
        sparks.burst(player.x, player.y + 1, 8, { speed: 2.5, life: 0.45, size: 0.4, colors: RAINBOW });
        break;
      case 'poof':
        sfx.play('poof');
        sparks.burst(e.x, e.y, 24, { speed: 5, life: 0.6, size: 0.6, drag: 4, colors: RAINBOW.concat(['#ffffff']) });
        break;
      case 'respawn':
        sfx.play('respawn');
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
      case 'gateWrong':
        sfx.play('pop');
        dust.burst(e.x, e.y, 12, { speed: 3, life: 0.4, size: 0.4, colors: ['#ffffff', '#e8dcff'] });
        break;
      case 'corner': debug.flash('corner correction'); break;
      case 'ledge': debug.flash('ledge assist'); break;
    }
  };

  const player = new Player(world, spawn, emit);
  cam.snap(player);
  window.sparkle = { player, toggles, cam, engine, gates }; // handy in the browser console

  // ---- Modes, pausing ----
  const paused = new Set(['title']);
  const setPaused = (why, on) => { on ? paused.add(why) : paused.delete(why); input.clear(); };

  const resetLevel = () => {
    player.checkpoint = { ...spawn };
    for (const e of entities) if (e.type === 'checkpoint') { e.active = false; e.star.visible = false; }
    player.safeMode = mode === 'math';
    player.reset(spawn.x, spawn.y); cam.snap(player);
    for (const g of gates) g.reset(mode === 'math');
    gems = 0; addGems(0);
    badge.hidden = mode !== 'math';
    factsEl.textContent = engine.data.practised.length;
  };

  debug = initDebugPanel({});
  watchOrientation((portrait) => setPaused('rotate', portrait));
  document.addEventListener('visibilitychange', () => setPaused('hidden', document.hidden));

  initMenus({
    settings, saveSettings,
    start: (m) => {
      sfx.unlock(); tryLockLandscape();
      mode = m;
      if (mode === 'math') engine.startSession();
      resetLevel();
      setPaused('title', false);
      document.body.classList.add('playing');
    },
    toTitle: () => { setPaused('menu', false); setPaused('title', true); document.body.classList.remove('playing'); },
    setPaused,
    restart: resetLevel,
    click: () => sfx.play('click'),
  });
  initParentScreen({ engine, settings, saveSettings });
  addEventListener('pointerdown', () => sfx.unlock(), { passive: true });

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
  let last = now(), acc = 0, fps = 60, time = 0, dustT = 0;
  const gateCtx = { engine, emit, now: 0 };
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
        player.step(STEP, input.read());
        stepEntities(entities, player, STEP, emit);
        gateCtx.now = now();
        if (!player.rescue && !player.dead) for (const g of gates) g.step(STEP, player, gateCtx);
        acc -= STEP;
      }
    } else dt = 0;
    time += dt;

    // Interpolated render position
    const a = running ? acc / STEP : 1;
    const rx = player.px + (player.x - player.px) * a;
    const ry = player.py + (player.y - player.py) * a;
    unicorn.root.position.set(rx, ry, 0);
    unicorn.root.visible = !player.dead;
    unicorn.update(dt, player);

    rescueCloud.visible = !!player.rescue;
    if (player.rescue) rescueCloud.position.set(rx, ry - 0.05 + Math.sin(time * 8) * 0.03, 0.1);

    // Rainbow trail while dashing, a little dust while running
    if (running && player.dashing) {
      for (let i = 0; i < 2; i++) sparks.spawn({
        x: rx - player.dashDir.x * 0.4, y: ry + 0.7 - player.dashDir.y * 0.4, z: 0.2 + (Math.random() - 0.5) * 0.4,
        vx: (Math.random() - 0.5), vy: (Math.random() - 0.5), life: 0.45, size: 0.5, drag: 3,
        color: RAINBOW[(Math.random() * RAINBOW.length) | 0],
      });
    }
    dustT -= dt;
    if (running && player.grounded && Math.abs(player.vx) > 5 && dustT <= 0) {
      dustT = 0.1;
      dust.spawn({ x: rx - player.facing * 0.4, y: ry + 0.1, vx: -player.facing * 0.8, vy: 0.7, life: 0.35, size: 0.3, color: '#ffffff' });
    }

    // Soft blob shadow
    const floor = world.floorBelow(rx, ry + 0.05);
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
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
