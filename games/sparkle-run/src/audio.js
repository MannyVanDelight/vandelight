// Synthesized sound effects (handover §12). No files needed.
// iOS only allows audio after a tap, so unlock() is called from the first tap.

const PENTA = [0, 2, 4, 7, 9];

// A tiny silent WAV (0.25 s, 8 kHz, 8-bit), made on the spot so no file is needed
function silentWav() {
  const n = 2000, b = new Uint8Array(44 + n), v = new DataView(b.buffer);
  const str = (o, s) => [...s].forEach((c, i) => (b[o + i] = c.charCodeAt(0)));
  str(0, 'RIFF'); v.setUint32(4, 36 + n, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true);
  v.setUint16(32, 1, true); v.setUint16(34, 8, true); str(36, 'data'); v.setUint32(40, n, true);
  b.fill(128, 44);
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
}   // pentatonic: random notes always sound nice

export class Sfx {
  constructor() { this.ctx = null; this.muted = false; this.volume = 0.6; }

  unlock() {
    // iPhone: Web Audio stays silent while the ring/silent switch is on silent,
    // unless the page plays as media. Ask for the "playback" audio session
    // (Safari 17+), and on older iOS loop a silent <audio> clip, which does the same.
    if (!this.sessionSet) {
      this.sessionSet = true;
      try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* not supported */ }
      if (!navigator.audioSession && /iPhone|iPad|iPod/.test(navigator.userAgent)) {
        try {
          const a = document.createElement('audio');
          a.setAttribute('x-webkit-airplay', 'deny'); a.preload = 'auto'; a.loop = true;
          a.src = silentWav(); a.play().catch(() => {});
          this.silent = a;
        } catch (e) { /* no audio element: game sounds still work with the switch on ring */ }
      }
    }
    if (this.silent && this.silent.paused) this.silent.play().catch(() => {});
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);
      this.applyVolume();
      // Tiny noise buffer for puffs and whooshes
      const len = this.ctx.sampleRate * 0.5;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    // 'suspended' before the first tap, 'interrupted' on iOS after a call or the app was in the background
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  }

  setMuted(m) { this.muted = m; this.applyVolume(); }
  applyVolume() { if (this.master) this.master.gain.value = this.muted ? 0 : this.volume; }

  tone(freq, dur, { type = 'sine', vol = 0.3, slide = 0, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }

  puff(dur, { freq = 800, vol = 0.25, q = 1, sweep = 0.5, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const s = this.ctx.createBufferSource(); s.buffer = this.noise;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(freq * sweep, t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.master); s.start(t); s.stop(t + dur + 0.02);
  }

  note(step, octave = 5) {
    const semis = PENTA[((step % 5) + 5) % 5] + 12 * (octave - 4 + Math.floor(step / 5));
    return 261.63 * Math.pow(2, semis / 12);
  }

  // ---- Music for the rhythm run (tunes: see MUSIC below the class): a cheerful loop, scheduled a little ahead ----
  // Four bars of C – G – Am – F. Kick on the beat, hats between, bass and a
  // pentatonic tune in eighth notes, so gem chimes always fit.
  // tune 'cave' (Cave Beat): Am – F – G – Em with glassy bells and an echo.
  startMusic(bpm, tune = 'meadow') {
    if (!this.ctx) return;
    this.stopMusic();
    this.mus = { spb: 60 / bpm, t0: this.ctx.currentTime + 0.05, next: 0, cave: tune === 'cave', tune };
    this.musTimer = setInterval(() => this.scheduleMusic(), 40);
  }

  // Line the music up so that `beat` (may be fractional) is playing right now.
  syncMusic(beat) {
    if (!this.mus || !this.ctx) return;
    this.mus.t0 = this.ctx.currentTime - beat * this.mus.spb;
    this.mus.next = Math.max(0, Math.ceil(beat * 2));
  }

  stopMusic() { clearInterval(this.musTimer); this.musTimer = null; this.mus = null; }

  scheduleMusic() {
    const m = this.mus, ctx = this.ctx;
    if (!m || !ctx) return;   // (muted: tone() and puff() stay silent, the clock runs on)
    const T = MUSIC[m.tune] || MUSIC.meadow, ROOTS = T.roots, TUNE = T.notes;
    while (m.t0 + m.next * m.spb / 2 < ctx.currentTime + 0.2) {
      const n = m.next++, delay = Math.max(0, m.t0 + n * m.spb / 2 - ctx.currentTime);
      const beat = n / 2, bar = Math.floor(beat / 4) % 4, root = ROOTS[bar];
      if (n % 2 === 0) {
        this.tone(140, 0.16, { type: 'sine', vol: 0.32, slide: 0.3, delay });                 // kick
        this.tone(65.41 * Math.pow(2, root / 12), m.spb * 0.9, { type: 'triangle', vol: 0.16, delay });   // bass
      } else {
        this.puff(0.05, { freq: 7000, vol: 0.06, q: 0.8, sweep: 0.9, delay });                // hat
      }
      if (beat % 4 === 2) this.puff(0.12, { freq: 1800, vol: 0.1, q: 0.6, sweep: 0.5, delay }); // clap
      const step = TUNE[n % 16] + (bar === 2 ? -2 : 0);
      if (T.voice === 'pluck') {
        if (n % 4 !== 3) {
          const f = 523.25 * Math.pow(2, step / 12);
          this.tone(f, m.spb * 0.25, { type: 'square', vol: 0.025, delay });                       // candy pluck
          this.tone(f * 2, m.spb * 0.2, { type: 'sine', vol: 0.03, delay: delay + 0.01 });
        }
      } else if (T.voice === 'flute') {
        if (n % 2 === 0 || n % 8 === 5) {
          const f = 392 * Math.pow(2, step / 12);
          this.tone(f, m.spb * 0.8, { type: 'sine', vol: 0.06, delay });                           // soft wooden flute
          this.tone(f * 1.5, m.spb * 0.6, { type: 'sine', vol: 0.012, delay });
        }
      } else if (T.voice === 'bell') {
        if (n % 4 !== 3) {
          const f = 440 * Math.pow(2, (step + 3) / 12);
          this.tone(f, m.spb * 0.6, { type: 'sine', vol: 0.06, delay });                          // bell
          this.tone(f * 2, m.spb * 0.3, { type: 'sine', vol: 0.015, delay });
          this.tone(f, m.spb * 0.5, { type: 'sine', vol: 0.02, delay: delay + m.spb * 0.75 });     // echo
        }
      } else if (n % 4 !== 3) this.tone(this.note(Math.max(0, step / 2 | 0) + 5, 5) * Math.pow(2, (root % 12 === 9 ? -3 : 0) / 12), m.spb * 0.45,
        { type: 'triangle', vol: 0.05, delay });
    }
  }

  play(name, arg = {}) {
    switch (name) {
      case 'jump': this.tone(420, 0.16, { type: 'triangle', vol: 0.18, slide: 1.9 }); break;
      case 'flap': this.puff(0.22, { freq: 700, vol: 0.2, q: 0.6, sweep: 1.8 }); this.tone(760, 0.1, { type: 'triangle', vol: 0.06, slide: 1.4 }); break;   // a soft whoosh
      case 'wallkick': this.tone(500, 0.12, { type: 'square', vol: 0.07, slide: 1.5 }); this.puff(0.08, { freq: 900, vol: 0.15 }); break;
      case 'land': this.puff(0.12, { freq: 380, vol: Math.min(0.3, 0.06 + (arg.speed || 0) * 0.015), sweep: 0.4 }); break;
      case 'refill':
        [0, 2, 4].forEach((s, i) => this.tone(this.note(s + 5, 5), 0.18, { vol: 0.09, delay: i * 0.05 })); break;
      case 'spring': this.tone(220, 0.35, { type: 'sine', vol: 0.3, slide: 3.2 }); break;
      case 'checkpoint':
        [0, 2, 4, 7].forEach((s, i) => this.tone(this.note(s, 5), 0.3, { type: 'triangle', vol: 0.12, delay: i * 0.08 })); break;
      case 'poof': this.puff(0.3, { freq: 1800, vol: 0.2, sweep: 0.3 }); this.tone(700, 0.25, { vol: 0.08, slide: 0.5 }); break;
      case 'respawn': [4, 2, 0].forEach((s, i) => this.tone(this.note(s + 5, 5), 0.12, { vol: 0.07, delay: i * 0.04 })); break;
      case 'gateRight':
        // cheerful major chord, then a sparkle run
        [0, 4, 7].forEach((s) => this.tone(261.63 * Math.pow(2, (s + 12) / 12), 0.6, { type: 'triangle', vol: 0.1 }));
        [0, 2, 4, 5, 7].forEach((s, i) => this.tone(this.note(s + 5, 5), 0.2, { vol: 0.07, delay: 0.12 + i * 0.06 })); break;
      case 'zap': this.puff(0.4, { freq: 2400, vol: 0.16, q: 0.4, sweep: 0.15 }); this.tone(110, 0.35, { type: 'square', vol: 0.05, slide: 0.5 }); break;   // (Storm's Eye: a soft crackle, not too loud)
      case 'pop': this.tone(520, 0.12, { type: 'sine', vol: 0.12, slide: 0.6 }); this.puff(0.08, { freq: 1200, vol: 0.08 }); break;
      case 'whee': this.tone(330, 0.5, { type: 'sine', vol: 0.12, slide: 2 }); this.tone(495, 0.5, { type: 'sine', vol: 0.06, slide: 2, delay: 0.05 }); break;
      case 'railOn': this.tone(660, 0.18, { type: 'triangle', vol: 0.1, slide: 1.5 }); this.puff(0.2, { freq: 4000, vol: 0.08, q: 1.2 }); break;
      case 'grind': this.puff(0.09, { freq: 3200 + Math.random() * 800, vol: 0.035, q: 2, sweep: 0.8 }); break;
      case 'click': this.tone(660, 0.05, { type: 'triangle', vol: 0.1 }); break;
      case 'gem': {
        // gems picked up in a quick row climb the scale
        const n = this.note(5 + Math.min(9, arg.combo || 0), 5);
        this.tone(n, 0.12, { type: 'triangle', vol: 0.08 }); this.tone(n * 2, 0.1, { vol: 0.03, delay: 0.03 }); break;
      }
      case 'apple':
        [0, 2, 4, 7, 9, 10].forEach((s, i) => this.tone(this.note(s + 5, 5), 0.22, { type: 'triangle', vol: 0.09, delay: i * 0.05 })); break;
      case 'moon':
        [0, 4, 7, 12].forEach((s, i) => this.tone(392 * Math.pow(2, s / 12), 0.8, { vol: 0.07, delay: i * 0.12 }));
        this.puff(0.8, { freq: 5000, vol: 0.05, q: 2, sweep: 0.6 }); break;
      case 'stomp': this.tone(300, 0.14, { type: 'triangle', vol: 0.16, slide: 2.4 }); this.tone(this.note(7, 5), 0.2, { vol: 0.06, delay: 0.08 }); break;
      case 'bounce': this.tone(180, 0.3, { type: 'sine', vol: 0.22, slide: arg.high ? 4 : 2.8 }); this.puff(0.1, { freq: 700, vol: 0.08 }); break;
      case 'crumble': this.puff(0.25, { freq: 500, vol: 0.12, q: 0.8, sweep: 0.5 }); break;
      case 'shatter':
        this.puff(0.35, { freq: 5200, vol: 0.18, q: 1.5, sweep: 0.4 });
        [9, 7, 4, 2].forEach((s, i) => this.tone(this.note(s + 5, 6), 0.15, { vol: 0.05, delay: i * 0.03 })); break;
      case 'fanfare':
        [[0, 0], [4, 0.14], [7, 0.28], [12, 0.42]].forEach(([s, d]) => this.tone(261.63 * Math.pow(2, (s + 12) / 12), 0.3, { type: 'triangle', vol: 0.11, delay: d }));
        [0, 4, 7, 12].forEach((s) => this.tone(261.63 * Math.pow(2, (s + 12) / 12), 1.1, { type: 'triangle', vol: 0.07, delay: 0.6 }));
        [0, 2, 4, 5, 7, 9].forEach((s, i) => this.tone(this.note(s + 10, 5), 0.18, { vol: 0.05, delay: 0.75 + i * 0.06 })); break;
    }
  }
}

// Rhythm-run tunes: chord roots per bar (semitones from C), a 16-step melody
// (semitones), and the voice that plays it.
const MUSIC = {
  meadow: { roots: [0, 7, 9, 5], notes: [0, 2, 4, 2, 7, 4, 2, 4, 9, 7, 4, 7, 5, 4, 2, 0], voice: 'tri' },
  cave: { roots: [9, 5, 7, 4], notes: [4, 0, 2, 4, 7, 4, 2, 0, 9, 7, 4, 2, 4, 2, 0, -3], voice: 'bell' },
  candy: { roots: [0, 9, 5, 7], notes: [7, 4, 7, 9, 12, 9, 7, 4, 5, 9, 12, 9, 7, 4, 2, 4], voice: 'pluck' },
  woods: { roots: [2, 10, 5, 0], notes: [2, 5, 9, 7, 5, 2, 0, 2, 5, 7, 9, 12, 10, 9, 7, 5], voice: 'flute' },
  castle: { roots: [0, 5, 7, 0], notes: [0, 4, 7, 12, 11, 7, 4, 7, 9, 5, 9, 12, 11, 7, 2, 7], voice: 'bell' },
  heart: { roots: [0, 5, 7, 5], notes: [12, 16, 19, 24, 19, 16, 14, 17, 21, 17, 12, 16, 19, 21, 24, 19], voice: 'bell' },
  storm: { roots: [0, 3, 5, 7], notes: [12, 15, 19, 15, 17, 14, 10, 14, 12, 15, 19, 22, 19, 17, 15, 14], voice: 'bell' },
  starlight: { roots: [0, 9, 4, 7], notes: [24, 19, 16, 19, 21, 16, 12, 16, 19, 23, 26, 23, 19, 16, 14, 16], voice: 'bell' },
  toybox: { roots: [0, 7, 5, 7], notes: [12, 14, 16, 19, 16, 14, 12, 7, 12, 14, 16, 12, 14, 11, 7, 11], voice: 'bell' },
  dream: { roots: [0, 5, 9, 7], notes: [12, 16, 19, 24, 19, 16, 12, 7, 9, 12, 16, 12, 9, 5, 7, 4], voice: 'bell' },
  lake: { roots: [0, 9, 5, 7], notes: [19, 16, 12, 16, 19, 24, 23, 19, 17, 21, 24, 21, 19, 16, 14, 12], voice: 'bell' },
  manor: { roots: [9, 5, 7, 4], notes: [21, 19, 16, 19, 21, 24, 21, 19, 17, 16, 12, 16, 17, 19, 16, 12], voice: 'bell' },
  ember: { roots: [0, 3, 5, 7], notes: [12, 15, 17, 19, 17, 15, 12, 10, 12, 15, 19, 22, 19, 17, 15, 12], voice: 'pluck' },
  desert: { roots: [4, 0, 5, 7], notes: [16, 15, 12, 11, 12, 15, 16, 19, 16, 15, 12, 15, 11, 12, 15, 12], voice: 'pluck' },
  marsh: { roots: [2, 7, 0, 5], notes: [14, 12, 9, 7, 9, 12, 14, 16, 14, 12, 9, 12, 7, 9, 12, 9], voice: 'pluck' },
  moon: { roots: [9, 5, 0, 7], notes: [16, 12, 9, 12, 16, 19, 16, 12, 14, 12, 9, 7, 9, 12, 14, 12], voice: 'bell' },
  tinker: { roots: [0, 5, 7, 0], notes: [0, 4, 7, 4, 0, 7, 12, 7, 5, 9, 12, 9, 7, 11, 14, 11], voice: 'pluck' },
  lagoon: { roots: [0, 9, 5, 7], notes: [7, 12, 16, 14, 12, 9, 7, 9, 12, 14, 16, 19, 16, 14, 12, 9], voice: 'pluck' },
  frost: { roots: [9, 5, 0, 7], notes: [12, 16, 19, 16, 12, 11, 12, 7, 9, 12, 16, 14, 12, 11, 9, 7], voice: 'bell' },
  clouds: { roots: [5, 0, 7, 9], notes: [12, 9, 7, 9, 12, 14, 12, 9, 7, 5, 7, 9, 7, 4, 2, 4], voice: 'flute' },
};
