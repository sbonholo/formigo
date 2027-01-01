// Writes www/levels.js: 120 puzzles picked out of thousands so that each step is a little harder than the last.
//   node tools/make-levels.mjs            (under a minute, uses all processor cores)
// Every puzzle is solved here with the fewest moves ("best"), so none can be impossible.
import fs from 'fs'; import { Worker, isMainThread, parentPort, workerData } from 'worker_threads'; import os from 'os';
import '../www/solver.js'; const R = globalThis.ToyRules;
const rng = (seed) => { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const shuffle = (a, r) => { for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
function make(kinds, seed) { // null when it starts half solved or has no answer
  const r = rng(seed), all = shuffle(Array.from({ length: kinds * 4 }, (_, i) => i >> 2), r), s = []; for (let i = 0; i < kinds; i++) s.push(all.slice(i * 4, i * 4 + 4));
  if (s.some(R.full)) return null; s.push([]); if (kinds > 2) s.push([]);
  let a = R.solve(s, 1, 60000); if (!a.path) a = R.solve(s, 1.5, 60000); if (!a.path) return null;
  let win = 0; const N = 120; // a player who never thinks ahead and never takes a move back
  for (let k = 0; k < N; k++) { let t = s; for (let i = 0; i < 90; i++) { if (R.done(t)) { win++; break; } let m = R.moves(t); if (!m.length) break; const p = m.filter((x) => t[x[1]].length); if (p.length && r() < 0.85) m = p; t = R.apply(t, m[(r() * m.length) | 0]); } }
  return { s: s.slice(0, kinds), best: a.path.length, luck: win / N, hard: -Math.log(win / N + 0.004) + a.path.length * 0.09 };
}
if (!isMainThread) { const { kinds, from, to } = workerData, out = []; for (let i = from; i < to; i++) { const x = make(kinds, kinds * 100003 + i); if (x) out.push(x); } parentPort.postMessage(out); }
else {
  const pool = {}, want = { 2: 40, 3: 200, 4: 400, 5: 800, 6: 1200, 7: 1600, 8: 2000, 9: 3200 }, jobs = [];
  for (const k in want) for (let i = 0; i < want[k]; i += 40) jobs.push({ kinds: +k, from: i, to: i + 40 });
  await Promise.all(Array.from({ length: os.cpus().length }, async () => { while (jobs.length) { const j = jobs.pop(); (pool[j.kinds] ||= []).push(...await new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: j }); w.on('message', ok); w.on('error', no); })); } }));
  for (const k in pool) pool[k].sort((a, b) => a.hard - b.hard);
  // which toys and how deep into the sorted list: a slow climb, an easier one every fifth level, wrapped toys every fourth from 12
  const BAND = [[1, 1, 2], [2, 3, 3], [4, 6, 4], [7, 10, 5], [11, 15, 6], [16, 21, 7], [22, 29, 8], [30, 120, 9]], rows = [], report = [], used = new Set(), r = rng(2027); let last = [];
  for (let lv = 1; lv <= 120; lv++) {
    const bi = BAND.findIndex((b) => lv <= b[1]), [from, to, K] = BAND[bi], gift = lv >= 12 && lv % 4 === 0, rest = lv > 10 && lv % 5 === 1, u = to > from ? (lv - from) / (to - from) : 0;
    const k = rest || (gift && lv < 50) ? K - 1 : K, q = lv === 1 ? 0 : rest ? 0.25 : gift ? 0.3 + 0.4 * u : K === 9 ? 0.25 + 0.74 * u : 0.15 + 0.77 * u, list = pool[k];
    let i = Math.round(q * (list.length - 1)), d = 0; while (used.has(list[i])) { d = d > 0 ? -d : -d + 1; const n = Math.round(q * (list.length - 1)) + d; if (list[n]) i = n; } const x = list[i]; used.add(x);
    let toys; do toys = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8], r).slice(0, k); while (k < 7 && toys.every((t) => last.includes(t))); last = toys;
    rows.push(`'${x.s.map((j) => j.map((t) => toys[t]).join('')).join(' ')}:${x.best}${gift ? 'g' : ''}'`); report.push([lv, k, x.best, Math.round(x.luck * 100) + '%', x.hard.toFixed(1), gift ? 'wrapped' : rest ? 'easier' : ''].join('\t'));
  }
  fs.writeFileSync(new URL('../www/levels.js', import.meta.url), `/* Made by tools/make-levels.mjs, don't edit by hand. Each row: the jars (toy numbers, bottom first), the fewest moves, g = wrapped toys. */\nwindow.TOY_LEVELS = [\n${rows.join(',\n')}\n];\n`);
  console.log('level\ttoys\tbest\tluck\thard\n' + report.join('\n')); for (const k in pool) console.log(k, 'toys:', pool[k].length, 'of', want[k], 'usable');
}
