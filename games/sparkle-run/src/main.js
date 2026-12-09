// Sparkle Run: boot + game loop.
// Physics runs at a fixed 60 Hz; rendering interpolates between steps.

import * as THREE from '../lib/three.module.min.js';
import { toggles } from './tuning.js';
import { Player } from './player.js';
import { Unicorn, RAINBOW, toonGradient } from './unicorn.js';
import { FollowCam } from './camera.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';
import { Particles } from './particles.js';
import { loadLevel, buildLevel, buildBackdrop } from './world/levelLoader.js';
import { buildEntities, stepEntities, animateEntities } from './world/entities.js';
import { watchOrientation, tryLockLandscape } from './ui/rotateOverlay.js';
import { initDebugPanel } from './ui/debugPanel.js';
import { initMenus } from './ui/menus.js';
import { load, save } from './save.js';

const STEP = 1 / 60;

async function boot() {
  // ---- Renderer ----
  const canvas = document.getElementById('game');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#ffffff', '#c9a6d9', 1.6));
  const sun = new THREE.DirectionalLight('#fff3e0', 1.8);
  sun.position.set(-6, 12, 10);
  scene.add(sun);

  const gradient = toonGradient();
  const level = await loadLevel('sandbox');
  const { world, group } = buildLevel(level, gradient);
  scene.add(group);
  buildBackdrop(scene, level, gradient);
  const { list: entities, spawn } = buildEntities(level, gradient, scene);

  // ---- Settings ----
  const settings = load('settings', { muted: false, dashMode: 'swipe' });
  const sfx = new Sfx();
  sfx.setMuted(settings.muted);
  const input = new Input(document.body);
  input.setDashMode(settings.dashMode);
  const saveSettings = () => {
    save('settings', settings);
    sfx.setMuted(settings.muted);
    input.setDashMode(settings.dashMode);
  };

  // ---- Actors ----
  const particles = new Particles(scene);
  const unicorn = new Unicorn(gradient);
  scene.add(unicorn.root);
  unicorn.tryLoadGLB();

  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20),
    new THREE.MeshBasicMaterial({ color: '#4a2d5c', transparent: true, opacity: 0.25, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);

  const hitbox = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 0.01)),
    new THREE.LineBasicMaterial({ color: '#ff2266' }));
  scene.add(hitbox);

  const cam = new FollowCam(level);
  let debug;

  // ---- Events from the player and objects ----
  const emit = (type, e = {}) => {
    const feet = () => ({ x: player.x, y: player.y });
    switch (type) {
      case 'jump': {
        sfx.play('jump'); unicorn.jumped();
        const f = feet();
        particles.burst(f.x, f.y + 0.05, 6, { speed: 2.5, angle: Math.PI / 2, spread: Math.PI, life: 0.3, size: 0.07, colors: ['#ffffff', '#f3e6d8'] });
        if (e.how === 'coyote') debug.flash('🐺 coyote jump!');
        if (e.how === 'buffered') debug.flash('⏱ buffered jump!');
        break;
      }
      case 'doublejump': {
        sfx.play('doublejump'); unicorn.jumped();
        particles.burst(player.x, player.y, 14, { speed: 3, angle: -Math.PI / 2, spread: Math.PI * 1.2, life: 0.45, size: 0.13, g: -1, colors: ['#ffffff', '#f3f0ff'] });
        break;
      }
      case 'wallkick':
        sfx.play('wallkick'); unicorn.jumped();
        particles.burst(player.x - player.facing * 0.45, player.y + 0.6, 8, { speed: 3, angle: player.facing > 0 ? 0 : Math.PI, spread: 1.4, life: 0.3, colors: ['#ffffff'] });
        break;
      case 'land':
        if (e.speed > 2) {
          sfx.play('land', { speed: e.speed });
          unicorn.landed(e.speed); cam.landBob(e.speed);
          const n = Math.min(12, 3 + e.speed * 0.6);
          particles.burst(e.x - 0.3, e.y + 0.05, n / 2, { speed: 2.5, angle: Math.PI * 0.9, spread: 0.6, life: 0.35, size: 0.08, colors: ['#ffffff', '#efe3d2'] });
          particles.burst(e.x + 0.3, e.y + 0.05, n / 2, { speed: 2.5, angle: Math.PI * 0.1, spread: 0.6, life: 0.35, size: 0.08, colors: ['#ffffff', '#efe3d2'] });
        }
        break;
      case 'dash':
        sfx.play('dash');
        particles.burst(player.x, player.y + 0.6, 10, { speed: 4, life: 0.35, size: 0.09, colors: RAINBOW });
        break;
      case 'refill':
        unicorn.refilled();
        sfx.play('refill');
        particles.burst(player.x, player.y + 1, 8, { speed: 2.5, life: 0.4, size: 0.07, colors: RAINBOW });
        break;
      case 'poof':
        sfx.play('poof');
        particles.burst(e.x, e.y, 26, { speed: 5, life: 0.6, size: 0.12, drag: 4, colors: RAINBOW.concat(['#ffffff']) });
        break;
      case 'respawn':
        sfx.play('respawn');
        if (Math.abs(cam.x - player.x) > 18) cam.snap(player);
        particles.burst(e.x, e.y, 18, { speed: 3.5, life: 0.5, size: 0.1, colors: RAINBOW.concat(['#ffffff']) });
        break;
      case 'checkpoint':
        sfx.play('checkpoint');
        particles.burst(e.x, e.y, 20, { speed: 4, angle: Math.PI / 2, spread: Math.PI, g: 4, life: 0.8, size: 0.1, colors: ['#ffe066', '#fff3a8', '#ffffff'] });
        break;
      case 'spring':
        sfx.play('spring');
        particles.burst(e.x, e.y, 10, { speed: 3, angle: Math.PI / 2, spread: 2, life: 0.4, colors: ['#ff6fa5', '#ffffff'] });
        break;
      case 'crystal':
        particles.burst(e.x, e.y, 16, { speed: 4, life: 0.5, size: 0.1, colors: ['#7ff0ff', '#ffffff', '#b8f7ff'] });
        break;
      case 'crystalBack':
        particles.burst(e.x, e.y, 8, { speed: 2, life: 0.4, size: 0.06, colors: ['#7ff0ff', '#ffffff'] });
        break;
      case 'corner': debug.flash('↔ corner correction'); break;
      case 'ledge': debug.flash('⤴ ledge assist'); break;
    }
  };

  const player = new Player(world, spawn, emit);
  cam.snap(player);
  window.sparkle = { player, toggles, cam }; // handy in the browser console

  // ---- Pausing ----
  const paused = new Set(['title']);
  const setPaused = (why, on) => { on ? paused.add(why) : paused.delete(why); input.clear(); };

  debug = initDebugPanel({});
  watchOrientation((portrait) => setPaused('rotate', portrait));
  document.addEventListener('visibilitychange', () => setPaused('hidden', document.hidden));

  initMenus({
    settings, saveSettings,
    start: () => { sfx.unlock(); tryLockLandscape(); setPaused('title', false); document.body.classList.add('playing'); },
    setPaused,
    restart: () => {
      player.checkpoint = { ...spawn };
      for (const e of entities) if (e.type === 'checkpoint') { e.active = false; e.star.visible = false; }
      player.reset(spawn.x, spawn.y); cam.snap(player);
    },
    click: () => sfx.play('click'),
  });
  // iOS: audio must be unlocked by a touch.
  addEventListener('pointerdown', () => sfx.unlock(), { passive: true });

  // ---- Resize ----
  const resize = () => {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    cam.setAspect(w / h);
  };
  addEventListener('resize', resize);
  resize();

  // ---- Loop ----
  let last = performance.now(), acc = 0, fps = 60, time = 0, dustT = 0;
  const frame = (now) => {
    requestAnimationFrame(frame);
    let dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    fps += (1 / Math.max(dt, 0.001) - fps) * 0.05;
    const running = paused.size === 0;
    if (running) {
      if (toggles.slowMotion) dt *= 0.7;
      acc += dt;
      while (acc >= STEP) {
        player.step(STEP, input.read());
        stepEntities(entities, player, STEP, emit);
        acc -= STEP;
      }
    } else {
      dt = 0;
    }
    time += dt;

    // Interpolated render position
    const a = running ? acc / STEP : 1;
    const rx = player.px + (player.x - player.px) * a;
    const ry = player.py + (player.y - player.py) * a;
    unicorn.root.position.set(rx, ry, 0);
    unicorn.root.visible = !player.dead;
    unicorn.update(dt, player);

    // Rainbow trail while dashing, little dust while running
    if (running && player.dashing) {
      for (let i = 0; i < 2; i++) particles.spawn({
        x: rx - player.dashDir.x * 0.3, y: ry + 0.65 - player.dashDir.y * 0.3, z: (Math.random() - 0.5) * 0.4,
        vx: (Math.random() - 0.5), vy: (Math.random() - 0.5), life: 0.4, size: 0.1, drag: 3,
        color: RAINBOW[(Math.random() * RAINBOW.length) | 0],
      });
    }
    dustT -= dt;
    if (running && player.grounded && Math.abs(player.vx) > 5 && dustT <= 0) {
      dustT = 0.12;
      particles.spawn({ x: rx - player.facing * 0.4, y: ry + 0.05, vx: -player.facing * 0.8, vy: 0.8, life: 0.3, size: 0.06, color: '#f3e6d8' });
    }

    // Blob shadow
    const floor = world.floorBelow(rx, ry + 0.05);
    if (floor !== null && !player.dead) {
      const hgt = ry - floor;
      shadow.visible = true;
      shadow.position.set(rx, floor + 0.02, 0);
      const s = Math.max(0.3, 1 - hgt * 0.1);
      shadow.scale.set(s * 1.4, s * 0.8, 1);
      shadow.material.opacity = 0.28 * s;
    } else shadow.visible = false;

    hitbox.visible = toggles.showHitbox;
    if (hitbox.visible) {
      hitbox.scale.set(player.hw * 2, player.h, 1);
      hitbox.position.set(rx, ry + player.h / 2, 0.8);
    }

    animateEntities(entities, dt, time);
    particles.update(dt);
    cam.update(dt || 0.0001, player, rx, ry);
    debug.update(dt, player, fps);
    renderer.render(scene, cam.cam);
  };
  requestAnimationFrame(frame);
  document.body.classList.add('ready');
}

boot().catch((e) => {
  console.error(e);
  const el = document.getElementById('error');
  el.hidden = false;
  el.textContent = 'Sparkle Run could not start: ' + e.message;
});

// Offline support
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
