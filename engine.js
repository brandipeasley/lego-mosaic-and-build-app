// Brick engine: parts, colors, packing, checking, templates, mosaics, exports. No DOM in here.
// Units: x and y in studs, z in plates (a brick is 3 plates high).
(function (root) {
  const C = (id, bl, name, hex) => ({ id, bl, name, hex });
  const COLORS = [
    C(15, 1, 'White', '#F4F4F2'), C(71, 86, 'Light bluish gray', '#A0A5A9'), C(72, 85, 'Dark bluish gray', '#6C6E68'), C(0, 11, 'Black', '#1B2A34'),
    C(4, 5, 'Red', '#C91A09'), C(320, 59, 'Dark red', '#720E0F'), C(25, 4, 'Orange', '#FE8A18'), C(484, 68, 'Dark orange', '#A95500'),
    C(14, 3, 'Yellow', '#F2CD37'), C(191, 110, 'Bright light orange', '#F8BB3D'), C(27, 34, 'Lime', '#BBE90B'), C(10, 36, 'Bright green', '#4B9F4A'),
    C(2, 6, 'Green', '#237841'), C(288, 80, 'Dark green', '#184632'), C(326, 155, 'Olive green', '#9B9A5A'), C(378, 48, 'Sand green', '#A0BCAC'),
    C(3, 39, 'Dark turquoise', '#008F9B'), C(322, 156, 'Medium azure', '#36AEBF'), C(321, 153, 'Dark azure', '#078BC9'), C(212, 105, 'Bright light blue', '#9FC3E9'),
    C(73, 42, 'Medium blue', '#5A93DB'), C(1, 7, 'Blue', '#0055BF'), C(272, 63, 'Dark blue', '#0A3463'), C(379, 55, 'Sand blue', '#6074A1'),
    C(85, 89, 'Dark purple', '#3F3691'), C(30, 157, 'Medium lavender', '#AC78BA'), C(31, 154, 'Lavender', '#E1D5ED'), C(26, 71, 'Magenta', '#923978'),
    C(5, 47, 'Dark pink', '#C870A0'), C(29, 104, 'Bright pink', '#E4ADC8'), C(1050, 220, 'Coral', '#FF698F'), C(78, 90, 'Light nougat', '#F6D7B3'),
    C(92, 28, 'Nougat', '#D09168'), C(84, 150, 'Medium nougat', '#AA7D55'), C(19, 2, 'Tan', '#E4CD9E'), C(28, 69, 'Dark tan', '#958A73'),
    C(70, 88, 'Reddish brown', '#582A12'), C(308, 120, 'Dark brown', '#352100')
  ];
  const colorById = new Map(COLORS.map(c => [c.id, c]));
  const norm = s => String(s).toLowerCase().replace(/grey/g, 'gray').replace(/[^a-z]/g, '');
  function findColor(v) {
    if (colorById.has(+v) && String(v).trim() !== '') return colorById.get(+v);
    const n = norm(v), alias = { gray: 71, lightgray: 71, darkgray: 72, brown: 70, purple: 85, pink: 29, teal: 3, navy: 272, lightblue: 212, azure: 321, beige: 19, gold: 191 };
    return COLORS.find(c => norm(c.name) === n) || (alias[n] !== undefined ? colorById.get(alias[n]) : null);
  }

  // [design number, kind, short side, long side, BrickLink number if different, other design numbers]
  const RAW = [
    ['3005', 'brick', 1, 1], ['3004', 'brick', 1, 2], ['3622', 'brick', 1, 3], ['3010', 'brick', 1, 4], ['3009', 'brick', 1, 6], ['3008', 'brick', 1, 8],
    ['3003', 'brick', 2, 2], ['3002', 'brick', 2, 3], ['3001', 'brick', 2, 4], ['2456', 'brick', 2, 6, '2456', ['44237']], ['3007', 'brick', 2, 8],
    ['3024', 'plate', 1, 1], ['3023', 'plate', 1, 2], ['3623', 'plate', 1, 3], ['3710', 'plate', 1, 4], ['3666', 'plate', 1, 6], ['3460', 'plate', 1, 8],
    ['3022', 'plate', 2, 2], ['3021', 'plate', 2, 3], ['3020', 'plate', 2, 4], ['3795', 'plate', 2, 6], ['3034', 'plate', 2, 8],
    ['3031', 'plate', 4, 4], ['3032', 'plate', 4, 6], ['3035', 'plate', 4, 8], ['3958', 'plate', 6, 6], ['3036', 'plate', 6, 8], ['41539', 'plate', 8, 8], ['91405', 'plate', 16, 16],
    ['3070b', 'tile', 1, 1], ['3069b', 'tile', 1, 2], ['63864', 'tile', 1, 3], ['2431', 'tile', 1, 4], ['6636', 'tile', 1, 6], ['4162', 'tile', 1, 8],
    ['3068b', 'tile', 2, 2], ['26603', 'tile', 2, 3], ['87079', 'tile', 2, 4],
    ['6141', 'round plate', 1, 1, '4073', ['4073']], ['98138', 'round tile', 1, 1]
  ];
  const PARTS = RAW.map(([id, kind, a, b, bl, alt]) => ({ id, kind, a, b, h: kind === 'brick' ? 3 : 1, bl: bl || id, alt: alt || [], studs: !kind.includes('tile'), name: `${kind[0].toUpperCase() + kind.slice(1)} ${a} × ${b}` }));
  const partById = new Map(PARTS.map(p => [p.id, p]));

  const elements = () => root.ELEMENTS || {};
  const hasCatalog = () => Object.keys(elements()).length > 0;
  // All known LEGO element numbers for a part in a color, newest first
  const elementIds = (pid, color) => (elements()[pid + '|' + color] || '').split(' ').filter(Boolean);
  const elementId = (pid, color) => elementIds(pid, color)[0] || '';
  const made = (pid, color) => !hasCatalog() || !!elementId(pid, color);

  // A piece is {p: part id, c: color id, x, y, z, r}. r = 1 turns the long side along x.
  const dims = b => { const p = partById.get(b.p); return b.r ? [p.b, p.a, p.h] : [p.a, p.b, p.h]; };
  const key = (x, y, z) => x + ',' + y + ',' + z;
  function eachCell(b, f) { const [w, d, h] = dims(b); for (let x = 0; x < w; x++) for (let y = 0; y < d; y++) for (let z = 0; z < h; z++) f(b.x + x, b.y + y, b.z + z); }
  function occupancy(list) { const m = new Map(); list.forEach((b, i) => eachCell(b, (x, y, z) => m.set(key(x, y, z), i))); return m; }

  // Turn single-stud cells into real pieces, with seams that overlap the layer below.
  // cells: [{x, y, z, kind, c}]; fixed: pieces already standing; stock: {"part|color": how many you own}, used first
  function pack(cells, opts = {}) {
    const stock = opts.stock ? { ...opts.stock } : null, maxLen = opts.maxLen || 8, out = [], fixed = opts.fixed || [], occ = occupancy(fixed);
    let seed = opts.seed || 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const groups = new Map();
    for (const q of cells) { const k = q.z + '|' + q.kind; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(q); }
    const order = [...groups.keys()].sort((a, b) => parseInt(a) - parseInt(b));
    let course = 0;
    for (const gk of order) {
      const list = groups.get(gk), [zs, kind] = gk.split('|'), z = +zs, left = new Map(list.map(q => [q.x + ',' + q.y, q.c]));
      const odd = (course++ + (opts.flip || 0)) % 2;
      list.sort((a, b) => odd ? a.x - b.x || a.y - b.y : a.y - b.y || a.x - b.x);
      const cand = PARTS.filter(p => p.kind === kind && p.b <= maxLen);
      const below = (x, y) => occ.get(key(x, y, z - 1));
      for (const q of list) {
        if (!left.has(q.x + ',' + q.y)) continue;
        let best = null;
        for (const p of cand) for (const r of p.a === p.b ? [0] : [0, 1]) {
          const w = r ? p.b : p.a, d = r ? p.a : p.b;
          let ok = true; const under = new Set();
          for (let i = 0; i < w && ok; i++) for (let j = 0; j < d; j++) {
            if (left.get((q.x + i) + ',' + (q.y + j)) !== q.c) { ok = false; break; }
            const u = below(q.x + i, q.y + j); if (u !== undefined) under.add(u);
          }
          if (!ok) continue;
          let s = w * d + 4 * Math.max(0, under.size - 1);
          if (p.b > 1 && p.a === 1) s += (odd ? !r : r) ? 7 : 0;
          const u1 = below(q.x + w - 1, q.y), u2 = below(q.x + w, q.y), v1 = below(q.x, q.y + d - 1), v2 = below(q.x, q.y + d);
          if (u1 !== undefined && u2 !== undefined && u1 !== u2) s -= 3;
          if (v1 !== undefined && v2 !== undefined && v1 !== v2) s -= 3;
          if (left.has((q.x + w) + ',' + q.y) && !left.has((q.x + w + 1) + ',' + q.y) && w > 1) s -= 2;
          if (left.has(q.x + ',' + (q.y + d)) && !left.has(q.x + ',' + (q.y + d + 1)) && d > 1) s -= 2;
          if (opts.jitter) s = s * (1 - rnd() * Math.min(.8, opts.jitter / 12)) + rnd() * opts.jitter;
          const own = stock && stock[p.id + '|' + q.c] > 0;
          if (own) s += 14; else if (!made(p.id, q.c)) s -= 1000;
          if (!best || s > best.s) best = { s, b: { p: p.id, c: q.c, x: q.x, y: q.y, z, r } };
        }
        if (!best) continue;
        if (stock) stock[best.b.p + '|' + best.b.c]--;
        out.push(best.b); const idx = fixed.length + out.length - 1;
        eachCell(best.b, (x, y, zz) => { occ.set(key(x, y, zz), idx); left.delete(x + ',' + y); });
      }
    }
    return out;
  }

  // Try several layouts and keep the first one that fully locks together (or the least loose one).
  function solve(cells, opts = {}, tries = 60) {
    let best = null, bl = 1e9;
    for (let t = 0; t < tries; t++) {
      const out = pack(cells, { ...opts, flip: t % 2, jitter: t < 2 ? 0 : 3 + t / 6, seed: 7919 * (t + 1) });
      const loose = check([...(opts.fixed || []), ...out]).loose.length;
      if (loose < bl) { bl = loose; best = out; }
      if (!loose) break;
    }
    return best;
  }

  // Boxes: {kind, x, y, z, w, d, layers, color}. Later boxes win over earlier ones; kind "empty" carves.
  function boxesToCells(boxes, fixed = []) {
    const taken = new Set(), cells = [];
    for (const b of fixed) eachCell(b, (x, y, z) => taken.add(key(x, y, z)));
    for (const b of [...boxes].reverse()) {
      const h = b.kind === 'brick' ? 3 : 1, L = Math.max(1, b.layers | 0 || 1);
      for (let l = 0; l < L; l++) for (let i = 0; i < b.w; i++) for (let j = 0; j < b.d; j++) {
        const x = b.x + i, y = b.y + j, z = b.z + l * h; let free = true;
        for (let k = 0; k < h; k++) if (taken.has(key(x, y, z + k))) free = false;
        if (!free) continue;
        for (let k = 0; k < h; k++) taken.add(key(x, y, z + k));
        if (b.kind !== 'empty') cells.push({ x, y, z, kind: b.kind, c: b.color });
      }
    }
    return cells;
  }
  const build = (boxes, opts = {}) => solve(boxesToCells(boxes, opts.fixed), opts);
  function repack(list, maxLen, stock) {
    const cells = [];
    for (const b of list) { const [w, d] = dims(b), k = partById.get(b.p).kind; for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) cells.push({ x: b.x + i, y: b.y + j, z: b.z, kind: k, c: b.c }); }
    return solve(cells, { maxLen, stock });
  }

  // Which pieces overlap, and which are not joined to the main body?
  function check(list) {
    const occ = new Map(), overlap = new Set();
    list.forEach((b, i) => eachCell(b, (x, y, z) => { const k = key(x, y, z); if (occ.has(k)) { overlap.add(i); overlap.add(occ.get(k)); } else occ.set(k, i); }));
    const par = list.map((_, i) => i), find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
    list.forEach((b, i) => {
      if (!partById.get(b.p).studs) return;
      const [w, d, h] = dims(b);
      for (let x = 0; x < w; x++) for (let y = 0; y < d; y++) { const j = occ.get(key(b.x + x, b.y + y, b.z + h)); if (j !== undefined && j !== i && list[j].z === b.z + h) par[find(i)] = find(j); }
    });
    const size = new Map(); list.forEach((_, i) => size.set(find(i), (size.get(find(i)) || 0) + 1));
    const main = [...size].sort((a, b) => b[1] - a[1])[0];
    const loose = main ? list.map((_, i) => i).filter(i => find(i) !== main[0]) : [];
    const unmade = list.map((_, i) => i).filter(i => !made(list[i].p, list[i].c));
    return { overlap: [...overlap], loose, unmade, ok: !overlap.size && !loose.length };
  }

  function bounds(list) {
    if (!list.length) return { x: 0, y: 0, z: 0, w: 0, d: 0, h: 0 };
    let a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
    for (const q of list) { const s = dims(q), o = [q.x, q.y, q.z]; for (let i = 0; i < 3; i++) { a[i] = Math.min(a[i], o[i]); b[i] = Math.max(b[i], o[i] + s[i]); } }
    return { x: a[0], y: a[1], z: a[2], w: b[0] - a[0], d: b[1] - a[1], h: b[2] - a[2] };
  }

  // ---- Templates ----
  // Optional o.colors = {front, back, sides, ledge, floor, pen} override main, accent and base for one area.
  const HOLDER = { type: 'holder', width: 12, depth: 2, front: 2, back: 4, main: 272, accent: 14, base: 0, pattern: 'stripe', maxLen: 8, pen: 'none', penWidth: 4, penHeight: 8, colors: {} };
  const CUP = { type: 'cup', width: 8, depth: 8, back: 9, main: 15, accent: 4, base: 0, pattern: 'stripe', maxLen: 8 };
  const AREAS = { front: 'main', back: 'main', sides: 'main', pen: 'main', ledge: 'accent', floor: 'base' };
  const areaColor = (o, k) => k in AREAS ? (o.colors && o.colors[k] !== undefined ? o.colors[k] : o[AREAS[k]]) : o[k];
  const hasPen = o => o.type === 'holder' && (o.pen === 'left' || o.pen === 'right');
  function template(o, stock) {
    const B = [], top = o.smooth === false ? 'plate' : 'tile', add = (kind, x, y, z, w, d, layers, color) => { if (w > 0 && d > 0) B.push({ kind, x, y, z, w, d, layers, color }); };
    if (o.type === 'holder') {
      const W = o.width + 2, D = o.depth + 4, front = o.front, back = Math.max(o.back, o.front), yb = D - 2, col = k => areaColor(o, k);
      const pw = hasPen(o) ? o.penWidth || 4 : 0, X = o.pen === 'left' ? pw : 0, px = X ? 0 : W;
      add('plate', 0, 0, 0, W + pw, D, 1, o.base);
      add(top, X, 0, 1, W, 1, 1, col('ledge')); add(top, X, D - 1, 1, W, 1, 1, col('ledge'));
      add('tile', X + 1, 2, 1, o.width, o.depth, 1, col('floor'));
      const hAt = y => y <= 1 ? front : y >= yb ? back : Math.round(front + (back - front) * (y - 1) / (yb - 1));
      const on = (x, y, k) => o.pattern === 'stripe' ? k === 1 : o.pattern === 'checker' ? ((x + y) >> 1) % 2 === k % 2 : false;
      const wall = (x, y, w, c) => {
        const h = hAt(y);
        for (let k = 0; k < h; k++) for (let i = 0; i < w; i++) add('brick', X + x + i, y, 1 + 3 * k, 1, 1, 1, on(x + i, 0, k) ? o.accent : c);
        add(top, X + x, y, 1 + 3 * h, w, 1, 1, c);
      };
      wall(0, 1, W, col('front')); wall(0, yb, W, col('back'));
      for (let y = 2; y < yb; y++) { wall(0, y, 1, col('sides')); wall(W - 1, y, 1, col('sides')); }
      if (pw) { // a hollow box for pens on the same base
        const h = o.penHeight || 8, c = col('pen'), z = 1 + 3 * h;
        for (let k = 0; k < h; k++) for (let x = 0; x < pw; x++) for (let y = 0; y < D; y++) if (!x || !y || x === pw - 1 || y === D - 1) add('brick', px + x, y, 1 + 3 * k, 1, 1, 1, on(x, y, k) ? o.accent : c);
        add(top, px, 0, z, pw, 1, 1, c); add(top, px, D - 1, z, pw, 1, 1, c); add(top, px, 1, z, 1, D - 2, 1, c); add(top, px + pw - 1, 1, z, 1, D - 2, 1, c);
      }
    } else if (o.type === 'cup') {
      const W = o.width, D = o.depth, h = o.back;
      add('plate', 0, 0, 0, W, D, 1, o.base);
      for (let k = 0; k < h; k++) for (let x = 0; x < W; x++) for (let y = 0; y < D; y++) {
        if (x && y && x < W - 1 && y < D - 1) continue;
        const on = o.pattern === 'stripe' ? k === h - 2 : o.pattern === 'checker' ? ((x + y) >> 1) % 2 === k % 2 : false;
        add('brick', x, y, 1 + 3 * k, 1, 1, 1, on ? o.accent : o.main);
      }
      const z = 1 + 3 * h; add(top, 0, 0, z, W, 1, 1, o.main); add(top, 0, D - 1, z, W, 1, 1, o.main); add(top, 0, 1, z, 1, D - 2, 1, o.main); add(top, W - 1, 1, z, 1, D - 2, 1, o.main);
    }
    const list = build(B, { maxLen: o.maxLen, stock });
    if (check(list).ok || !B.length) return list;
    // Still loose: stand everything on a second base plate layer so the seams overlap.
    const base = B[0], up = B.slice(1).map(q => ({ ...q, z: q.z + 1 }));
    return build([{ ...base, layers: 2 }, ...up], { maxLen: o.maxLen, stock });
  }

  // ---- Building order ----
  function steps(list, per = 8) {
    const idx = list.map((_, i) => i).sort((a, b) => { const A = list[a], Z = list[b]; return A.z - Z.z || partById.get(A.p).kind.localeCompare(partById.get(Z.p).kind) || Z.y - A.y || A.x - Z.x; });
    const out = []; let cur = [];
    for (const i of idx) { if (cur.length && (cur.length >= per || list[cur[0]].z !== list[i].z)) { out.push(cur); cur = []; } cur.push(i); }
    if (cur.length) out.push(cur);
    return out;
  }
  function bom(list) {
    const m = new Map();
    for (const b of list) { const k = b.p + '|' + b.c; m.set(k, (m.get(k) || 0) + 1); }
    return [...m].map(([k, qty]) => { const [p, c] = k.split('|'); return { key: k, part: partById.get(p), color: colorById.get(+c), qty }; })
      .sort((a, b) => PARTS.indexOf(a.part) - PARTS.indexOf(b.part) || a.color.name.localeCompare(b.color.name));
  }

  // ---- Mosaics ----
  function lab(r, g, b) {
    const f = v => { v /= 255; return v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92; }, R = f(r), G = f(g), B = f(b);
    const t = v => v > .008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116;
    const X = t((R * .4124 + G * .3576 + B * .1805) / .95047), Y = t(R * .2126 + G * .7152 + B * .0722), Z = t((R * .0193 + G * .1192 + B * .9505) / 1.08883);
    return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
  }
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const labs = new Map(COLORS.map(c => [c.id, lab(...rgb(c.hex))]));
  // px: RGBA pixels at stud resolution
  function quantize(px, w, h, o) {
    const run = pal => {
      const buf = new Float32Array(w * h * 3), out = new Array(w * h);
      for (let i = 0; i < w * h; i++) {
        let v = [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]].map(c => (c - 128) * (1 + o.contrast / 100) + 128 + o.brightness * 1.2);
        const g = v[0] * .3 + v[1] * .59 + v[2] * .11; v = v.map(c => g + (c - g) * (1 + o.saturation / 100));
        for (let k = 0; k < 3; k++) buf[i * 3 + k] = v[k];
      }
      const cl = v => v < 0 ? 0 : v > 255 ? 255 : v;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x, r = cl(buf[i * 3]), g = cl(buf[i * 3 + 1]), b = cl(buf[i * 3 + 2]), L = lab(r, g, b);
        let best = pal[0], bd = 1e9;
        for (const id of pal) { const q = labs.get(id), d = (L[0] - q[0]) ** 2 + (L[1] - q[1]) ** 2 + (L[2] - q[2]) ** 2; if (d < bd) { bd = d; best = id; } }
        out[i] = best;
        if (o.dither) {
          const c = rgb(colorById.get(best).hex), e = [r - c[0], g - c[1], b - c[2]];
          for (const [dx, dy, f] of [[1, 0, 7], [-1, 1, 3], [0, 1, 5], [1, 1, 1]]) { const X = x + dx, Y = y + dy; if (X >= 0 && X < w && Y < h) for (let k = 0; k < 3; k++) buf[(Y * w + X) * 3 + k] += e[k] * f / 16 * .8; }
        }
      }
      return out;
    };
    const kind = PARTS.find(p => p.kind === o.kind && p.b === 1).id;
    let pal = o.palette.filter(id => made(kind, id)); if (!pal.length) pal = [15, 0];
    const first = run(pal);
    const n = new Map(); first.forEach(c => n.set(c, (n.get(c) || 0) + 1));
    if (n.size <= o.maxColors) return first;
    return run([...n].sort((a, b) => b[1] - a[1]).slice(0, o.maxColors).map(e => e[0]));
  }
  // Face pieces at z 2, 16 × 16 plates at z 1, joining plates behind the seams at z 0
  function mosaicPieces(m) {
    const face = [], back = [];
    for (let sy = 0; sy < m.h; sy += 16) for (let sx = 0; sx < m.w; sx += 16) {
      back.push({ p: '91405', c: m.base, x: sx, y: sy, z: 1, r: 0 });
      if (sx) for (const o of [2, 8]) back.push({ p: '3795', c: m.base, x: sx - 1, y: sy + o, z: 0, r: 0 });
      if (sy) for (const o of [2, 8]) back.push({ p: '3795', c: m.base, x: sx + o, y: sy - 1, z: 0, r: 1 });
      const cells = [];
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) cells.push({ x: sx + x, y: sy + y, z: 2, kind: m.kind, c: m.cells[(sy + y) * m.w + sx + x] });
      face.push(...pack(cells, { maxLen: m.merge && !m.kind.includes('round') ? 8 : 1 }));
    }
    return { face, back, all: [...back, ...face] };
  }

  // ---- Bricks you own: {"part|color": quantity} ----
  const findPart = (kind, a, b) => PARTS.find(p => p.kind === kind && p.a === Math.min(a, b) && p.b === Math.max(a, b)) || null;
  // Adds have (already owned) and qty (still to buy) to each parts-list row
  const subtract = (rows, inv) => rows.map(r => { const have = Math.min(r.qty, inv[r.key] || 0); return { ...r, need: r.qty, have, qty: r.qty - have }; });
  const owned = (list, inv) => subtract(bom(list), inv).reduce((n, r) => n + r.have, 0);
  // Pick the wall, accent and base colors that use the most owned bricks
  function matchColors(o, inv) {
    const n = new Map(); for (const [k, q] of Object.entries(inv)) { const c = +k.split('|')[1]; n.set(c, (n.get(c) || 0) + q); }
    const own = [...n].sort((a, b) => b[1] - a[1]).slice(0, 10).map(q => q[0]); let best = { ...o, colors: {} };
    for (const k of ['main', 'accent', 'base']) {
      let top = owned(template(best, inv), inv), pick = best[k];
      for (const c of own) { if (k === 'accent' && c === best.main) continue; const s = owned(template({ ...best, [k]: c }, inv), inv); if (s > top) { top = s; pick = c; } }
      best = { ...best, [k]: pick };
    }
    return best;
  }
  // Turn Claude's reading of a photo into rows we can trust the shape of
  function readScan(v) {
    const rows = [], other = [];
    for (const q of Array.isArray(v && v.bricks) ? v.bricks.slice(0, 200) : []) {
      const n = Math.min(999, Math.round(+q.count)), p = findPart(String(q.type), +q.short, +q.long), c = findColor(q.color);
      if (!(n > 0)) continue;
      if (!p) { other.push(`${n} × ${String(q.color || '')} ${String(q.type || 'piece')} ${+q.short || '?'} × ${+q.long || '?'}`.slice(0, 80)); continue; }
      const color = c || colorById.get(71), old = rows.find(r => r.p === p.id && r.c === color.id), sure = q.sure !== false && !!c;
      if (old) { old.n += n; old.sure = old.sure && sure; } else rows.push({ p: p.id, c: color.id, n, sure });
    }
    for (const q of Array.isArray(v && v.other) ? v.other.slice(0, 40) : []) other.push(`${Math.max(1, Math.round(+q.count) || 1)} × ${String(q.what || 'piece')}`.slice(0, 80));
    return { rows, other };
  }

  // ---- Shopping files ----
  const legoCsv = (rows, ids = {}) => 'elementId,quantity\n' + rows.map(r => [ids[r.key] || elementId(r.part.id, r.color.id), r.qty]).filter(r => r[0]).map(r => r.join(',')).join('\n') + '\n';
  const brickLinkXml = rows => '<INVENTORY>\n' + rows.map(r => `<ITEM><ITEMTYPE>P</ITEMTYPE><ITEMID>${r.part.bl}</ITEMID><COLOR>${r.color.bl}</COLOR><MINQTY>${r.qty}</MINQTY></ITEM>`).join('\n') + '\n</INVENTORY>';
  const plainCsv = (rows, ids = {}) => 'Quantity,Part,Design number,Color,LEGO element ID,BrickLink part,BrickLink color\n' + rows.map(r => [r.qty, `"${r.part.name}"`, r.part.id, r.color.name, ids[r.key] || elementId(r.part.id, r.color.id), r.part.bl, r.color.bl].join(',')).join('\n') + '\n';

  root.Bricks = { COLORS, colorById, findColor, PARTS, partById, elementId, elementIds, hasCatalog, made, dims, eachCell, occupancy, key, pack, build, repack, check, bounds, HOLDER, CUP, AREAS, areaColor, hasPen, template, findPart, subtract, owned, matchColors, readScan, steps, bom, quantize, mosaicPieces, legoCsv, brickLinkXml, plainCsv };
})(typeof window === 'undefined' ? globalThis : window);
