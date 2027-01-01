// Plays every puzzle in www/levels.js to the end with the game's own hints, and checks that each holds four of each toy.
import '../www/solver.js'; import fs from 'fs'; const R = globalThis.ToyRules; globalThis.window = globalThis; (0, eval)(fs.readFileSync(new URL('../www/levels.js', import.meta.url), 'utf8'));
let bad = 0, slow = 0, slack = 0; globalThis.TOY_LEVELS.forEach((row, i) => {
  const [a, b] = row.split(':'), s = a.split(' ').map((j) => [...j].map(Number)), best = parseInt(b, 10), count = {}; s.flat().forEach((t) => { count[t] = (count[t] || 0) + 1; }); s.push([]); if (s.length > 3) s.push([]);
  const t0 = performance.now(), h = R.solve(s, 3, 20000), ms = performance.now() - t0; slow = Math.max(slow, ms); let t = s; if (h.path) { h.path.forEach((m) => { if (R.fits(t, m[0], m[1]) !== m[2]) bad++; t = R.apply(t, m); }); slack = Math.max(slack, h.path.length / best); }
  if (!h.path || !R.done(t) || h.path.length < best || Object.values(count).some((c) => c !== 4) || s.length - Object.keys(count).length !== (s.length > 3 ? 2 : 1)) { bad++; console.log('PROBLEM level', i + 1, row); }
});
console.log(globalThis.TOY_LEVELS.length, 'levels,', bad, 'problems, slowest hint', slow.toFixed(1), 'ms, longest hinted way', slack.toFixed(2), 'x best'); process.exit(bad ? 1 : 0);
