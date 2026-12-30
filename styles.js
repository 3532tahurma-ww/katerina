// Art styles: each one returns SVG filters and overlays laid on top of the same flat design.
// item filters symbols, zone filters stripes and other background shapes, whole filters the finished picture;
// under sits between the base colour and the layers, over sits on top of everything.
const STYLES = (() => {
  const INK_LINE = '#140A1C';

  // Shading is built from offset alpha masks, not SVG lighting, so previews and large exports match.
  const tint = (mask, color, opacity, out) =>
    `<feFlood flood-color="${color}" flood-opacity="${opacity}"/><feComposite in2="${mask}" operator="in" result="${out}"/>`;
  const shifted = (dx, dy, blur, out) => (blur ? `<feGaussianBlur in="SourceAlpha" stdDeviation="${blur}"/>` : '') +
    `<feOffset${blur ? '' : ' in="SourceAlpha"'} dx="${dx}" dy="${dy}" result="${out}"/>`;
  const cast = (dx, dy, blur, color, opacity, out) => shifted(dx, dy, blur, out + 'M') + tint(out + 'M', color, opacity, out);
  const rim = (dx, dy, blur, color, opacity, out) => shifted(dx, dy, blur, out + 'S') +
    `<feComposite in="SourceAlpha" in2="${out}S" operator="out" result="${out}M"/>` + tint(out + 'M', color, opacity, out);
  const outline = (size, color, out) => `<feGaussianBlur in="SourceAlpha" stdDeviation="${size}"/>` +
    `<feComponentTransfer result="${out}M"><feFuncA type="linear" slope="16" intercept="-0.9"/></feComponentTransfer>` + tint(out + 'M', color, 1, out);
  const merge = (...parts) => `<feMerge>${parts.map(p => `<feMergeNode in="${p}"/>`).join('')}</feMerge>`;
  const noise = (freq, octaves, seed, out) =>
    `<feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${octaves}" seed="${seed}" result="${out}"/>`;
  // Turns noise into a one-colour layer whose opacity follows the noise.
  const grain = (src, [r, g, b], gain, bias, out) =>
    `<feColorMatrix in="${src}" type="matrix" values="0 0 0 0 ${r} 0 0 0 0 ${g} 0 0 0 0 ${b} ${gain} 0 0 0 ${bias}" result="${out}"/>`;
  const warp = (src, map, scale, out) =>
    `<feDisplacementMap in="${src}" in2="${map}" scale="${scale}" xChannelSelector="R" yChannelSelector="G" result="${out}"/>`;
  const SG = 'SourceGraphic';

  const rect = (W, fill, extra = '') => `<rect width="${W}" height="1000" fill="${fill}"${extra}/>`;
  const vignette = (id, opacity) => `<radialGradient id="${id}v" cx="50%" cy="45%" r="75%"><stop offset=".45" stop-color="#000" stop-opacity="0"/>` +
    `<stop offset="1" stop-color="#000" stop-opacity="${opacity}"/></radialGradient>`;
  const clouds = (W, y, size, seed, fill, opacity) => {
    let out = `<rect y="${y}" width="${W}" height="${1000 - y}"/>`;
    for (let x = 0, i = seed; x < W + size; x += size * 0.8, i++) {
      const wave = Math.sin(i * 2.4) * 0.5 + 0.5;
      out += `<circle cx="${x.toFixed(1)}" cy="${(y - wave * size * 0.35).toFixed(1)}" r="${(size * (0.55 + wave * 0.4)).toFixed(1)}"/>`;
    }
    return `<g fill="${fill}" opacity="${opacity}">${out}</g>`;
  };
  const sparkle = (x, y, r) => `<path transform="translate(${x} ${y}) scale(${r})" d="M0 -1Q.12 -.12 1 0Q.12 .12 0 1Q-.12 .12 -1 0Q-.12 -.12 0 -1Z"/>`;

  return {
    flat: { name: 'Düz' },

    shaded: { name: 'Gölgeli', make: (id, W) => ({
      item: cast(7, 12, 9, '#000', 0.5, 'a') + rim(-6, -9, 6, '#000', 0.45, 'b') + rim(4, 6, 4, '#fff', 0.6, 'c') + merge('a', SG, 'b', 'c'),
      zone: cast(5, 9, 10, '#000', 0.45, 'a') + merge('a', SG),
      defs: `<linearGradient id="${id}l" x2=".6" y2="1"><stop stop-color="#fff" stop-opacity=".22"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/>` +
        `<stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient>${vignette(id, 0.3)}`,
      over: rect(W, `url(#${id}l)`) + rect(W, `url(#${id}v)`)
    }) },

    real: { name: 'Gerçekçi kumaş', make: (id, W) => ({
      item: cast(2, 4, 3, '#000', 0.45, 'a') + rim(-2, -3, 2, '#000', 0.3, 'b') + rim(2, 2, 1.5, '#fff', 0.35, 'c') + merge('a', SG, 'b', 'c'),
      whole: noise('0.0034 0.0011', 2, 11, 'n') + warp(SG, 'n', 46, 'w0') + '<feGaussianBlur in="w0" stdDeviation="0.9" result="w"/>' +
        // Fold light is the slope of the noise: the height map minus a shifted copy of itself.
        grain('n', [0, 0, 0], 1, 0, 'h') + '<feOffset in="h" dx="-34" dy="-12" result="h2"/>' +
        '<feComposite in="h" in2="h2" operator="arithmetic" k2="5" k3="-5"/><feGaussianBlur stdDeviation="7" result="dark"/>' +
        '<feComposite in="h2" in2="h" operator="arithmetic" k2="4" k3="-4"/><feGaussianBlur stdDeviation="7" result="lightM"/>' +
        tint('lightM', '#fff', 0.7, 'light') +
        // The untouched picture stays underneath to fill gaps the warp opens at the edges.
        merge(SG, 'w', 'dark', 'light'),
      defs: `<pattern id="${id}p" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 1H4" stroke="#000" stroke-opacity=".16"/>` +
        `<path d="M1 0V4" stroke="#fff" stroke-opacity=".12"/></pattern>${vignette(id, 0.4)}`,
      over: rect(W, `url(#${id}p)`) + rect(W, `url(#${id}v)`)
    }) },

    anime: { name: 'Anime', make: (id, W) => ({
      item: outline(3.2, INK_LINE, 'o') + cast(12, 16, 0, '#1B0B33', 0.4, 'a') + rim(-9, -13, 0, '#2A0F5C', 0.42, 'b') +
        rim(4, 6, 0, '#fff', 0.8, 'c') + merge('a', 'o', SG, 'b', 'c'),
      zone: outline(2.2, INK_LINE, 'o') + cast(0, 14, 0, '#1B0B33', 0.35, 'a') + merge('a', 'o', SG),
      defs: `<linearGradient id="${id}l" x2="0" y2="1"><stop stop-color="#0B1B6B" stop-opacity=".5"/><stop offset=".55" stop-color="#FF7AC8" stop-opacity=".22"/>` +
        `<stop offset="1" stop-color="#FFD27A" stop-opacity=".55"/></linearGradient>`,
      under: rect(W, `url(#${id}l)`) + `<g fill="#fff" opacity=".12"><path d="M${W * 0.62} 0H${W * 0.76}L${W * 0.3} 1000H${W * 0.06}Z"/>` +
        `<path d="M${W * 0.82} 0H${W * 0.87}L${W * 0.5} 1000H${W * 0.42}Z"/></g>` +
        clouds(W, 900, 120, 1, '#7A5BD0', 0.4) + clouds(W, 945, 90, 4, '#fff', 0.55),
      over: `<g fill="#fff">${[[0.08, 130, 26], [0.14, 210, 11], [0.9, 190, 30], [0.84, 110, 12], [0.93, 640, 18], [0.07, 700, 15], [0.7, 80, 9], [0.33, 95, 10]]
        .map(([x, y, r]) => sparkle((x * W).toFixed(1), y, r)).join('')}</g>`
    }) },

    comic: { name: 'Çizgi roman', make: (id, W) => ({
      item: outline(5, INK_LINE, 'o') + '<feOffset in="o" dx="11" dy="13" result="s"/>' + rim(3, 5, 0, '#fff', 0.55, 'c') + merge('s', 'o', SG, 'c'),
      zone: outline(4, INK_LINE, 'o') + merge('o', SG),
      defs: `<pattern id="${id}p" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="8" cy="8" r="5.4" fill="${INK_LINE}"/></pattern>` +
        `<linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".6"/></linearGradient>` +
        `<mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="1000">${rect(W, `url(#${id}g)`)}</mask>`,
      under: `<circle cx="${W * 0.5}" cy="500" r="${W * 0.36}" fill="#fff" opacity=".16"/>` + rect(W, `url(#${id}p)`, ` mask="url(#${id}m)"`),
      over: rect(W, `url(#${id}p)`, ` mask="url(#${id}m)" opacity=".35"`) +
        `<rect x="6" y="6" width="${W - 12}" height="988" fill="none" stroke="${INK_LINE}" stroke-width="12"/>`
    }) },

    watercolor: { name: 'Suluboya', make: () => ({
      item: rim(0, 0, 5, '#1B0B33', 0.55, 'b') + merge(SG, 'b'),
      zone: rim(0, 0, 6, '#1B0B33', 0.3, 'b') + merge(SG, 'b'),
      whole: noise('0.018', 3, 5, 'n') + warp(SG, 'n', 26, 'w') + noise('0.0045', 4, 8, 'n2') +
        grain('n2', [1, 0.98, 0.95], 1.7, -0.78, 'pale') + grain('n2', [0.1, 0.02, 0.2], -1.6, 0.68, 'deep') +
        noise('0.12', 3, 3, 'n3') + grain('n3', [1, 1, 1], 0.9, -0.4, 'paper') +
        merge(SG, 'w', 'deep', 'pale', 'paper')
    }) },

    pencil: { name: 'Karakalem', make: (id, W) => ({
      item: outline(2.4, '#000', 'o') + rim(-9, -12, 6, '#000', 0.5, 'b') + rim(5, 7, 4, '#fff', 0.5, 'c') + merge('o', SG, 'b', 'c'),
      zone: outline(1.8, '#000', 'o') + merge('o', SG),
      whole: noise('0.03', 2, 7, 'n') + warp(SG, 'n', 7, 'w') + merge(SG, 'w') +
        '<feColorMatrix type="matrix" values=".24 .5 .08 0 .16 .24 .5 .08 0 .155 .24 .5 .08 0 .14 0 0 0 1 0" result="grey"/>' +
        noise('0.15', 3, 2, 'n2') + grain('n2', [0.97, 0.96, 0.92], 1.4, -0.58, 'paper') + merge('grey', 'paper'),
      defs: `<pattern id="${id}p" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 3H13" stroke="#fff" stroke-width="2.6" stroke-opacity=".5"/>` +
        `<path d="M0 9.5H13" stroke="#000" stroke-width="1.4" stroke-opacity=".28"/></pattern>`,
      inner: rect(W, `url(#${id}p)`)
    }) },

    neon: { name: 'Neon', make: (id, W) => {
      const tube = (width, fill) => `<feGaussianBlur in="SourceAlpha" stdDeviation="${width}"/><feComponentTransfer result="in"><feFuncA type="linear" slope="7" intercept="-5.2"/></feComponentTransfer>` +
        '<feComposite in="SourceGraphic" in2="in" operator="out"/><feComponentTransfer result="tube"><feFuncR type="linear" slope=".7" intercept=".3"/>' +
        '<feFuncG type="linear" slope=".75" intercept=".18"/><feFuncB type="linear" slope=".65" intercept=".35"/></feComponentTransfer>' +
        '<feGaussianBlur in="tube" stdDeviation="22" result="far"/><feGaussianBlur in="tube" stdDeviation="7" result="near"/>' +
        `<feColorMatrix in="SourceGraphic" type="matrix" values="${fill} 0 0 0 0 0 ${fill} 0 0 0 0 0 ${fill} 0 0.02 0 0 0 1 0" result="fill"/>` +
        merge('far', 'fill', 'far', 'near', 'near', 'tube');
      return { item: tube(7, 0.2), zone: tube(6, 0.16), under: rect(W, '#05020A', ' opacity=".8"'), defs: vignette(id, 0.6), over: rect(W, `url(#${id}v)`) };
    } },

    metal: { name: 'Metal kabartma', make: (id, W) => ({
      item: cast(6, 10, 7, '#000', 0.65, 'a') + noise('0.002 0.22', 2, 4, 'n') + grain('n', [1, 1, 1], 1.5, -0.62, 'g') +
        '<feComposite in="g" in2="SourceAlpha" operator="in" result="brush"/>' +
        rim(-7, -10, 5, '#000', 0.75, 'b') + rim(5, 7, 3, '#fff', 0.95, 'c') + rim(-2, -2, 0.8, '#fff', 0.4, 'd') + merge('a', SG, 'brush', 'b', 'c', 'd'),
      zone: cast(4, 7, 6, '#000', 0.6, 'a') + rim(0, 3, 1.5, '#fff', 0.5, 'c') + merge('a', SG, 'c'),
      whole: noise('0.0015 0.3', 2, 9, 'n') + grain('n', [0, 0, 0], 1.1, -0.42, 'g') + merge(SG, 'g'),
      defs: `<linearGradient id="${id}l" x2="1" y2="1"><stop stop-color="#000" stop-opacity=".25"/><stop offset=".3" stop-color="#fff" stop-opacity=".32"/>` +
        `<stop offset=".5" stop-color="#000" stop-opacity=".12"/><stop offset=".72" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>`,
      over: rect(W, `url(#${id}l)`)
    }) }
  };
})();

// Wraps rendered layers ([markup, isSymbol] pairs) in the chosen style. Ids are unique per call because thumbnails share the page.
let styleRun = 0;
function applyStyle(key, W, base, layers) {
  const style = STYLES[key];
  if (!style.make) return base + layers.map(([m]) => `<g>${m}</g>`).join('');
  const id = `st${++styleRun}`, s = style.make(id, W);
  const filter = part => s[part] ? `<filter id="${id}${part}" filterUnits="userSpaceOnUse" x="-60" y="-60" width="${W + 120}" height="1120" color-interpolation-filters="sRGB">${s[part]}</filter>` : '';
  const use = part => s[part] ? ` filter="url(#${id}${part})"` : '';
  const still = m => m ? `<g pointer-events="none">${m}</g>` : '';
  return `<defs>${filter('item')}${filter('zone')}${filter('whole')}${s.defs || ''}</defs><g${use('whole')}>${base}${still(s.under)}` +
    layers.map(([m, symbol]) => `<g${use(symbol ? 'item' : 'zone')}>${m}</g>`).join('') + `${still(s.inner)}</g>${still(s.over)}`;
}
