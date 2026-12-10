// Touch (two thumbs, landscape), plus keyboard for desktop testing.
//
// Left thumb: ◀ ▶ pad (slide between the halves).
// Right thumb: JUMP button. Flick off the JUMP button (or swipe anywhere on the
// right half) to Rainbow Dash in that direction, so the thumb never has to
// leave Jump: press = jump, keep moving = dash.
// Optional DASH button (setting): tap = dash forward, drag = aim in 8 directions.

const FLICK_MIN = 26;        // px a finger must travel to count as a flick
const FLICK_TIME = 380;      // ms

const dir8 = (dx, dy) => {
  const a = Math.round(Math.atan2(-dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
  return { x: Math.round(Math.cos(a)), y: Math.round(Math.sin(a)), a };
};

export class Input {
  constructor(root) {
    this.keys = new Set();
    this.padDir = 0;
    this.touchJump = false;
    this.jumpCount = 0;
    this.dashQueue = null;
    this.flicks = new Map();
    this.padPointer = null;
    this.enabled = true;

    // ---- Keyboard ----
    addEventListener('keydown', (e) => {
      if (e.repeat) { if (this.isGameKey(e)) e.preventDefault(); return; }
      if (e.code === 'Space') this.jumpCount++;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyX') {
        this.dashQueue = { x: this.keyX(), y: this.keyY() };
      }
      this.keys.add(e.code);
      if (this.isGameKey(e)) e.preventDefault();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); this.padDir = 0; this.touchJump = false; });

    // ---- ◀ ▶ pad ----
    const pad = root.querySelector('#pad');
    const padUpdate = (e) => {
      const r = pad.getBoundingClientRect();
      this.padDir = e.clientX < r.left + r.width / 2 ? -1 : 1;
      pad.dataset.dir = this.padDir < 0 ? 'left' : 'right';
    };
    pad.addEventListener('pointerdown', (e) => {
      pad.setPointerCapture(e.pointerId); this.padPointer = e.pointerId; padUpdate(e);
    });
    pad.addEventListener('pointermove', (e) => { if (e.pointerId === this.padPointer) padUpdate(e); });
    const padEnd = (e) => {
      if (e.pointerId !== this.padPointer) return;
      this.padPointer = null; this.padDir = 0; pad.dataset.dir = '';
    };
    pad.addEventListener('pointerup', padEnd);
    pad.addEventListener('pointercancel', padEnd);

    // ---- Flick tracking shared by JUMP, DASH and the free right half ----
    const startFlick = (e, kind) => {
      this.flicks.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now(), done: false, kind });
    };
    const moveFlick = (e) => {
      const s = this.flicks.get(e.pointerId);
      if (!s || s.done) return;
      const dx = e.clientX - s.x, dy = e.clientY - s.y;
      if (performance.now() - s.t > FLICK_TIME && s.kind !== 'dash') {
        s.x = e.clientX; s.y = e.clientY; s.t = performance.now(); return;
      }
      if (Math.hypot(dx, dy) >= FLICK_MIN) {
        const d = dir8(dx, dy);
        this.dashQueue = { x: d.x, y: d.y };
        s.done = true;
        this.onFlick?.(e.clientX, e.clientY, d.a);
      }
    };
    const endFlick = (e) => {
      const s = this.flicks.get(e.pointerId);
      // A plain tap on the DASH button dashes forward (or the pad's way).
      if (s && s.kind === 'dash' && !s.done) this.dashQueue = { x: this.padDir, y: 0 };
      this.flicks.delete(e.pointerId);
    };

    // JUMP: press jumps at once; moving the thumb on dashes.
    const jump = root.querySelector('#jump');
    jump.addEventListener('pointerdown', (e) => {
      jump.setPointerCapture(e.pointerId);
      this.touchJump = true; this.jumpCount++; jump.classList.add('down');
      startFlick(e, 'jump');
    });
    jump.addEventListener('pointermove', moveFlick);
    const jumpEnd = (e) => { this.touchJump = false; jump.classList.remove('down'); endFlick(e); };
    jump.addEventListener('pointerup', jumpEnd);
    jump.addEventListener('pointercancel', jumpEnd);

    // DASH button (optional): drag to aim, tap for forward.
    const dash = root.querySelector('#dash');
    dash.addEventListener('pointerdown', (e) => {
      dash.setPointerCapture(e.pointerId); dash.classList.add('down'); startFlick(e, 'dash');
    });
    dash.addEventListener('pointermove', moveFlick);
    const dashEnd = (e) => { dash.classList.remove('down'); endFlick(e); };
    dash.addEventListener('pointerup', dashEnd);
    dash.addEventListener('pointercancel', dashEnd);

    // Free right half: swipe to dash.
    const zone = root.querySelector('#swipe');
    zone.addEventListener('pointerdown', (e) => startFlick(e, 'swipe'));
    zone.addEventListener('pointermove', moveFlick);
    zone.addEventListener('pointerup', endFlick);
    zone.addEventListener('pointercancel', endFlick);
  }

  isGameKey(e) {
    return ['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'ShiftLeft', 'ShiftRight'].includes(e.code);
  }
  keyX() {
    return (this.keys.has('ArrowRight') || this.keys.has('KeyD') ? 1 : 0) -
           (this.keys.has('ArrowLeft') || this.keys.has('KeyA') ? 1 : 0);
  }
  keyY() {
    return (this.keys.has('ArrowUp') || this.keys.has('KeyW') ? 1 : 0) -
           (this.keys.has('ArrowDown') || this.keys.has('KeyS') ? 1 : 0);
  }

  setDashButton(on) { document.getElementById('dash').hidden = !on; }

  // Called once per physics step.
  read() {
    const kx = this.keyX();
    const out = {
      moveX: kx !== 0 ? kx : this.padDir,
      down: this.keyY() < 0,
      jumpHeld: this.keys.has('Space') || this.touchJump,
      jumpPressed: this.jumpCount > 0,
      dash: this.dashQueue,
    };
    if (this.jumpCount > 0) this.jumpCount--;
    this.dashQueue = null;
    if (!this.enabled) { out.moveX = 0; out.jumpPressed = false; out.dash = null; out.jumpHeld = false; }
    return out;
  }

  clear() { this.jumpCount = 0; this.dashQueue = null; }
}
