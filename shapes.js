// Symbol library: every shape returns path data centred in a 100x100 box.
const SHAPES = (() => {
  const n = v => +v.toFixed(2);
  const polar = (r, deg) => [r * Math.sin(deg * Math.PI / 180), -r * Math.cos(deg * Math.PI / 180)];

  // Normalises winding so overlapping parts merge and holes stay open under nonzero fill.
  const poly = (pts, hole = false) => {
    const area = pts.reduce((s, p, i) => {
      const q = pts[(i + 1) % pts.length];
      return s + p[0] * q[1] - q[0] * p[1];
    }, 0);
    if ((area > 0) === hole) pts = [...pts].reverse();
    return 'M' + pts.map(p => `${n(p[0])} ${n(p[1])}`).join('L') + 'Z';
  };
  const circle = (r, hole) => poly(Array.from({ length: 120 }, (_, i) => polar(r, i * 3)), hole);
  const star = (points, inner) => poly(Array.from({ length: points * 2 }, (_, i) =>
    polar(i % 2 ? 50 * inner : 50, i * 180 / points)));

  const leaf = ([x, y], dir, len, width) => {
    const [dx, dy] = polar(1, dir), side = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      side.push([t * len, Math.sin(Math.PI * Math.pow(t, 0.8)) * width / 2]);
    }
    const at = (l, w) => [x + dx * l - dy * w, y + dy * l + dx * w];
    return poly([...side.map(([l, w]) => at(l, w)), ...side.reverse().map(([l, w]) => at(l, -w))]);
  };
  // Two mirrored branches growing from the bottom centre.
  const wreath = (r, count, step, tilt, len, width) => {
    let d = '';
    for (const s of [1, -1]) {
      const pos = a => polar(r, s * (180 - a));
      for (let i = 0; i < count; i++) {
        const a = 12 + i * step, dir = s * (180 - a) - s * 90;
        d += leaf(pos(a), dir + tilt, len, width) + leaf(pos(a), dir - tilt, len, width);
      }
      d += leaf(pos(12 + count * step), s * (180 - 12 - count * step) - s * 90, len, width);
      const end = 14 + count * step, arc = [];
      for (let a = -6; a <= end; a += 4) arc.push(a);
      d += poly([...arc.map(a => polar(r + 0.8, s * (180 - a))),
        ...arc.reverse().map(a => polar(r - 0.8, s * (180 - a)))]);
    }
    return d;
  };
  const gear = () => {
    const pts = [];
    for (let i = 0; i < 12; i++) {
      const a = i * 30;
      pts.push(polar(40, a - 9), polar(50, a - 6), polar(50, a + 6), polar(40, a + 9), polar(40, a + 15));
    }
    return poly(pts) + circle(26, true);
  };
  const sun = () => circle(25) + Array.from({ length: 16 }, (_, i) =>
    poly([polar(29, i * 22.5 - 8), polar(i % 2 ? 42 : 50, i * 22.5), polar(29, i * 22.5 + 8)])).join('');

  return {
    emblem: { name: 'Edina amblemi', d: () => EMBLEM_PATH },
    star: { name: 'Yıldız', d: l => star(l.points, l.inner / 100) },
    crescent: { name: 'Hilal', d: () => 'M43.5 -24.6A50 50 0 1 0 43.5 24.6A40 40 0 1 1 43.5 -24.6Z' },
    sun: { name: 'Güneş', d: sun },
    gear: { name: 'Çark', d: gear },
    laurel: { name: 'Defne', d: () => wreath(40, 9, 15, 30, 14, 5.5) },
    wheat: { name: 'Başak', d: () => wreath(42, 14, 9.5, 24, 10, 4.6) },
    lys: { name: 'Zambak', d: () => 'M0 -50C16 -32 18 -18 6 6H-6C-18 -18 -16 -32 0 -50Z' +
      'M9 6C10 -14 22 -28 35 -25C49 -21 49 -2 36 4C40 -6 36 -13 29 -11C21 -8 19 -1 19 6Z' +
      'M-9 6C-10 -14 -22 -28 -35 -25C-49 -21 -49 -2 -36 4C-40 -6 -36 -13 -29 -11C-21 -8 -19 -1 -19 6Z' +
      'M-24 9H24V17H-24ZM-5 20H5C6 32 4 40 0 50C-4 40 -6 32 -5 20Z' +
      'M9 20H19C20 28 26 32 34 29C30 40 14 38 9 20ZM-9 20H-19C-20 28 -26 32 -34 29C-30 40 -14 38 -9 20Z' },
    torch: { name: 'Meşale', d: () => 'M0 -50C4 -36 18 -32 14 -16C12 -6 6 -4 0 -4C-8 -4 -15 -9 -13 -20C-12 -28 -4 -32 0 -50Z' +
      'M-18 0H18L12 12H-12ZM-8 15H8L3 50H-3Z' },
    book: { name: 'Kitap', d: () => 'M2 -22C14 -32 32 -32 48 -26V24C32 18 14 18 2 28ZM-2 -22C-14 -32 -32 -32 -48 -26V24C-32 18 -14 18 -2 28Z' },
    disc: { name: 'Daire', d: () => circle(50) },
    ring: { name: 'Halka', d: () => circle(50) + circle(42, true) },
    diamond: { name: 'Baklava', d: () => 'M0 -50L50 0L0 50L-50 0Z' }
  };
})();
