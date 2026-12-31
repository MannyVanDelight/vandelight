// Times-tables engine for Rainbow Gates (handover §7).
//
// - Facts are a × b with a, b in 1–12. 7×6 and 6×7 share one progress record
//   (key "6x7"), but either order can be shown.
// - Only facts from the active tables are asked (default: all of 1–12).
// - Facts are picked at random from every active table (no easy-to-hard order):
//   facts not yet mastered come up three times as often as mastered ones, and
//   the last 6 facts asked are skipped so nothing repeats too soon.
// - A wrong answer comes back within the next 3 questions.
// - Leitner boxes 0–4 are still kept for the parent screen's progress map.
// - Mastered = right first try, within 6 s, in 3 different sessions in a row.

import { load, save } from '../save.js';

const WORKING_SET = 4;
const MASTER_MS = 6000;
const SESSION_GAP = { 3: 2, 4: 4 };
const KNOWN_MS = 4000;
export const ALL_TABLES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
// How hard each table feels (lower = easier); a fact is as hard as its harder table.
const RANK = {};
[1, 10, 2, 5, 11, 3, 4, 9, 6, 8, 7, 12].forEach((t, i) => (RANK[t] = i));

export const keyOf = (a, b) => `${Math.min(a, b)}x${Math.max(a, b)}`;
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

export class MathEngine {
  constructor() {
    this.data = load('math', { facts: {}, session: 0, gates: 0, day: '', practised: [], mastered: [], tricky: [] });
    this.tables = [...ALL_TABLES];
    this.last = null;
    this.recent = [];
  }

  persist() { save('math', this.data); }

  setTables(t) { this.tables = t.length ? [...t].sort((a, b) => a - b) : [...ALL_TABLES]; }

  // Call once when a Rainbow Gates run starts.
  startSession() {
    this.data.session++;
    if (this.data.day !== today()) {
      this.data.day = today(); this.data.practised = []; this.data.mastered = []; this.data.tricky = [];
    }
    this.persist();
  }

  fact(k) {
    return this.data.facts[k] ||= {
      box: 0, attempts: 0, firstTry: 0, wrongs: 0, streak: 0, streakSession: -1,
      lastSession: -1, lastGate: -99, wrongGate: null, avgMs: 0, mastered: false, seen: false,
    };
  }

  // Every fact the active tables contain, easiest first.
  pool() {
    const keys = new Map();
    for (const t of this.tables) for (let n = 1; n <= 12; n++) keys.set(keyOf(t, n), [t, n]);
    return [...keys.entries()]
      .map(([k, [a, b]]) => ({ k, a, b, p: a * b, r: Math.max(RANK[a], RANK[b]) }))
      .sort((x, y) => x.r - y.r || x.p - y.p || x.k.localeCompare(y.k));
  }

  status(k) {
    const f = this.data.facts[k];
    if (!f || !f.seen) return 'new';
    if (f.mastered) return 'mastered';
    if (f.wrongs > 0 && f.box <= 1) return 'shaky';
    return 'learning';
  }

  learningSet(pool) {
    const set = pool.filter(x => { const f = this.data.facts[x.k]; return f && f.seen && !f.mastered && f.box <= 2; });
    for (const x of pool) {
      if (set.length >= WORKING_SET) break;
      const f = this.data.facts[x.k];
      if (!f || !f.seen) set.push(x);
    }
    return set;
  }

  due(pool) {
    const d = this.data;
    return pool.filter(x => {
      const f = d.facts[x.k];
      if (!f || !f.seen || f.mastered) return false;
      if (f.box <= 2) return f.box === 1 && d.gates - f.lastGate >= 3;
      return d.session - f.lastSession >= (SESSION_GAP[f.box] || 1);
    });
  }

  // Pick the next fact. Returns { a, b, answer, options[3], k }.
  next(opts = {}) {
    const pool = this.pool();
    const d = this.data;
    const notLast = (list) => (list.length > 1 ? list.filter(x => x.k !== this.last) : list);
    const pick = (list) => list[(Math.random() * list.length) | 0];

    // Wrong answers come back within the next 3 gates.
    const retry = pool.filter(x => {
      const f = d.facts[x.k];
      return f && f.wrongGate !== null && d.gates - f.wrongGate >= 1;
    });
    let choice;
    if (retry.length) {
      retry.sort((x, y) => d.facts[x.k].wrongGate - d.facts[y.k].wrongGate);
      const r = retry[0];
      if (d.gates - d.facts[r.k].wrongGate >= 2 || Math.random() < 0.6) choice = r;
    }
    if (!choice) {
      // Random from every active table; mastered facts less often; nothing from the last few questions
      let cand = pool.filter(x => !this.recent.includes(x.k));
      if (!cand.length) cand = notLast(pool);
      const w = cand.map(x => (this.data.facts[x.k]?.mastered ? 1 : 3));
      let r = Math.random() * w.reduce((s, v) => s + v, 0);
      choice = cand[cand.length - 1];
      for (let i = 0; i < cand.length; i++) { r -= w[i]; if (r < 0) { choice = cand[i]; break; } }
    }
    this.last = choice.k;
    this.recent.push(choice.k); if (this.recent.length > 6) this.recent.shift();
    // Show either order: 7 × 6 or 6 × 7.
    const [a, b] = Math.random() < 0.5 ? [choice.a, choice.b] : [choice.b, choice.a];
    const answer = a * b;
    // Finale gates (World 20): half the time, ask for the missing number instead: 7 × ? = 56
    if (opts.mix && Math.random() < 0.5) return { k: choice.k, a, b, answer: b, product: answer, missing: true, options: shuffle([b, ...missingDistractors(a, b)]) };
    return { k: choice.k, a, b, answer, options: shuffle([answer, ...distractors(a, b)]) };
  }

  // Called once per gate, with whether the very first bubble was right.
  record(k, firstTry, ms) {
    const d = this.data, f = this.fact(k);
    const isNew = !f.seen;
    f.seen = true; f.attempts++;
    d.gates++;
    if (firstTry) {
      f.firstTry++;
      f.box = isNew && ms <= KNOWN_MS ? 3 : Math.min(4, f.box + 1);
      f.wrongGate = null;
      if (ms <= MASTER_MS && f.streakSession !== d.session) {
        f.streak = f.streakSession === d.session - 1 || f.streak === 0 ? f.streak + 1 : 1;
        f.streakSession = d.session;
        if (f.streak >= 3 && !f.mastered) { f.mastered = true; if (!d.mastered.includes(k)) d.mastered.push(k); }
      }
    } else {
      f.wrongs++; f.box = 0; f.streak = 0; f.mastered = false;
      f.wrongGate = d.gates;
      if (!d.tricky.includes(k)) d.tricky.push(k);
    }
    f.avgMs = f.avgMs ? Math.round(f.avgMs * 0.7 + ms * 0.3) : Math.round(ms);
    f.lastSession = d.session; f.lastGate = d.gates;
    if (!d.practised.includes(k)) d.practised.push(k);
    this.persist();
  }

  reset() {
    this.data = { facts: {}, session: 1, gates: 0, day: today(), practised: [], mastered: [], tricky: [] };
    this.persist();
  }
}

// Near-miss wrong answers: neighbouring multiples, swapped digits, the next
// table over. Never the answer, never repeated, never below 1.
export function distractors(a, b) {
  const ans = a * b;
  const near = [a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b];
  const swapped = ans >= 10 ? Number(String(ans).split('').reverse().join('')) : null;
  const pool = shuffle(near);
  if (swapped && swapped !== ans && swapped > 0 && Math.random() < 0.5) pool.unshift(swapped);
  pool.push(ans + a, ans - b, ans + 1, ans + 2);
  const out = [];
  for (const v of pool) {
    if (v > 0 && v !== ans && !out.includes(v)) out.push(v);
    if (out.length === 2) break;
  }
  return out;
}

// Wrong answers for a missing-number question: neighbouring numbers 1–12.
export function missingDistractors(a, b) {
  const out = [];
  for (const v of shuffle([b + 1, b - 1, b + 2, b - 2, a])) {
    if (v >= 1 && v <= 12 && v !== b && !out.includes(v)) out.push(v);
    if (out.length === 2) break;
  }
  return out;
}

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
