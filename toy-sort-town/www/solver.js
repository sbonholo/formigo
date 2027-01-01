/* The rules of the puzzle, with no drawing: used by the game (hints, "no moves left") and by tools/make-levels.mjs.
   A jar is an array of toy numbers, bottom first. A move takes every matching toy from the top of one jar
   to another jar that is empty or ends in the same toy, as many as fit. */
(function (root) {
  'use strict';
  var CAP = 4;
  function full(j) { return j.length === CAP && j[0] === j[1] && j[0] === j[2] && j[0] === j[3]; }
  function done(s) { return s.every(function (j) { return !j.length || full(j); }); }
  function run(j) { var n = j.length, t = j[n - 1], c = 0; while (c < n && j[n - 1 - c] === t) c++; return c; }
  function fits(s, a, b) {
    var A = s[a], B = s[b]; if (a === b || !A.length || full(A) || B.length >= CAP) return 0;
    if (B.length && B[B.length - 1] !== A[A.length - 1]) return 0;
    return Math.min(run(A), CAP - B.length);
  }
  /* moves worth trying: never lifts a whole one-toy jar into an empty one, and uses only the first empty jar */
  function moves(s) {
    var out = [], a, b, n, e;
    for (a = 0; a < s.length; a++) for (b = 0, e = false; b < s.length; b++) {
      if (!(n = fits(s, a, b))) continue;
      if (!s[b].length) { if (e || run(s[a]) === s[a].length) continue; e = true; }
      out.push([a, b, n]);
    }
    return out;
  }
  function apply(s, m) { var o = s.slice(); o[m[0]] = s[m[0]].slice(0, s[m[0]].length - m[2]); o[m[1]] = s[m[1]].concat(s[m[0]].slice(-m[2])); return o; }
  function left(s) { /* never more than the moves still needed */
    var h = 0, bot = {}; s.forEach(function (j) { if (!j.length) return; for (var i = 1; i < j.length; i++) if (j[i] !== j[i - 1]) h++; bot[j[0]] = (bot[j[0]] || 0) + 1; });
    for (var t in bot) h += bot[t] - 1; return h;
  }
  function key(s) { return s.map(function (j) { return j.join(''); }).sort().join('|'); }
  /* weight 1 finds the shortest way, a bigger weight finds a good way fast.
     Returns {path} when solved, {stuck: true} when nothing leads to the end, {} when it gave up. */
  function solve(start, weight, budget) {
    var bins = [], seen = new Map(), n = 0, low = 0, count = 1, h0 = left(start), cur, f, m, s, h, k, i, list;
    function put(node, f) { f = Math.round(f * 2); (bins[f] || (bins[f] = [])).push(node); if (f < low) low = f; }
    put({ s: start, g: 0, h: h0, up: null, m: null }, h0 * weight); seen.set(key(start), 0);
    while (count) {
      while (!bins[low] || !bins[low].length) low++;
      cur = bins[low].pop(); count--; if (seen.get(key(cur.s)) < cur.g) continue;
      if (cur.h === 0 && done(cur.s)) { var p = []; while (cur.up) { p.unshift(cur.m); cur = cur.up; } return { path: p, n: n }; }
      if (++n > budget) return {};
      list = moves(cur.s);
      for (i = 0; i < list.length; i++) {
        m = list[i]; s = apply(cur.s, m); k = key(s); if (seen.has(k) && seen.get(k) <= cur.g + 1) continue;
        seen.set(k, cur.g + 1); h = left(s); put({ s: s, g: cur.g + 1, h: h, up: cur, m: m }, cur.g + 1 + h * weight); count++;
      }
    }
    return { stuck: true, n: n };
  }
  root.ToyRules = { CAP: CAP, full: full, done: done, run: run, fits: fits, moves: moves, apply: apply, solve: solve };
})(typeof window === 'undefined' ? globalThis : window);
