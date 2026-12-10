// Synthesized sound effects (handover §12). No files needed.
// iOS only allows audio after a tap, so unlock() is called from the first tap.

const PENTA = [0, 2, 4, 7, 9];   // pentatonic: random notes always sound nice

export class Sfx {
  constructor() { this.ctx = null; this.muted = false; this.volume = 0.6; }

  unlock() {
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
    if (this.ctx.state === 'suspended') this.ctx.resume();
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

  play(name, arg = {}) {
    switch (name) {
      case 'jump': this.tone(420, 0.16, { type: 'triangle', vol: 0.18, slide: 1.9 }); break;
      case 'doublejump': this.tone(620, 0.14, { type: 'triangle', vol: 0.16, slide: 1.6 }); this.puff(0.15, { freq: 1600, vol: 0.12 }); break;
      case 'wallkick': this.tone(500, 0.12, { type: 'square', vol: 0.07, slide: 1.5 }); this.puff(0.08, { freq: 900, vol: 0.15 }); break;
      case 'land': this.puff(0.12, { freq: 380, vol: Math.min(0.3, 0.06 + (arg.speed || 0) * 0.015), sweep: 0.4 }); break;
      case 'dash': this.puff(0.25, { freq: 2600, vol: 0.22, q: 0.7, sweep: 0.25 }); this.tone(880, 0.12, { vol: 0.05, slide: 1.5 }); break;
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
      case 'pop': this.tone(520, 0.12, { type: 'sine', vol: 0.12, slide: 0.6 }); this.puff(0.08, { freq: 1200, vol: 0.08 }); break;
      case 'whee': this.tone(330, 0.5, { type: 'sine', vol: 0.12, slide: 2 }); this.tone(495, 0.5, { type: 'sine', vol: 0.06, slide: 2, delay: 0.05 }); break;
      case 'click': this.tone(660, 0.05, { type: 'triangle', vol: 0.1 }); break;
    }
  }
}
