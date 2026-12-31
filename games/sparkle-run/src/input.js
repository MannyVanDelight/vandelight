// Touch (two thumbs, landscape), plus keyboard for desktop testing.
//
// Left thumb: ◀ ▶ pad (slide between the halves).
// Right thumb: JUMP button. In the air, Jump flaps Sparklemane's wings.
// A tap anywhere else on the right half works as Jump too, so in the sky
// flight levels (no pad) the whole screen is one big flap button.

export class Input {
  constructor(root) {
    this.keys = new Set();
    this.padDir = 0;
    this.touches = new Set();   // pointers holding Jump (button or right half)
    this.jumpCount = 0;
    this.stompCount = 0;        // horn stomp presses (button, or ↓ / S)
    this.padPointer = null;
    this.enabled = true;

    // ---- Keyboard ----
    addEventListener('keydown', (e) => {
      if (e.repeat) { if (this.isGameKey(e)) e.preventDefault(); return; }
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') this.jumpCount++;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') this.stompCount++;
      this.keys.add(e.code);
      if (this.isGameKey(e)) e.preventDefault();
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => { this.keys.clear(); this.padDir = 0; this.touches.clear(); });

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

    // ---- JUMP button and the free right half: press = jump / flap ----
    const jump = root.querySelector('#jump');
    const press = (el) => (e) => {
      el.setPointerCapture(e.pointerId);
      this.touches.add(e.pointerId); this.jumpCount++;
      jump.classList.add('down');
    };
    const release = (e) => {
      this.touches.delete(e.pointerId);
      if (!this.touches.size) jump.classList.remove('down');
    };
    const stomp = root.querySelector('#stomp');
    if (stomp) {
      stomp.addEventListener('pointerdown', (e) => { stomp.setPointerCapture(e.pointerId); this.stompCount++; stomp.classList.add('down'); });
      const up = () => stomp.classList.remove('down');
      stomp.addEventListener('pointerup', up); stomp.addEventListener('pointercancel', up);
    }
    for (const el of [jump, root.querySelector('#swipe')]) {
      el.addEventListener('pointerdown', press(el));
      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', release);
    }
  }

  isGameKey(e) {
    return ['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code);
  }
  keyX() {
    return (this.keys.has('ArrowRight') || this.keys.has('KeyD') ? 1 : 0) -
           (this.keys.has('ArrowLeft') || this.keys.has('KeyA') ? 1 : 0);
  }

  // Called once per physics step.
  read() {
    const kx = this.keyX();
    const out = {
      moveX: kx !== 0 ? kx : this.padDir,
      down: this.keys.has('ArrowDown') || this.keys.has('KeyS'),
      jumpHeld: this.keys.has('Space') || this.keys.has('ArrowUp') || this.keys.has('KeyW') || this.touches.size > 0,
      jumpPressed: this.jumpCount > 0,
      stompPressed: this.stompCount > 0,
    };
    if (this.jumpCount > 0) this.jumpCount--;
    if (this.stompCount > 0) this.stompCount--;
    if (!this.enabled) { out.moveX = 0; out.jumpPressed = false; out.jumpHeld = false; out.stompPressed = false; }
    return out;
  }

  clear() { this.jumpCount = 0; this.stompCount = 0; }
}
