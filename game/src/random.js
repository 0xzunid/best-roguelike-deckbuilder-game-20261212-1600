// random.js — a tiny seeded PRNG so every run (and every screenshot) is
// reproducible from its seed, and shuffles never use Math.random.

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  const next = () => { // mulberry32
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    weighted(pairs) { // [[value, weight], ...]
      let total = 0;
      for (const [, w] of pairs) total += w;
      let roll = next() * total;
      for (const [v, w] of pairs) { roll -= w; if (roll <= 0) return v; }
      return pairs[pairs.length - 1][0];
    },
  };
}

export function seedFromQuery(search) {
  const m = /[?&]seed=(\d+)/.exec(search || '');
  return m ? Number(m[1]) : Math.floor(Math.random() * 1e9);
}
