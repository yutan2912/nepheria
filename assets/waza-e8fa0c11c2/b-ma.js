// 試す/enshutsu/utsusu.mjs が、VFX支部の「部品_間」から作った。ここは直さない
export default (yobu) => {
function tempo(act, P) {
  const n = P.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  const at = x => { if (x <= P[0][0]) return P[0][1] + (x - P[0][0]) * d[0]; if (x >= P[n - 1][0]) return P[n - 1][1] + (x - P[n - 1][0]) * d[n - 2]; let i = 0; while (x > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], s = (x - P[i][0]) / h, s2 = s * s, s3 = s2 * s; return (2 * s3 - 3 * s2 + 1) * P[i][1] + (s3 - 2 * s2 + s) * h * m[i] + (3 * s2 - 2 * s3) * P[i + 1][1] + (s3 - s2) * h * m[i + 1]; };
  const real = y => { let a = P[0][0] - 1, b = P[n - 1][0] + 3; for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (at(c) < y) a = c; else b = c; } return (a + b) / 2; };
  return s => { const w = Object.create(s); w.real = real; w.particles = (c, seed, make, o) => s.particles(c, seed, (r, i) => { const f = make(r, i); return t => f(at(t)); }, o); w.tick = f => s.tick((t, raw) => f(at(t), raw)); w.before = f => s.before((t, R) => f(at(t), R)); const step = act(w); return t => step(at(t)); };
}

return { tempo };
};
