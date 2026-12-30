const PURPLE = '#5B227E', WHITE = '#FFFFFF', GOLD = '#F4B82E', RED = '#C8202F', INK = '#17131C',
  GREEN = '#1F7A4D', BLUE = '#1F4E9E', SKY = '#7FB8DC', DEEP = '#3D1458', LILAC = '#B79AD0';
const PALETTE = [PURPLE, DEEP, LILAC, WHITE, GOLD, RED, GREEN, BLUE, SKY, INK];
const H = 1000;
const RATIOS = { '2:3': 1.5, '1:2': 2, '3:5': 5 / 3, '5:8': 1.6, '10:19': 1.9, '1:1': 1, iphone: 1320 / 2868,
  '16:9': 16 / 9, '16:10': 1.6, '21:9': 43 / 18, '32:9': 32 / 9 };
const DESKTOP_SIZES = {
  '16:9': [[1920, 1080, 'Full HD · 1920 × 1080'], [2560, 1440, 'QHD · 2560 × 1440'], [3840, 2160, '4K · 3840 × 2160'], [1366, 768, 'Dizüstü · 1366 × 768']],
  '16:10': [[1920, 1200, '1920 × 1200'], [2560, 1600, '2560 × 1600'], [2880, 1800, '2880 × 1800'], [3840, 2400, '3840 × 2400']],
  '21:9': [[3440, 1440, '3440 × 1440'], [2560, 1080, '2560 × 1080'], [3840, 1600, '3840 × 1600']],
  '32:9': [[5120, 1440, '5120 × 1440'], [3840, 1080, '3840 × 1080']]
};
// Export sizes are [width, height, label]; the first one is the default.
const FORMATS = {
  flag: { ratio: '2:3', title: 'Bayrağı indir', file: 'edina-bayrak' },
  square: { ratio: '1:1', title: 'Kare görseli indir', file: 'edina-kare',
    sizes: [[2048, 2048, '2048 × 2048'], [1080, 1080, '1080 × 1080'], [4096, 4096, '4096 × 4096']] },
  iphone: { ratio: 'iphone', title: 'Duvar kâğıdını indir', file: 'edina-iphone', sizes: [
    [1320, 2868, '16 / 17 Pro Max'], [1206, 2622, '16 Pro, 17, 17 Pro'], [1260, 2736, 'Air'],
    [1290, 2796, '14 / 15 Pro Max, 15 / 16 Plus'], [1179, 2556, '14 Pro, 15, 15 Pro, 16'],
    [1284, 2778, '12 / 13 Pro Max, 14 Plus'], [1170, 2532, '12, 13, 14'], [1242, 2688, 'XS Max, 11 Pro Max'],
    [1125, 2436, 'X, XS, 11 Pro'], [828, 1792, 'XR, 11'], [750, 1334, 'SE (2. ve 3. nesil)']] },
  desktop: { ratio: '16:9', title: 'PC duvar kâğıdını indir', file: 'edina-pc' }
};
const formatOf = s => Object.hasOwn(DESKTOP_SIZES, s.ratio) ? 'desktop' : ({ '1:1': 'square', iphone: 'iphone' })[s.ratio] || 'flag';
const $ = id => document.getElementById(id);
const clone = o => JSON.parse(JSON.stringify(o));

/* ---------- Layer schema ---------- */
// Field: [key, label, kind, default, ...range or options, visibleWhen]
const num = (key, label, def, min, max, step, when) => ({ key, label, kind: 'num', def, min, max, step, when });
const color = (key, label, def, when) => ({ key, label, kind: 'color', def, when });
const pick = (key, label, def, options, when) => ({ key, label, kind: 'pick', def, options, when });
const flag = (key, label, def, when) => ({ key, label, kind: 'flag', def, when });

const many = l => l.count > 1;
const placement = [
  num('size', 'Boyut', 30, 2, 200, 0.5),
  num('x', 'Yatay konum', 50, -20, 120, 0.1),
  num('y', 'Dikey konum', 50, -20, 120, 0.1),
  num('rot', 'Döndürme', 0, -180, 180, 1),
  flag('flip', 'Aynala', false),
  num('count', 'Adet', 1, 1, 50, 1),
  pick('arr', 'Diziliş', 'ring', { ring: 'Çember', arc: 'Yay', row: 'Sıra' }, many),
  num('radius', 'Yarıçap', 30, 2, 100, 0.5, l => many(l) && l.arr !== 'row'),
  num('span', 'Yay açısı', 120, 5, 350, 1, l => many(l) && l.arr === 'arc'),
  num('gap', 'Aralık', 15, 1, 100, 0.5, l => many(l) && l.arr === 'row'),
  flag('outward', 'Dizilişe göre dönsün', false, many)
];
const TYPES = {
  stripes: { name: 'Şeritler', fields: [
    pick('dir', 'Yön', 'h', { h: 'Yatay', v: 'Dikey' }),
    num('count', 'Şerit sayısı', 3, 2, 30, 1),
    { key: 'colors', label: 'Renk sırası', kind: 'colors', def: [PURPLE, WHITE, GOLD] }] },
  band: { name: 'Tek bant', fields: [
    pick('dir', 'Yön', 'h', { h: 'Yatay', v: 'Dikey', d1: 'Çapraz ╱', d2: 'Çapraz ╲' }),
    color('color', 'Renk', GOLD),
    num('pos', 'Konum', 85, 0, 100, 0.5, l => l.dir === 'h' || l.dir === 'v'),
    num('width', 'Kalınlık', 12, 0.5, 100, 0.5),
    num('edge', 'Kenar çizgisi', 0, 0, 20, 0.5),
    color('edgeColor', 'Kenar rengi', WHITE, l => l.edge > 0)] },
  triangle: { name: 'Gönder üçgeni', fields: [
    color('color', 'Renk', GOLD),
    num('size', 'Uzunluk', 40, 5, 100, 0.5),
    num('edge', 'Kenar çizgisi', 0, 0, 20, 0.5),
    color('edgeColor', 'Kenar rengi', WHITE, l => l.edge > 0)] },
  canton: { name: 'Kanton', fields: [
    color('color', 'Renk', WHITE),
    num('w', 'Genişlik', 40, 5, 100, 0.5),
    num('h', 'Yükseklik', 50, 5, 100, 0.5)] },
  cross: { name: 'Haç', fields: [
    color('color', 'Renk', WHITE),
    num('pos', 'Dikey kolun yeri', 36, 0, 100, 0.5),
    num('width', 'Kalınlık', 14, 1, 60, 0.5),
    num('edge', 'Kenar çizgisi', 0, 0, 20, 0.5),
    color('edgeColor', 'Kenar rengi', GOLD, l => l.edge > 0)] },
  saltire: { name: 'Çapraz haç', fields: [
    color('color', 'Renk', WHITE),
    num('width', 'Kalınlık', 14, 1, 60, 0.5),
    num('edge', 'Kenar çizgisi', 0, 0, 20, 0.5),
    color('edgeColor', 'Kenar rengi', GOLD, l => l.edge > 0)] },
  half: { name: 'Çapraz yarı', fields: [
    color('color', 'Renk', GOLD),
    pick('corner', 'Köşe', 'br', { tl: 'Sol üst', tr: 'Sağ üst', bl: 'Sol alt', br: 'Sağ alt' })] },
  rays: { name: 'Işınlar', fields: [
    color('color', 'Renk', DEEP),
    num('count', 'Işın sayısı', 12, 2, 40, 1),
    num('x', 'Merkez yatay', 50, 0, 100, 0.5),
    num('y', 'Merkez dikey', 50, 0, 100, 0.5),
    num('rot', 'Döndürme', 0, -180, 180, 1)] },
  border: { name: 'Çerçeve', fields: [
    color('color', 'Renk', GOLD),
    num('width', 'Kalınlık', 5, 0.5, 40, 0.5)] },
  symbol: { name: 'Sembol', movable: true, fields: [
    pick('shape', 'Sembol', 'emblem', Object.fromEntries(Object.entries(SHAPES).map(([k, s]) => [k, s.name]))),
    color('color', 'Renk', WHITE),
    num('points', 'Köşe sayısı', 5, 3, 24, 1, l => l.shape === 'star'),
    num('inner', 'Dolgunluk', 38.2, 10, 95, 0.1, l => l.shape === 'star'),
    num('stroke', 'Dış çizgi', 0, 0, 20, 0.5),
    color('strokeColor', 'Çizgi rengi', GOLD, l => l.stroke > 0),
    ...placement] },
  image: { name: 'Yüklenen sembol', movable: true, fields: [
    { key: 'data', kind: 'data', def: '' }, ...placement] }
};

/* ---------- State ---------- */
const isColor = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const isImage = v => typeof v === 'string' && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(v);

// Everything rendered passes through here, so imported files cannot inject markup.
function coerce(f, v) {
  if (f.kind === 'num') {
    const x = typeof v === 'string' && v.trim() ? Number(v) : v;
    if (typeof x !== 'number' || !isFinite(x)) return f.def;
    const c = Math.min(f.max, Math.max(f.min, x));
    return f.step === 1 ? Math.round(c) : +c.toFixed(2);
  }
  if (f.kind === 'color') return isColor(v) ? v : f.def;
  if (f.kind === 'pick') return Object.hasOwn(f.options, v) ? v : f.def;
  if (f.kind === 'flag') return typeof v === 'boolean' ? v : f.def;
  if (f.kind === 'colors') {
    const c = Array.isArray(v) ? v.filter(isColor).slice(0, 12) : [];
    return c.length ? c : [...f.def];
  }
  return isImage(v) ? v : '';
}
function layer(type, props = {}) {
  const l = { type, hidden: props.hidden === true };
  for (const f of TYPES[type].fields) l[f.key] = coerce(f, props[f.key]);
  return l;
}
function normalise(s) {
  if (!s || typeof s !== 'object' || !Array.isArray(s.layers)) throw new Error('invalid flag');
  return {
    ratio: Object.hasOwn(RATIOS, s.ratio) ? s.ratio : '2:3',
    style: Object.hasOwn(STYLES, s.style) ? s.style : 'flat',
    base: isColor(s.base) ? s.base : PURPLE,
    layers: s.layers.filter(l => l && Object.hasOwn(TYPES, l.type)).slice(0, 200).map(l => layer(l.type, l))
  };
}
const make = (base, layers = [], ratio = '2:3') =>
  normalise({ ratio, base, layers: layers.map(([type, p]) => ({ type, ...p })) });
const sym = (shape, size, x, y, c, extra) => ['symbol', { shape, size, x, y, color: c, ...extra }];

const TEMPLATES = [
  ['Taslak I', make(PURPLE, [sym('emblem', 42.3, 20.9, 30.2, WHITE)])],
  ['Taslak II', make(PURPLE, [sym('emblem', 54.6, 50.2, 48.6, WHITE)], '1:1')],
  ['Altın yıldız', make(PURPLE, [sym('emblem', 38, 20, 38, GOLD), sym('star', 13, 20, 11, GOLD)])],
  ['Beyaz kuşak', make(PURPLE, [['band', { dir: 'h', pos: 50, width: 50, color: WHITE }], sym('emblem', 40, 50, 50, PURPLE)])],
  ['Üç renk', make(PURPLE, [['stripes', { dir: 'v', count: 3, colors: [PURPLE, WHITE, RED] }], sym('emblem', 36, 50, 50, PURPLE)])],
  ['Takımyıldız', make(PURPLE, [sym('emblem', 36, 50, 50, WHITE), sym('star', 9, 50, 50, GOLD, { count: 12, arr: 'ring', radius: 35 })])],
  ['Kanton', make(WHITE, [['stripes', { count: 9, colors: [PURPLE, WHITE] }],
    ['canton', { w: 44, h: 55.56, color: PURPLE }], sym('emblem', 40, 22, 27.8, WHITE)])],
  ['Öncü üçgen', make(WHITE, [['stripes', { count: 2, colors: [WHITE, RED] }],
    ['triangle', { color: PURPLE, size: 55, edge: 4, edgeColor: GOLD }], sym('emblem', 28, 16.5, 50, WHITE)])],
  ['Şafak', make(PURPLE, [['rays', { count: 12, color: DEEP }], sym('disc', 56, 50, 50, GOLD), sym('emblem', 34, 50, 50, PURPLE)])],
  ['Çelenk', make(PURPLE, [['border', { width: 4, color: GOLD }], sym('laurel', 76, 50, 52, GOLD),
    sym('emblem', 36, 50, 51, WHITE), sym('star', 10, 50, 17, GOLD)])],
  ['Kızıl kuşak', make(PURPLE, [['band', { dir: 'd1', width: 24, color: RED, edge: 3, edgeColor: GOLD }],
    sym('emblem', 32, 19, 28, WHITE), sym('star', 16, 83, 74, GOLD)])],
  ['Kuzey haçı', make(PURPLE, [['cross', { pos: 36, width: 12, color: WHITE, edge: 3, edgeColor: GOLD }], sym('emblem', 27, 17, 22, WHITE)])],
  ['Donanma', make(WHITE, [['band', { dir: 'h', pos: 90, width: 20, color: PURPLE }], sym('emblem', 46, 22, 40, PURPLE),
    sym('star', 12, 70, 90, GOLD, { count: 5, arr: 'row', gap: 16 })])],
  ['Beş yıldız', make(PURPLE, [sym('emblem', 36, 18, 32, GOLD),
    sym('star', 9, 18, 32, GOLD, { count: 4, arr: 'arc', radius: 32, span: 100, rot: 90 })])],
  ['Sanayi', make(RED, [['band', { dir: 'h', pos: 50, width: 60, color: PURPLE, edge: 3, edgeColor: GOLD }],
    sym('gear', 80, 50, 50, GOLD), sym('disc', 44, 50, 50, PURPLE), sym('emblem', 29, 50, 50, WHITE)])],
  ['Hasat', make(PURPLE, [['band', { dir: 'h', pos: 90, width: 20, color: GREEN, edge: 2, edgeColor: GOLD }],
    sym('wheat', 68, 50, 41, GOLD), sym('emblem', 36, 50, 41, WHITE)])],
  ['Gece ve gündüz', make(PURPLE, [['half', { corner: 'br', color: INK }], sym('emblem', 42, 22, 30, WHITE),
    sym('sun', 36, 80, 72, GOLD)])],
  ['Meşale', make(PURPLE, [['band', { dir: 'v', pos: 50, width: 75, color: WHITE }], sym('laurel', 74, 50, 51, GOLD),
    sym('torch', 50, 50, 50, PURPLE)])],
  ['Zambaklı haç', make(PURPLE, [['cross', { pos: 50, width: 14, color: WHITE }],
    sym('lys', 26, 50, 21.5, WHITE, { count: 2, arr: 'row', gap: 85 }), sym('lys', 26, 50, 78.5, WHITE, { count: 2, arr: 'row', gap: 85 }),
    sym('disc', 44, 50, 50, WHITE), sym('emblem', 26, 50, 50, PURPLE)])],
  ['Çapraz birlik', make(WHITE, [['saltire', { width: 14, color: PURPLE, edge: 3, edgeColor: GOLD }],
    sym('disc', 52, 50, 50, PURPLE, { stroke: 5, strokeColor: GOLD }), sym('emblem', 34, 50, 50, WHITE)])],
  ['Alacakaranlık', make(DEEP, [['stripes', { count: 4, colors: [DEEP, PURPLE, LILAC, WHITE] }],
    sym('emblem', 40, 19, 25, WHITE), sym('star', 8, 60, 25, GOLD, { count: 5, arr: 'row', gap: 14 })])],
  ['Gece nöbeti', make(DEEP, [sym('crescent', 70, 45, 50, GOLD), sym('emblem', 34, 52, 50, WHITE)])],
  ['İki yaka', make(PURPLE, [['stripes', { dir: 'v', count: 2, colors: [PURPLE, RED] }],
    sym('ring', 68, 50, 50, GOLD), sym('emblem', 36, 50, 50, WHITE)])],
  ['Gönder kuşağı', make(WHITE, [['stripes', { count: 3, colors: [GREEN, WHITE, RED] }],
    ['band', { dir: 'v', pos: 17, width: 51, color: PURPLE }], sym('emblem', 38, 17, 42, WHITE),
    sym('star', 9, 17, 78, GOLD, { count: 3, arr: 'row', gap: 12 })])],

  ['Altın yıldız', make(PURPLE, [sym('emblem', 56, 50, 56, GOLD), sym('star', 13, 50, 17, GOLD)], '1:1')],
  ['Mühür', make(WHITE, [sym('disc', 88, 50, 50, PURPLE, { stroke: 3, strokeColor: GOLD }), sym('emblem', 54, 50, 50, WHITE)], '1:1')],
  ['Takımyıldız', make(PURPLE, [sym('emblem', 42, 50, 50, WHITE), sym('star', 9, 50, 50, GOLD, { count: 12, arr: 'ring', radius: 38 })], '1:1')],
  ['Şafak', make(PURPLE, [['rays', { count: 12, color: DEEP }], sym('disc', 66, 50, 50, GOLD), sym('emblem', 42, 50, 50, PURPLE)], '1:1')],
  ['Çelenk', make(PURPLE, [['border', { width: 4, color: GOLD }], sym('laurel', 76, 50, 52, GOLD),
    sym('emblem', 36, 50, 51, WHITE), sym('star', 10, 50, 17, GOLD)], '1:1')],
  ['Sanayi', make(RED, [sym('gear', 84, 50, 50, GOLD), sym('disc', 46, 50, 50, PURPLE), sym('emblem', 30, 50, 50, WHITE)], '1:1')],
  ['Beyaz kuşak', make(PURPLE, [['band', { dir: 'h', pos: 50, width: 56, color: WHITE }], sym('emblem', 44, 50, 50, PURPLE)], '1:1')],

  // Wallpapers keep the top quarter calm for the lock screen clock.
  ['Amblem', make(PURPLE, [sym('emblem', 34, 50, 55, WHITE)], 'iphone')],
  ['Altın yıldız', make(DEEP, [sym('emblem', 32, 50, 58, GOLD), sym('star', 6, 50, 36, GOLD)], 'iphone')],
  ['Sade', make(PURPLE, [sym('emblem', 14, 50, 80, WHITE)], 'iphone')],
  ['Şafak', make(PURPLE, [['rays', { count: 12, color: DEEP, y: 56 }], sym('disc', 36, 50, 56, GOLD), sym('emblem', 22, 50, 56, PURPLE)], 'iphone')],
  ['Takımyıldız', make(PURPLE, [sym('emblem', 21, 50, 56, WHITE), sym('star', 4, 50, 56, GOLD, { count: 12, arr: 'ring', radius: 18 })], 'iphone')],
  ['Gece nöbeti', make(INK, [sym('crescent', 36, 41.7, 56, GOLD), sym('emblem', 17, 53.3, 56, WHITE)], 'iphone')],
  ['Çelenk', make(DEEP, [sym('laurel', 38, 50, 57, GOLD), sym('emblem', 18, 50, 56.5, WHITE), sym('star', 5, 50, 39.5, GOLD)], 'iphone')],
  ['Kızıl kuşak', make(PURPLE, [['band', { dir: 'd1', width: 14, color: RED, edge: 1.5, edgeColor: GOLD }],
    sym('disc', 33, 50, 50, PURPLE, { stroke: 3, strokeColor: GOLD }), sym('emblem', 21, 50, 50, WHITE)], 'iphone')],
  ['Alacakaranlık', make(DEEP, [['stripes', { count: 4, colors: [DEEP, PURPLE, LILAC, WHITE] }], sym('emblem', 19, 50, 37.5, WHITE)], 'iphone')],

  // Desktop wallpapers leave the left side free for icons and the bottom edge for the taskbar.
  ['Amblem', make(PURPLE, [sym('emblem', 46, 50, 48, WHITE)], '16:9')],
  ['Sade', make(DEEP, [sym('emblem', 16, 90, 80, WHITE)], '16:9')],
  ['Altın yıldız', make(DEEP, [sym('emblem', 46, 70, 52, GOLD), sym('star', 9, 70, 18, GOLD)], '16:9')],
  ['Şafak', make(PURPLE, [['rays', { count: 14, color: DEEP }], sym('disc', 54, 50, 50, GOLD), sym('emblem', 33, 50, 50, PURPLE)], '16:9')],
  ['Takımyıldız', make(DEEP, [sym('emblem', 32, 50, 48, WHITE), sym('star', 7, 50, 48, GOLD, { count: 12, arr: 'ring', radius: 32 })], '16:9')],
  ['Gece nöbeti', make(INK, [sym('crescent', 62, 68, 48, GOLD), sym('emblem', 30, 72, 48, WHITE)], '16:9')],
  ['Çelenk', make(PURPLE, [sym('laurel', 68, 50, 50, GOLD), sym('emblem', 32, 50, 49, WHITE), sym('star', 8, 50, 18, GOLD)], '16:9')],
  ['Kızıl kuşak', make(PURPLE, [['band', { dir: 'd1', width: 20, color: RED, edge: 2, edgeColor: GOLD }],
    sym('disc', 52, 50, 50, PURPLE, { stroke: 3, strokeColor: GOLD }), sym('emblem', 33, 50, 50, WHITE)], '16:9')],
  ['Sanayi', make(RED, [['half', { corner: 'br', color: PURPLE }], sym('gear', 66, 50, 48, GOLD), sym('disc', 37, 50, 48, PURPLE),
    sym('emblem', 24, 50, 48, WHITE)], '16:9')],
  ['Alacakaranlık', make(DEEP, [['stripes', { count: 4, colors: [DEEP, PURPLE, LILAC, WHITE] }], sym('emblem', 38, 75, 25, WHITE)], '16:9')]
];

const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }
};
let state, saved, sel = -1, tab = 'templates', history = [], cursor = -1;
try { state = normalise(store.get('edina.current')); } catch { state = clone(TEMPLATES[2][1]); }
saved = (Array.isArray(store.get('edina.saved')) ? store.get('edina.saved') : []).flatMap(s => {
  try { return [{ name: String(s.name), flag: normalise(s.flag) }]; } catch { return []; }
});

function commit() {
  const s = JSON.stringify(state);
  if (s !== history[cursor]) {
    history = history.slice(Math.max(0, cursor - 60), cursor + 1).concat(s);
    cursor = history.length - 1;
    if (!store.set('edina.current', state)) toast('Tarayıcı deposu dolu; tasarımı JSON olarak indir.');
  }
  $('undo').disabled = cursor < 1;
  $('redo').disabled = cursor >= history.length - 1;
}
function travel(step) {
  if (!history[cursor + step]) return;
  cursor += step;
  state = JSON.parse(history[cursor]);
  if (sel >= state.layers.length) sel = -1;
  store.set('edina.current', state);
  draw(); renderPanel(); commit();
}
function load(flagState) {
  state = clone(flagState); sel = -1;
  draw(); renderPanel(); commit();
}

/* ---------- Formats ---------- */
// Refits a design to another canvas: symbols shrink to the new width and stay with the shapes they sit on.
function adapt(src, ratio) {
  const s = clone(src), from = H * RATIOS[src.ratio], W = H * RATIOS[ratio];
  const items = s.layers.filter(l => TYPES[l.type].movable), has = (type, test = () => true) => s.layers.some(l => l.type === type && test(l));
  const anchored = has('canton') || has('triangle') || has('cross') || has('half') ||
    has('band', l => l.dir !== 'h') || has('stripes', l => l.dir === 'v');
  const rows = has('band', l => l.dir === 'h') || has('stripes', l => l.dir === 'h');
  let k = Math.min(1, W / from);
  if (!anchored && items.length) {
    const lo = [Infinity, Infinity], hi = [-Infinity, -Infinity];
    for (const l of items) [l.x / 100 * from, l.y * 10].forEach((c, i) => {
      const half = extent(l)[i];
      lo[i] = Math.min(lo[i], c - half); hi[i] = Math.max(hi[i], c + half);
    });
    const mx = (lo[0] + hi[0]) / 2, my = (lo[1] + hi[1]) / 20;
    k = Math.min(1, 0.86 * W / (hi[0] - lo[0]));
    // Free-standing symbols move below the lock screen clock.
    const clear = ratio === 'iphone' && !has('rays') && !has('saltire') ? Math.max(0, 27 - (my - (hi[1] - lo[1]) * k / 20)) : 0;
    for (const l of items) {
      l.x = 50 + (l.x / 100 * from - mx) * k / W * 100;
      if (!rows) l.y = my + (l.y - my) * k + clear;
    }
  }
  for (const l of items) for (const key of ['size', 'radius', 'gap']) l[key] *= k;
  if (anchored) for (const l of s.layers) {
    if (l.type === 'cross' || (l.type === 'band' && l.dir !== 'h')) { l.width *= k; l.edge *= k; }
    if (l.type === 'triangle') l.edge *= k;
  }
  s.ratio = ratio;
  return normalise(s);
}
let origin = null;
const plain = s => JSON.stringify({ ...s, style: 'flat' });function setFormat(name) {
  if (name === formatOf(state)) return;
  // Unedited conversions restart from the original, so switching back and forth loses nothing.
  const src = origin && origin.result === plain(state) ? { ...origin.src, style: state.style } : clone(state);
  state = name === formatOf(src) ? clone(src) : adapt(src, FORMATS[name].ratio);
  origin = { src, result: plain(state) };
  draw(); renderPanel(); commit();
}
for (const b of document.querySelectorAll('[data-format]')) b.onclick = () => setFormat(b.dataset.format);

/* ---------- Rendering ---------- */
const PAINT = {
  stripes(l, W) {
    const n = l.count, len = (l.dir === 'h' ? H : W) / n;
    return Array.from({ length: n }, (_, i) => {
      const c = l.colors[i % l.colors.length], a = +(i * len).toFixed(3);
      // Overlap downward so no hairline shows between neighbours.
      return l.dir === 'h' ? `<rect y="${a}" width="${W}" height="${H - a}" fill="${c}"/>`
        : `<rect x="${a}" width="${W - a}" height="${H}" fill="${c}"/>`;
    }).join('');
  },
  band(l, W) {
    const p = l.pos / 100;
    const line = { h: [0, p * H, W, p * H], v: [p * W, 0, p * W, H], d1: [-W, 2 * H, 2 * W, -H], d2: [-W, -H, 2 * W, 2 * H] }[l.dir];
    return strokes(l, `M${line[0]} ${line[1]}L${line[2]} ${line[3]}`);
  },
  cross: (l, W) => strokes(l, `M${l.pos / 100 * W} 0V${H}M0 ${H / 2}H${W}`),
  saltire: (l, W) => strokes(l, `M${-W} ${-H}L${2 * W} ${2 * H}M${-W} ${2 * H}L${2 * W} ${-H}`),
  triangle(l, W) {
    const tri = x => `<path d="M0 0L${x} ${H / 2}L0 ${H}Z"`;
    const x = l.size / 100 * W;
    // The edge is a stroke on the outer sides only; the left side falls outside the flag.
    const edge = l.edge ? `<path d="M0 0L${x} ${H / 2}L0 ${H}" fill="none" stroke="${l.edgeColor}" stroke-width="${l.edge * 20}" stroke-miterlimit="10"/>` : '';
    return edge + tri(x) + ` fill="${l.color}"/>`;
  },
  canton: (l, W) => `<rect width="${l.w / 100 * W}" height="${l.h * 10}" fill="${l.color}"/>`,
  half(l, W) {
    const c = { tl: [0, 0], tr: [W, 0], br: [W, H], bl: [0, H] }, order = ['tl', 'tr', 'br', 'bl'], i = order.indexOf(l.corner);
    const pts = [order[(i + 3) % 4], l.corner, order[(i + 1) % 4]].map(k => c[k].join(' '));
    return `<path d="M${pts.join('L')}Z" fill="${l.color}"/>`;
  },
  rays(l, W) {
    const step = 180 / l.count, r = 8000;
    const at = a => { const t = a * Math.PI / 180; return `${(r * Math.sin(t)).toFixed(1)} ${(-r * Math.cos(t)).toFixed(1)}`; };
    let d = '';
    for (let i = 0; i < l.count; i++) {
      const a = l.rot + i * 2 * step;
      d += `M0 0L${at(a - step / 2)}L${at(a)}L${at(a + step / 2)}Z`;
    }
    return `<path transform="translate(${l.x / 100 * W} ${l.y * 10})" d="${d}" fill="${l.color}"/>`;
  },
  border(l, W) {
    const w = l.width * 10;
    return `<rect x="${w / 2}" y="${w / 2}" width="${W - w}" height="${H - w}" fill="none" stroke="${l.color}" stroke-width="${w}"/>`;
  },
  symbol(l, W) {
    const ink = l.stroke ? ` stroke="${l.strokeColor}" stroke-width="${l.stroke * 2}" stroke-linejoin="round" paint-order="stroke"` : '';
    return arrange(l, W, `<path d="${SHAPES[l.shape].d(l)}" fill="${l.color}"${ink}/>`);
  },
  image: (l, W) => l.data ? arrange(l, W, `<image x="-50" y="-50" width="100" height="100" href="${l.data}"/>`) : ''
};
function strokes(l, d) {
  const p = (c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w * 10}"/>`;
  return (l.edge ? p(l.edgeColor, l.width + l.edge * 2) : '') + p(l.color, l.width);
}
function arrange(l, W, item) {
  const cx = l.x / 100 * W, cy = l.y * 10, s = l.size / 10, out = [];
  for (let i = 0; i < l.count; i++) {
    let x = 0, y = 0, rot = l.rot;
    if (l.count > 1) {
      let a;
      if (l.arr === 'row') {
        a = l.rot * Math.PI / 180;
        const o = (i - (l.count - 1) / 2) * l.gap * 10;
        x = o * Math.cos(a); y = o * Math.sin(a);
        rot = l.outward ? l.rot : 0;
      } else {
        const deg = l.rot + (l.arr === 'ring' ? i * 360 / l.count : (i / (l.count - 1) - 0.5) * l.span);
        a = deg * Math.PI / 180;
        x = l.radius * 10 * Math.sin(a); y = -l.radius * 10 * Math.cos(a);
        rot = l.outward ? deg : 0;
      }
    }
    out.push(`<g transform="translate(${(cx + x).toFixed(2)} ${(cy + y).toFixed(2)}) rotate(${rot.toFixed(2)}) scale(${l.flip ? -s : s} ${s})">${item}</g>`);
  }
  return out.join('');
}
function flagBody(s) {
  const W = H * RATIOS[s.ratio];
  return applyStyle(s.style, W, `<rect width="${W}" height="${H}" fill="${s.base}"/>`,
    s.layers.flatMap((l, i) => l.hidden ? [] : [[`<g data-i="${i}">${PAINT[l.type](l, W)}</g>`, !!TYPES[l.type].movable]]));
}
function flagSvg(s, width, height = Math.round(width / RATIOS[s.ratio])) {
  const W = H * RATIOS[s.ratio];
  const size = width ? ` width="${width}" height="${height}" preserveAspectRatio="xMidYMid slice"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${+W.toFixed(3)} ${H}"${size}>${flagBody(s)}</svg>`;
}

const stage = $('stage');
let guides = [];
function extent(l) {
  const half = l.size * 5;
  if (l.count < 2) return [half, half];
  if (l.arr === 'row') return [half + (l.count - 1) * l.gap * 5, half];
  return [half + l.radius * 10, half + l.radius * 10];
}
function draw() {
  const W = H * RATIOS[state.ratio], format = formatOf(state);
  for (const b of document.querySelectorAll('[data-format]')) b.setAttribute('aria-pressed', b.dataset.format === format);
  stage.setAttribute('viewBox', `-80 -70 ${W + (format === 'flag' ? 140 : 160)} ${H + 140}`);
  const px = 1 / (stage.getScreenCTM()?.a || 1), l = state.layers[sel];
  let over = guides.map(g => g === 'x' ? `<path class="guide" d="M${W / 2} 0V${H}"/>` : `<path class="guide" d="M0 ${H / 2}H${W}"/>`).join('');
  if (l && TYPES[l.type].movable && !l.hidden) {
    const [hw, hh] = extent(l), knob = (x, y, act) =>
      `<g data-act="${act}"><circle class="hit" cx="${x}" cy="${y}" r="${22 * px}"/><circle class="knob" cx="${x}" cy="${y}" r="${7 * px}"/></g>`;
    over += `<g transform="translate(${l.x / 100 * W} ${l.y * 10}) rotate(${l.rot})">` +
      `<rect class="box" x="${-hw}" y="${-hh}" width="${hw * 2}" height="${hh * 2}"/>` +
      `<path class="box" d="M0 ${-hh}V${-hh - 30 * px}"/>` + knob(0, -hh - 30 * px, 'rotate') + knob(hw, hh, 'scale') + '</g>';
  }
  const pole = format === 'flag' ? `<path class="pole" d="M-22 -40V${H * 5}"/><circle class="finial" cx="-22" cy="-44" r="20"/>` : '';
  // Preview only: phone corners, lock screen clock and taskbar are never exported.
  const phone = format === 'iphone', clip = phone ? `<clipPath id="screen"><rect width="${W}" height="${H}" rx="58"/></clipPath>` : '';
  const lock = phone ? `<g class="lock"><rect x="${W / 2 - 64}" y="14" width="128" height="37" rx="18.5"/>` +
    `<text x="${W / 2}" y="104" font-size="26">9 Eylül Salı</text><text x="${W / 2}" y="206" font-size="112">09:41</text></g>` : format === 'desktop' ? `<g class="desk"><rect class="bar" y="956" width="${W}" height="44"/>` +
    [-2, -1, 0, 1, 2].map(i => `<rect x="${W / 2 + i * 36 - 11}" y="967" width="22" height="22" rx="4"/>`).join('') + '</g>' : '';
  stage.innerHTML = `${pole}${clip}<g${phone ? ' clip-path="url(#screen)"' : ''}>` +
    `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${flagBody(state)}</svg></g>${lock}${over}`;
}

/* ---------- Canvas interaction ---------- */
let drag = null;
const point = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(stage.getScreenCTM().inverse());
stage.addEventListener('pointerdown', e => {
  if (e.button) return;
  const act = e.target.closest('[data-act]')?.dataset.act, hit = e.target.closest('[data-i]');
  if (!act) {
    const next = hit ? +hit.dataset.i : -1;
    if (next !== sel) { sel = next; if (sel >= 0) tab = 'layers'; renderPanel(); }
  }
  const l = state.layers[sel];
  if (l && TYPES[l.type].movable) {
    drag = { act: act || 'move', from: point(e), start: clone(l) };
    stage.setPointerCapture(e.pointerId);
    e.preventDefault();
  }
  draw();
});
stage.addEventListener('pointermove', e => {
  if (!drag) return;
  const l = state.layers[sel], s = drag.start, W = H * RATIOS[state.ratio], p = point(e);
  const set = (k, v) => { l[k] = coerce(TYPES[l.type].fields.find(f => f.key === k), v); };
  const cx = s.x / 100 * W, cy = s.y * 10;
  if (drag.act === 'move') {
    let x = s.x + (p.x - drag.from.x) / W * 100, y = s.y + (p.y - drag.from.y) / 10;
    guides = [];
    if (Math.abs(x - 50) < 1.2) { x = 50; guides.push('x'); }
    if (Math.abs(y - 50) < 1.2) { y = 50; guides.push('y'); }
    set('x', x); set('y', y);
  } else if (drag.act === 'scale') {
    const k = Math.hypot(p.x - cx, p.y - cy) / Math.max(1, Math.hypot(drag.from.x - cx, drag.from.y - cy));
    for (const key of ['size', 'radius', 'gap']) set(key, s[key] * k);
  } else {
    let a = Math.atan2(p.x - cx, cy - p.y) * 180 / Math.PI;
    if (Math.abs(a - Math.round(a / 45) * 45) < 4) a = Math.round(a / 45) * 45;
    set('rot', a);
  }
  draw();
});
for (const type of ['pointerup', 'pointercancel']) stage.addEventListener(type, () => {
  if (!drag) return;
  drag = null; guides = [];
  draw(); renderPanel(); commit();
});
addEventListener('resize', draw);
addEventListener('keydown', e => {
  if (e.target.closest('input,select,dialog')) return;
  const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), l = state.layers[sel];
  const move = { arrowleft: ['x', -1], arrowright: ['x', 1], arrowup: ['y', -1], arrowdown: ['y', 1] }[k];
  if (mod && (k === 'z' || k === 'y')) travel(k === 'y' || e.shiftKey ? 1 : -1);
  else if (k === 'escape' && l) { sel = -1; draw(); renderPanel(); }
  else if (!l) return;
  else if (mod && k === 'd') layerAction('copy');
  else if (k === 'delete' || k === 'backspace') layerAction('remove');
  else if (move && TYPES[l.type].movable) {
    l[move[0]] = +(l[move[0]] + move[1] * (e.shiftKey ? 5 : 0.5)).toFixed(2);
    draw(); renderPanel(); commit();
  } else return;
  e.preventDefault();
});

/* ---------- Panel ---------- */
function el(tag, props = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) k in node ? node[k] = v : node.setAttribute(k, v);
  node.append(...kids);
  return node;
}
const picture = s => { const d = el('span', { className: 'thumb' }); d.innerHTML = flagSvg(s); return d; };
const glyph = key => {
  const d = el('span', { className: 'glyph' });
  d.innerHTML = `<svg viewBox="-54 -54 108 108"><path d="${SHAPES[key].d({ points: 5, inner: 38.2 })}"/></svg>`;
  return d;
};
const layerName = l => l.type === 'symbol' ? SHAPES[l.shape].name : TYPES[l.type].name;

function add(type, props) {
  state.layers.push(layer(type, props));
  sel = state.layers.length - 1; tab = 'layers';
  draw(); renderPanel(); commit();
}
function layerAction(act) {
  const a = state.layers, l = a[sel];
  if (act === 'remove') { a.splice(sel, 1); sel = -1; }
  if (act === 'copy') {
    const c = clone(l);
    if (TYPES[c.type].movable) { c.x = Math.min(120, c.x + 5); c.y = Math.min(120, c.y + 5); }
    a.splice(++sel, 0, c);
  }
  if (act === 'hide') l.hidden = !l.hidden;
  const to = sel + (act === 'up' ? 1 : act === 'down' ? -1 : 0);
  if (to !== sel && a[to]) { [a[sel], a[to]] = [a[to], l]; sel = to; }
  draw(); renderPanel(); commit();
}

function colorInput(id, label, value, onInput, onDone) {
  const input = el('input', { type: 'color', id, value: value.toLowerCase() });
  input.setAttribute('aria-label', label);
  input.oninput = () => onInput(input.value.toUpperCase());
  input.onchange = onDone;
  return input;
}
function swatches(label, onPick) {
  return el('div', { className: 'swatches' }, ...PALETTE.map(c => {
    const b = el('button', { type: 'button', title: c, onclick: () => onPick(c) });
    b.setAttribute('aria-label', `${label}: ${c}`);
    b.style.background = c;
    return b;
  }));
}
function colorField(id, label, value, set) {
  const done = () => { renderPanel(); commit(); };
  return el('div', { className: 'field' }, el('label', { htmlFor: id }, label),
    el('div', { className: 'color' }, colorInput(id, label, value, c => { set(c); draw(); }, done),
      swatches(label, c => { set(c); draw(); done(); })));
}

function field(l, f) {
  const id = 'f-' + f.key;
  const done = () => { renderPanel(); commit(); };
  if (f.kind === 'color') return colorField(id, f.label, l[f.key], c => { l[f.key] = c; });
  if (f.kind === 'colors') {
    const colors = l.colors;
    return el('div', { className: 'field' }, el('span', {}, f.label),
      el('div', { className: 'chips' }, ...colors.map((c, i) => {
        const chip = el('span', { className: 'chip' },
          colorInput(`${id}-${i}`, `${i + 1}. şerit rengi`, c, v => { colors[i] = v; draw(); }, done));
        if (colors.length > 1) {
          const x = el('button', { type: 'button', onclick: () => { colors.splice(i, 1); draw(); done(); } }, '×');
          x.setAttribute('aria-label', `${i + 1}. rengi çıkar`);
          chip.append(x);
        }
        return chip;
      })),
      colors.length < 12 ? el('div', { className: 'hint' }, 'Sıraya renk ekle') : '',
      colors.length < 12 ? swatches('Ekle', c => { colors.push(c); l.count = Math.max(l.count, colors.length); draw(); done(); }) : '');
  }
  if (f.kind === 'pick') {
    const s = el('select', { id }, ...Object.entries(f.options).map(([v, t]) => el('option', { value: v }, t)));
    s.value = l[f.key];
    s.onchange = () => { l[f.key] = s.value; draw(); done(); };
    return el('div', { className: 'field row' }, el('label', { htmlFor: id }, f.label), s);
  }
  if (f.kind === 'flag') {
    const c = el('input', { type: 'checkbox', id, checked: l[f.key] });
    c.onchange = () => { l[f.key] = c.checked; draw(); commit(); };
    return el('label', { className: 'field check' }, c, f.label);
  }
  const attrs = { min: f.min, max: f.max, step: f.step };
  const range = el('input', { type: 'range', id, ...attrs }), box = el('input', { type: 'number', id: id + '-n', ...attrs });
  range.value = box.value = l[f.key];
  box.setAttribute('aria-label', f.label);
  range.oninput = () => { box.value = l[f.key] = coerce(f, range.value); draw(); };
  range.onchange = box.onchange = () => { l[f.key] = coerce(f, box.value); draw(); done(); };
  return el('div', { className: 'field' }, el('label', { htmlFor: id }, f.label), el('div', { className: 'slide' }, range, box));
}

const PANELS = {
  templates: () => [el('div', { className: formatOf(state) === 'iphone' ? 'grid small tall' : 'grid' },
    ...TEMPLATES.filter(([, s]) => formatOf(s) === formatOf(state)).map(([name, s]) =>
    el('button', { type: 'button', className: 'card', onclick: () => load({ ...s, style: state.style,
      ratio: formatOf(s) === 'desktop' ? state.ratio : s.ratio }) }, picture({ ...s, style: state.style }), name)))],

  style: () => [el('div', { className: formatOf(state) === 'iphone' ? 'grid small tall' : 'grid' },
    ...Object.entries(STYLES).map(([k, s]) => {
      const b = el('button', { type: 'button', className: 'card', onclick: () => { state.style = k; draw(); renderPanel(); commit(); } },
        picture({ ...state, style: k }), s.name);
      b.setAttribute('aria-pressed', state.style === k);
      return b;
    }))],

  add() {
    const samples = { stripes: {}, band: {}, triangle: {}, canton: {}, cross: {}, saltire: {}, half: {}, rays: {}, border: {} };
    return [
      el('h2', {}, 'Semboller'),
      el('div', { className: 'grid small' }, ...Object.entries(SHAPES).map(([k, s]) =>
        el('button', { type: 'button', className: 'card', onclick: () => add('symbol', { shape: k, color: k === 'emblem' ? WHITE : GOLD }) }, glyph(k), s.name))),
      el('button', { type: 'button', className: 'wide', onclick: () => $('imageFile').click() }, 'Kendi sembolünü yükle (PNG, SVG, JPG)'),
      el('h2', {}, 'Şeritler ve zemin'),
      el('div', { className: 'grid small' }, ...Object.keys(samples).map(k =>
        el('button', { type: 'button', className: 'card', onclick: () => add(k) }, picture(make(PURPLE, [[k, samples[k]]])), TYPES[k].name)))
    ];
  },

  layers() {
    const l = state.layers[sel], out = [];
    const rows = state.layers.map((x, i) => {
      const dot = el('i');
      dot.style.background = x.color || x.colors?.[0] || 'transparent';
      const b = el('button', { type: 'button', className: 'layer', onclick: () => { sel = sel === i ? -1 : i; draw(); renderPanel(); } },
        dot, layerName(x) + (x.type === 'symbol' && x.count > 1 ? ` × ${x.count}` : ''), x.hidden ? el('small', {}, 'gizli') : '');
      b.setAttribute('aria-pressed', sel === i);
      return b;
    }).reverse();
    out.push(el('div', { className: 'layers' }, ...rows));
    if (!l) {
      const format = formatOf(state), id = 'f-ratio', r = el('select', { id }, ...Object.keys(RATIOS).filter(k => formatOf({ ratio: k }) === format).map(k => el('option', { value: k }, k)));
      r.value = state.ratio;
      r.onchange = () => { state.ratio = r.value; draw(); commit(); };
      out.push(el('h2', {}, 'Zemin'), colorField('f-base', 'Zemin rengi', state.base, c => { state.base = c; }),
        r.length > 1 ? el('div', { className: 'field row' }, el('label', { htmlFor: id }, format === 'desktop' ? 'Ekran oranı' : 'Oran (en:boy)'), r) : '');
      return out;
    }
    const act = (a, t, off) => el('button', { type: 'button', disabled: !!off, onclick: () => layerAction(a) }, t);
    out.push(el('h2', {}, layerName(l)),
      el('div', { className: 'acts' }, act('up', 'Öne al', sel === state.layers.length - 1), act('down', 'Arkaya al', sel === 0),
        act('copy', 'Çoğalt'), act('hide', l.hidden ? 'Göster' : 'Gizle'), act('remove', 'Sil')),
      ...TYPES[l.type].fields.filter(f => f.kind !== 'data' && (!f.when || f.when(l))).map(f => field(l, f)));
    return out;
  },

  saved() {
    const name = el('input', { type: 'text', id: 'saveName', maxLength: 60, placeholder: 'Örn. Devlet bayrağı' });
    const form = el('form', { className: 'save' }, el('label', { htmlFor: 'saveName' }, 'Bu tasarımı kaydet'),
      el('div', {}, name, el('button', { className: 'main' }, 'Kaydet')));
    form.onsubmit = e => {
      e.preventDefault();
      saved.unshift({ name: name.value.trim() || `Tasarım ${saved.length + 1}`, flag: clone(state) });
      if (!store.set('edina.saved', saved)) { saved.shift(); toast('Tarayıcı deposu dolu, kaydedilemedi.'); } else toast('Kaydedildi.');
      renderPanel();
    };
    const list = saved.map((s, i) => el('div', { className: 'keep' },
      el('button', { type: 'button', className: 'card', onclick: () => load(s.flag) }, picture(s.flag), s.name),
      el('button', { type: 'button', className: 'quiet', onclick: () => {
        if (!confirm(`"${s.name}" silinsin mi?`)) return;
        saved.splice(i, 1); store.set('edina.saved', saved); renderPanel();
      } }, 'Sil')));
    return [form, list.length ? el('div', { className: 'grid' }, ...list)
      : el('p', { className: 'hint' }, 'Kaydettiğin tasarımlar burada durur ve yalnızca bu tarayıcıda saklanır.')];
  }
};
let shown = '';
function renderPanel() {
  const panel = $('panel'), key = tab + sel, top = panel.scrollTop, focus = document.activeElement?.id;
  for (const b of document.querySelectorAll('[role=tab]')) b.setAttribute('aria-selected', b.dataset.tab === tab);
  panel.setAttribute('aria-labelledby', 'tab-' + tab);
  panel.replaceChildren(...PANELS[tab]());
  panel.scrollTop = key === shown ? top : 0;
  shown = key;
  if (focus && document.activeElement === document.body) $(focus)?.focus({ preventScroll: true });
}
for (const b of document.querySelectorAll('[role=tab]')) b.onclick = () => { tab = b.dataset.tab; renderPanel(); };

/* ---------- Files ---------- */
let toastTimer;
function toast(text) {
  $('toast').textContent = text;
  $('toast').classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('on'), 3500);
}
function download(blob, name) {
  const a = el('a', { href: URL.createObjectURL(blob), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
function openImage(blob) {
  return new Promise((ok, fail) => {
    const img = new Image(), url = URL.createObjectURL(blob);
    img.onload = () => { ok(img); setTimeout(() => URL.revokeObjectURL(url), 1000); };
    img.onerror = () => { URL.revokeObjectURL(url); fail(new Error('image')); };
    img.src = url;
  });
}
const exportSizes = () => FORMATS[formatOf(state)].sizes || DESKTOP_SIZES[state.ratio] ||
  [3000, 1500, 6000].map(w => [w, Math.round(w / RATIOS[state.ratio]), `${w} px genişlik`]);
async function exportPng([width, height]) {
  const name = FORMATS[formatOf(state)].file + '.png';
  const img = await openImage(new Blob([flagSvg(state, width, height)], { type: 'image/svg+xml' }));
  const c = el('canvas', { width, height });
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  if (!blob) throw new Error('png');
  // On iPhone and iPad the share sheet is the only way to save straight to Photos.
  const files = [new File([blob], name, { type: 'image/png' })];
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios && navigator.canShare?.({ files })) {
    try { return await navigator.share({ files }); } catch (err) { if (err.name === 'AbortError') return; }
  }
  download(blob, name);
}
$('imageFile').onchange = async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    // Rasterised to PNG so uploaded SVGs never enter the page as markup.
    const img = await openImage(file), w = img.naturalWidth || 768, h = img.naturalHeight || 768, k = 768 / Math.max(w, h);
    const c = el('canvas', { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) });
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    add('image', { data: c.toDataURL('image/png') });
  } catch { toast('Bu dosya görsel olarak açılamadı.'); }
};
$('jsonFile').onchange = async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try { load(normalise(JSON.parse(await file.text()))); $('exportBox').close(); } catch { toast('Bu dosya bir Edina bayrak tasarımı değil.'); }
};
$('export').onclick = () => {
  const format = formatOf(state);
  $('exportTitle').textContent = FORMATS[format].title;
  $('pngSizeLabel').textContent = format === 'iphone' ? 'iPhone modeli' : format === 'desktop' ? 'Ekran çözünürlüğü' : 'PNG boyutu';
  $('pngSize').replaceChildren(...exportSizes().map(([, , label], i) => el('option', { value: i }, label)));
  $('exportBox').showModal();
};
$('exportBox').onclick = e => { if (e.target === $('exportBox')) $('exportBox').close(); };
$('png').onclick = () => exportPng(exportSizes()[$('pngSize').value]).catch(() => toast('PNG oluşturulamadı; daha küçük bir boyut dene.'));
$('svg').onclick = () => download(new Blob([flagSvg(state, 1500)], { type: 'image/svg+xml' }), FORMATS[formatOf(state)].file + '.svg');
$('json').onclick = () => download(new Blob([JSON.stringify(state)], { type: 'application/json' }), FORMATS[formatOf(state)].file + '.json');
$('openJson').onclick = () => $('jsonFile').click();
$('undo').onclick = () => travel(-1);
$('redo').onclick = () => travel(1);

draw(); renderPanel(); commit();
draw(); // second pass: handle size depends on the measured viewBox

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js');
