// Touch (two thumbs, landscape), plus keyboard for desktop testing (handover §4).
// Left thumb: ◀ ▶ pad (slide between halves). Right thumb: Jump button;
// Dash = swipe on the right half (8 directions) or an optional Dash button.

const SWIPE_MIN = 28;       // px a finger must travel to count as a swipe
const SWIPE_TIME = 350;     // ms

export class Input {
  constructor(root) {
    this.keys = new Set();
    this.padDir = 0;          // -1, 0, 1 from the touch pad
    this.touchJump = false;
    this.jumpCount = 0;       // presses since last read
    this.dashQueue = null;
    this.swipes = new Map();
    this.padPointer = null;
    this.enabled = true;

    // Keyboard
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

    // Touch pad
    const pad = root.querySelector('#pad');
    const padUpdate = (e) => {
      const r = pad.getBoundingClientRect();
      const dir = e.clientX < r.left + r.width / 2 ? -1 : 1;
      this.padDir = dir;
      pad.dataset.dir = dir < 0 ? 'left' : 'right';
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

    // Jump button
    const jump = root.querySelector('#jump');
    jump.addEventListener('pointerdown', (e) => {
      jump.setPointerCapture(e.pointerId);
      this.touchJump = true; this.jumpCount++; jump.classList.add('down');
    });
    const jumpEnd = () => { this.touchJump = false; jump.classList.remove('down'); };
    jump.addEventListener('pointerup', jumpEnd);
    jump.addEventListener('pointercancel', jumpEnd);

    // Dash button (optional, for younger kids)
    const dash = root.querySelector('#dash');
    dash.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.dashQueue = { x: this.padDir, y: 0 };
      dash.classList.add('down');
    });
    const dashEnd = () => dash.classList.remove('down');
    dash.addEventListener('pointerup', dashEnd);
    dash.addEventListener('pointercancel', dashEnd);

    // Swipe-to-dash on the right half of the screen (not on buttons)
    const zone = root.querySelector('#swipe');
    zone.addEventListener('pointerdown', (e) => {
      if (!this.swipeEnabled) return;
      this.swipes.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now(), done: false });
    });
    zone.addEventListener('pointermove', (e) => {
      const s = this.swipes.get(e.pointerId);
      if (!s || s.done) return;
      const dx = e.clientX - s.x, dy = e.clientY - s.y;
      if (performance.now() - s.t > SWIPE_TIME) { s.x = e.clientX; s.y = e.clientY; s.t = performance.now(); return; }
      if (Math.hypot(dx, dy) >= SWIPE_MIN) {
        // Snap to 8 directions
        const a = Math.round(Math.atan2(-dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
        this.dashQueue = { x: Math.round(Math.cos(a)), y: Math.round(Math.sin(a)) };
        s.done = true;
        this.onSwipe?.(e.clientX, e.clientY, a);
      }
    });
    const swipeEnd = (e) => this.swipes.delete(e.pointerId);
    zone.addEventListener('pointerup', swipeEnd);
    zone.addEventListener('pointercancel', swipeEnd);

    this.swipeEnabled = true;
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

  setDashMode(mode) {   // 'swipe' or 'button'
    this.swipeEnabled = mode === 'swipe';
    document.getElementById('dash').hidden = mode !== 'button';
  }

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
