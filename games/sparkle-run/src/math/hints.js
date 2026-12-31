// Draws the Rainbow Gate's sign: the question, and after a miss a visual hint.
// Miss 1: dot array (a rows of b dots). Miss 2: skip-count ladder with the
// answer step glowing. Big, high-contrast numbers.

export const SIGN_W = 512, SIGN_H = 512;
const FONT = 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", system-ui, sans-serif';

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

export function drawSign(canvas, q, misses, solved, prog = null) {
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, SIGN_W, SIGN_H);

  // Card
  roundRect(g, 8, 8, SIGN_W - 16, SIGN_H - 16, 56);
  g.fillStyle = 'rgba(255,255,255,0.93)'; g.fill();
  g.lineWidth = 10; g.strokeStyle = solved ? '#7be07b' : '#c9a8ff'; g.stroke();
  // Progress: one little star per question at this gate, filled when answered
  if (prog && prog.n > 1) {
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 40px ${FONT}`;
    for (let i = 0; i < prog.n; i++) {
      g.fillStyle = i < prog.done ? '#ffc93c' : '#e4d8f7';
      g.fillText('★', SIGN_W - 60 - (prog.n - 1 - i) * 44, 46);
    }
  }

  // Question
  const qText = q.missing ? (solved ? `${q.a} × ${q.b} = ${q.product}` : `${q.a} × ? = ${q.product}`) : solved ? `${q.a} × ${q.b} = ${q.answer}` : `${q.a} × ${q.b} = ?`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `900 ${misses === 0 && !solved ? 104 : 80}px ${FONT}`;
  g.fillStyle = '#3d2466';
  g.fillText(qText, SIGN_W / 2, misses === 0 && !solved ? SIGN_H / 2 - 30 : 88);

  if (solved) {
    g.font = `900 120px ${FONT}`;
    g.fillText('★', SIGN_W / 2, 300);
    return;
  }
  if (misses === 0) {
    // Shape cue as well as colour: three bubble outlines = "jump into one"
    for (let i = 0; i < 3; i++) {
      g.beginPath(); g.arc(SIGN_W / 2 + (i - 1) * 90, SIGN_H / 2 + 110, 28, 0, Math.PI * 2);
      g.lineWidth = 7; g.strokeStyle = ['#ff7eb6', '#b98cff', '#6fc8ff'][i]; g.stroke();
    }
    return;
  }

  const rows = q.a, cols = q.b;
  if (misses === 1) {
    // Dot array: a rows of b dots
    const top = 150, area = SIGN_H - top - 40;
    const cell = Math.min(area / rows, (SIGN_W - 80) / cols);
    const r = Math.max(5, cell * 0.36);
    const x0 = SIGN_W / 2 - (cols * cell) / 2 + cell / 2;
    const y0 = top + (area - rows * cell) / 2 + cell / 2;
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        g.beginPath(); g.arc(x0 + j * cell, y0 + i * cell, r, 0, Math.PI * 2);
        g.fillStyle = ['#ff6f9f', '#ff9f43', '#f5c400', '#4fc36a', '#36a9e0', '#8f6bff'][i % 6];
        g.fill();
      }
    }
    return;
  }

  // Skip-count ladder: b, 2b, 3b … a·b, answer glowing
  const steps = rows, per = steps > 6 ? Math.ceil(steps / 2) : steps;
  const w = Math.min(96, (SIGN_W - 60) / per), h = 74;
  for (let i = 0; i < steps; i++) {
    const row = Math.floor(i / per), col = i % per;
    const inRow = row === 0 ? Math.min(per, steps) : steps - per;
    const x = SIGN_W / 2 - (inRow * w) / 2 + col * w + 4;
    const y = 170 + row * (h + 30);
    const last = i === steps - 1;
    roundRect(g, x, y, w - 8, h, 20);
    g.fillStyle = last ? '#ffe066' : '#efe6ff'; g.fill();
    if (last) { g.lineWidth = 6; g.strokeStyle = '#ff9f43'; g.stroke(); }
    g.fillStyle = '#3d2466';
    g.font = `900 ${(i + 1) * cols >= 100 ? 30 : 38}px ${FONT}`;
    g.fillText(String((i + 1) * cols), x + (w - 8) / 2, y + h / 2 + 2);
  }
  g.font = `800 30px ${FONT}`; g.fillStyle = '#7a5aa8';
  g.fillText(`count in ${cols}s, ${rows} times`, SIGN_W / 2, SIGN_H - 60);
}

// Number texture for an answer bubble.
export function drawBubbleLabel(canvas, n) {
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `900 ${n >= 100 ? 110 : 150}px ${FONT}`;
  g.lineWidth = 16; g.strokeStyle = '#ffffff'; g.lineJoin = 'round';
  g.strokeText(String(n), canvas.width / 2, canvas.height / 2 + 6);
  g.fillStyle = '#3d2466';
  g.fillText(String(n), canvas.width / 2, canvas.height / 2 + 6);
}
