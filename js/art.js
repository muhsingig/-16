/* Dayum Burgers — all food + brand art drawn as SVG strings. */
const Art = (() => {
  const W = 270, CX = 135;
  let uid = 0;

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const f = (n) => Math.round(n * 10) / 10;
  const svg = (w, h, body, extra = '') =>
    `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg" overflow="visible" ${extra}>${body}</svg>`;
  const cyl = (cx, top, bot, rx, ry) =>
    `M${cx - rx},${top}L${cx - rx},${bot}A${rx} ${ry} 0 0 0 ${cx + rx},${bot}L${cx + rx},${top}Z`;

  function closed(pts) {
    const n = pts.length;
    let d = '';
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      if (i === 0) d += `M${f(p1[0])},${f(p1[1])}`;
      d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])},${f(p2[1])}`;
    }
    return d + 'Z';
  }
  function open(pts) {
    let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, pts.length - 1)];
      d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])},${f(p2[1])}`;
    }
    return d;
  }
  function blob(cx, cy, rx, ry, R, o = {}) {
    const n = o.n || 48, j = o.j ?? 0.05, pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = 1 + (R() - 0.5) * 2 * j + (o.wave ? Math.sin(a * o.wave + (o.ph || 0)) * o.amp : 0);
      const x = cx + Math.cos(a) * rx * r;
      let y = cy + Math.sin(a) * ry * r;
      if (o.droop && Math.sin(a) > 0) y += Math.sin(a) * o.droop * (0.6 + R() * 0.8);
      pts.push([x, y]);
    }
    return closed(pts);
  }
  const extrude = (d, t, fill, step = 2) => {
    let s = '';
    for (let y = t; y > 0; y -= step) s += `<path d="${d}" transform="translate(0 ${f(y)})" fill="${fill}"/>`;
    return s;
  };
  const inEllipse = (R, cx, cy, rx, ry, k = 1) => {
    const a = R() * Math.PI * 2, r = Math.sqrt(R()) * k;
    return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r];
  };
  const grain = (id, slope, icpt, freq) => `
    <filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="2" seed="4" result="n"/>
      <feColorMatrix in="n" type="saturate" values="0" result="g"/>
      <feComponentTransfer in="g" result="g2">
        <feFuncR type="linear" slope="${slope}" intercept="${icpt}"/>
        <feFuncG type="linear" slope="${slope}" intercept="${icpt}"/>
        <feFuncB type="linear" slope="${slope}" intercept="${icpt}"/>
        <feFuncA type="linear" slope="0" intercept="1"/>
      </feComponentTransfer>
      <feComposite in="g2" in2="SourceGraphic" operator="in" result="m"/>
      <feBlend in="SourceGraphic" in2="m" mode="multiply"/>
    </filter>`;

  const defs = `<defs>
    <linearGradient id="gBunSide" x1="0" x2="1"><stop offset="0" stop-color="#5C240A"/><stop offset=".22" stop-color="#B8581A"/><stop offset=".42" stop-color="#E08A35"/><stop offset=".78" stop-color="#A44C14"/><stop offset="1" stop-color="#4E1E08"/></linearGradient>
    <radialGradient id="gBunCrumb" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#FCE7BE"/><stop offset=".7" stop-color="#F2C27A"/><stop offset="1" stop-color="#D08A40"/></radialGradient>
    <radialGradient id="gDome" cx=".34" cy=".2" r=".95"><stop offset="0" stop-color="#FFCB7D"/><stop offset=".2" stop-color="#F39A3E"/><stop offset=".52" stop-color="#D06E1E"/><stop offset=".82" stop-color="#9A4512"/><stop offset="1" stop-color="#5E250A"/></radialGradient>
    <radialGradient id="gPatty" cx=".45" cy=".4" r=".65"><stop offset="0" stop-color="#80431F"/><stop offset=".55" stop-color="#512511"/><stop offset="1" stop-color="#2A1206"/></radialGradient>
    <radialGradient id="gRaw" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#F2A2A0"/><stop offset=".6" stop-color="#D8676C"/><stop offset="1" stop-color="#A63F48"/></radialGradient>
    <radialGradient id="gChicken" cx=".42" cy=".35" r=".7"><stop offset="0" stop-color="#F8D07C"/><stop offset=".55" stop-color="#DA933A"/><stop offset="1" stop-color="#A65C1C"/></radialGradient>
    <linearGradient id="gCheese" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFDE4F"/><stop offset="1" stop-color="#F7A400"/></linearGradient>
    <radialGradient id="gLettuce" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#DDF2A0"/><stop offset=".45" stop-color="#9ACF4E"/><stop offset="1" stop-color="#4F8E1F"/></radialGradient>
    <linearGradient id="gFries" x1="0" x2="1"><stop offset="0" stop-color="#DE9A33"/><stop offset=".45" stop-color="#FFE394"/><stop offset="1" stop-color="#E9AE45"/></linearGradient>
    <radialGradient id="gWing" cx=".4" cy=".3" r=".75"><stop offset="0" stop-color="#F59A4A"/><stop offset=".55" stop-color="#C9461A"/><stop offset="1" stop-color="#7E2A0E"/></radialGradient>
    <linearGradient id="gPlastic" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".3" stop-color="#fff" stop-opacity=".06"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".22"/></linearGradient>
    <linearGradient id="gShade" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".38"/><stop offset=".2" stop-color="#fff" stop-opacity=".3"/><stop offset=".38" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></linearGradient>
    <linearGradient id="gPaper" x1="0" x2="1"><stop offset="0" stop-color="#D9D5CC"/><stop offset=".25" stop-color="#FFFFFF"/><stop offset=".55" stop-color="#F3F1EC"/><stop offset="1" stop-color="#C9C4BA"/></linearGradient>
    ${grain('grainSoft', 0.5, 0.74, 1.1)}
    ${grain('grainHard', 1.0, 0.5, 0.9)}
    <filter id="blur5" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
  </defs>`;

  /* ---------- the mascot: a shocked little face ---------- */
  const FACE_PATH = 'M50 5C79 5 93 23 93 50C93 80 77 95 50 95C23 95 7 80 7 50C7 23 21 5 50 5Z';
  function face(cx, cy, size, o = {}) {
    const s = size / 100, ink = o.ink || '#0B0B0C', fill = o.fill ?? '#EFE7D6', rot = o.rot ?? -8, sw = o.sw ?? 7;
    return `<g transform="translate(${f(cx - size / 2)} ${f(cy - size / 2)}) scale(${s}) rotate(${rot} 50 50)">
      <path d="${FACE_PATH}" fill="${fill}" stroke="${ink}" stroke-width="${sw}"/>
      <ellipse cx="36" cy="40" rx="6.5" ry="11" fill="${ink}"/>
      <ellipse cx="63" cy="38" rx="6.5" ry="11" fill="${ink}"/>
      <ellipse cx="49" cy="70" rx="9" ry="12" fill="${ink}"/>
    </g>`;
  }
  const faceSvg = (size = 100, o) => svg(100, 100, face(50, 50, 88, o), `width="${size}" height="${size}"`);

  /* ---------- burger layers (side / 3-4 view), 270 wide, centred on x=135 ---------- */
  const L = {};

  L.bunBottom = () => {
    const top = 30, bot = 58, rx = 112, ry = 30;
    const body = `
      <path d="${cyl(CX, top, bot, rx, ry)}" fill="url(#gBunSide)" filter="url(#grainSoft)"/>
      <ellipse cx="${CX}" cy="${top}" rx="${rx}" ry="${ry}" fill="url(#gBunCrumb)" filter="url(#grainSoft)"/>
      <ellipse cx="${CX}" cy="${top + 1}" rx="${rx - 4}" ry="${ry - 3}" fill="none" stroke="#C77A35" stroke-width="7" opacity=".5"/>
      <path d="M${CX - rx + 10},${bot + 6}Q${CX},${bot + ry + 8} ${CX + rx - 10},${bot + 6}" stroke="#fff" stroke-opacity=".18" stroke-width="3" fill="none"/>`;
    return { svg: svg(W, 96, body), h: 96, base: bot, top };
  };

  L.patty = (seed) => {
    const R = rng(seed), top = 26, t = 22;
    const lace = blob(CX, top + 3, 130, 37, R, { n: 120, j: 0.085 });
    const d = blob(CX, top, 118, 32, R, { n: 80, j: 0.04 });
    let bits = '';
    for (let i = 0; i < 52; i++) {
      const [x, y] = inEllipse(R, CX, top, 110, 28, 0.95);
      const light = R() > 0.5;
      bits += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(2 + R() * 5)}" ry="${f(1 + R() * 2)}" fill="${light ? '#A8642F' : '#1C0B04'}" opacity="${light ? 0.55 : 0.55}"/>`;
    }
    const body = `<path d="${lace}" fill="#3A1A0A" opacity=".85"/>` + extrude(d, t, '#241005') +
      `<path d="${d}" transform="translate(0 ${t / 2})" fill="#3A1A0A" opacity=".55"/>` +
      `<path d="${d}" fill="url(#gPatty)" filter="url(#grainHard)"/>` + bits;
    return { svg: svg(W, 96, body), h: 96, base: top + t, top };
  };

  L.chicken = (seed) => {
    const R = rng(seed), top = 28, t = 26;
    const d = blob(CX, top, 124, 34, R, { n: 90, j: 0.09 });
    let bumps = '';
    for (let i = 0; i < 90; i++) {
      const [x, y] = inEllipse(R, CX, top, 116, 30, 0.97);
      const r = 2 + R() * 6;
      bumps += `<ellipse cx="${f(x + 1)}" cy="${f(y + 1.5)}" rx="${f(r)}" ry="${f(r * 0.6)}" fill="#8A4A14" opacity=".45"/><ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(r)}" ry="${f(r * 0.6)}" fill="${R() > 0.5 ? '#F9D893' : '#E4A548'}"/>`;
    }
    let edge = '';
    for (let i = 0; i < 30; i++) {
      const a = Math.PI * (0.05 + R() * 0.9), x = CX + Math.cos(a) * 120, y = top + Math.sin(a) * 33 + 6 + R() * 14;
      edge += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(3 + R() * 5)}" fill="${R() > 0.5 ? '#C7792C' : '#A65C1C'}"/>`;
    }
    const body = extrude(d, t, '#94501A') + edge + `<path d="${d}" fill="url(#gChicken)" filter="url(#grainHard)"/>` + bumps;
    return { svg: svg(W, 100, body), h: 100, base: top + t, top };
  };

  L.cheese = (seed) => {
    const R = rng(seed);
    const pts = [[14, 31], [138, 9], [258, 29], [130, 53]];
    const d = `M${pts.map((p) => p.join(',')).join('L')}Z`;
    let drips = '';
    [[pts[0], pts[3]], [pts[3], pts[2]]].forEach(([a, b]) => {
      [0.22, 0.5, 0.78].forEach((tt) => {
        const x = a[0] + (b[0] - a[0]) * tt, y = a[1] + (b[1] - a[1]) * tt - 1;
        const len = 10 + R() * 26, w = 7 + R() * 6;
        drips += `<path d="M${f(x - w)},${f(y)}Q${f(x - w + 1)},${f(y + len)} ${f(x)},${f(y + len + 3)}Q${f(x + w - 1)},${f(y + len)} ${f(x + w)},${f(y)}Z" fill="url(#gCheese)"/>`;
      });
    });
    const tip = pts[3];
    drips += `<path d="M${tip[0] - 14},${tip[1] - 3}Q${tip[0] - 9},${tip[1] + 30} ${tip[0]},${tip[1] + 34}Q${tip[0] + 9},${tip[1] + 30} ${tip[0] + 14},${tip[1] - 3}Z" fill="url(#gCheese)"/>`;
    const body = extrude(d, 3, '#D98A00', 1) + drips +
      `<path d="${d}" fill="url(#gCheese)" stroke="#F6B21A" stroke-width="5" stroke-linejoin="round"/>` +
      `<path d="M40,30L136,13L232,29" fill="none" stroke="#FFF0A8" stroke-width="3" opacity=".5" stroke-linecap="round"/>`;
    return { svg: svg(W, 100, body), h: 100, base: 35, top: 30 };
  };

  L.onion = (seed) => {
    const R = rng(seed), top = 28;
    const cols = ['#5E2A0A', '#8A4416', '#B8702C', '#E0A85A', '#F2CF8C'];
    let s = `<path d="${blob(CX, top + 2, 108, 26, R, { n: 40, j: 0.08 })}" fill="#7A3A10" opacity=".55"/>`;
    for (let i = 0; i < 70; i++) {
      const [x, y] = inEllipse(R, CX, top, 106, 26, 1);
      const len = 10 + R() * 22, a = R() * Math.PI, bend = (R() - 0.5) * 14;
      const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len * 0.3;
      s += `<path d="M${f(x)},${f(y)}Q${f((x + x2) / 2 + bend)},${f((y + y2) / 2 - 4)} ${f(x2)},${f(y2)}" stroke="${cols[Math.floor(R() * cols.length)]}" stroke-width="${f(2.5 + R() * 2.5)}" stroke-linecap="round" fill="none"/>`;
    }
    return { svg: svg(W, 64, s), h: 64, base: top + 4, top };
  };

  L.pickle = (seed) => {
    const R = rng(seed);
    let body = '';
    const pos = [[70, 24], [128, 21], [190, 24], [96, 35], [160, 34], [222, 33], [46, 33]].sort((a, b) => a[1] - b[1]);
    pos.forEach(([x, y]) => {
      const rx = 22 + R() * 3, ry = 7;
      body += `<path d="${cyl(x, y, y + 5, rx, ry)}" fill="#4F6B12"/>`;
      body += `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#9AB43A" stroke="#5E7C16" stroke-width="2" stroke-dasharray="3 2"/>`;
      body += `<ellipse cx="${x}" cy="${y}" rx="${f(rx * 0.68)}" ry="${f(ry * 0.65)}" fill="#C8D46A"/>`;
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        body += `<ellipse cx="${f(x + Math.cos(a) * rx * 0.38)}" cy="${f(y + Math.sin(a) * ry * 0.35)}" rx="2" ry="1" fill="#F2F4C0"/>`;
      }
    });
    return { svg: svg(W, 55, body), h: 55, base: 33, top: 28 };
  };

  L.jalapeno = (seed) => {
    const R = rng(seed);
    let body = '';
    const pos = [];
    for (let i = 0; i < 9; i++) pos.push(inEllipse(R, CX, 28, 96, 18, 1));
    pos.sort((a, b) => a[1] - b[1]).forEach(([x, y]) => {
      const rx = 15 + R() * 3, ry = rx * 0.34;
      body += `<ellipse cx="${f(x)}" cy="${f(y + 2)}" rx="${f(rx)}" ry="${f(ry)}" fill="#1E5512"/>`;
      body += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="#D9E78F" stroke="#2F7A1C" stroke-width="5"/>`;
      body += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx * 0.38)}" ry="${f(ry * 0.4)}" fill="#F4F6D2"/>`;
      body += `<circle cx="${f(x - 4)}" cy="${f(y)}" r="1.4" fill="#FFF7CC"/><circle cx="${f(x + 4)}" cy="${f(y + 0.6)}" r="1.4" fill="#FFF7CC"/>`;
    });
    return { svg: svg(W, 55, body), h: 55, base: 32, top: 28 };
  };

  L.lettuce = (seed) => {
    const R = rng(seed), top = 28;
    const d = blob(CX, top, 128, 34, R, { n: 80, j: 0.035, wave: 11, amp: 0.06, ph: R() * 6, droop: 14 });
    let veins = '';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + R();
      const ex = CX + Math.cos(a) * 110, ey = top + Math.sin(a) * 28;
      veins += `<path d="M${CX},${top}Q${f((CX + ex) / 2 + 8)},${f((top + ey) / 2 - 4)} ${f(ex)},${f(ey)}" stroke="#E4F5B0" stroke-width="2.2" fill="none" opacity=".55"/>`;
    }
    const body = extrude(d, 9, '#477F1B', 1) + `<path d="${d}" fill="url(#gLettuce)"/>` +
      `<ellipse cx="${CX}" cy="${top}" rx="62" ry="15" fill="#EAF7C2" opacity=".35"/>` + veins;
    return { svg: svg(W, 80, body), h: 80, base: top + 9, top };
  };

  L.sauce = (seed, color) => {
    const R = rng(seed), top = 22, rx = 100, ry = 26;
    const pts = [];
    let up = true;
    for (let x = 42; x <= 228; x += 15 + R() * 6) {
      const k = Math.sqrt(Math.max(0, 1 - ((x - CX) / rx) ** 2));
      pts.push([x, top + (up ? -1 : 1) * ry * k * (0.55 + R() * 0.3)]);
      up = !up;
    }
    const d = open(pts);
    let drips = '';
    for (let i = 0; i < 3; i++) {
      const a = Math.PI * (0.25 + R() * 0.5);
      const x = CX + Math.cos(a) * rx * 0.95, y = top + Math.sin(a) * ry * 0.95;
      const len = 10 + R() * 16;
      drips += `<path class="drip" d="M${f(x - 5)},${f(y - 3)}Q${f(x - 5)},${f(y + len)} ${f(x)},${f(y + len + 3)}Q${f(x + 5)},${f(y + len)} ${f(x + 5)},${f(y - 3)}Z" fill="${color}"/>`;
    }
    const body = drips +
      `<path class="drizzle" d="${d}" pathLength="1" stroke-dasharray="1" stroke="${color}" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path class="drizzle" d="${d}" pathLength="1" stroke-dasharray="1" transform="translate(-1.5 -2.5)" stroke="#fff" stroke-opacity=".45" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
    return { svg: svg(W, 70, body), h: 70, base: top, top };
  };

  L.bunTop = () => {
    const cy = 96, rx = 118, ry = 28;
    const d = `M${CX - rx},${cy}C${CX - rx},${cy - 58} ${CX - 78},8 ${CX},8C${CX + 78},8 ${CX + rx},${cy - 58} ${CX + rx},${cy}A${rx} ${ry} 0 0 1 ${CX - rx},${cy}Z`;
    const body = `
      <ellipse cx="${CX}" cy="${cy + 3}" rx="${rx - 2}" ry="${ry}" fill="#C47E3C"/>
      <path d="${d}" fill="url(#gDome)" filter="url(#grainSoft)"/>
      <path d="M${CX - rx + 4},${cy}A${rx - 4} ${ry - 3} 0 0 0 ${CX + rx - 4},${cy}" fill="none" stroke="#4E1E08" stroke-width="6" opacity=".35"/>
      <ellipse cx="${CX - 26}" cy="36" rx="62" ry="18" fill="#fff" opacity=".32" filter="url(#blur5)"/>
      <ellipse cx="${CX - 40}" cy="30" rx="20" ry="5" fill="#fff" opacity=".55" transform="rotate(-12 ${CX - 40} 30)"/>
      <path d="M${CX + 40},${cy - 40}Q${CX + 80},${cy - 30} ${CX + 92},${cy - 8}" stroke="#fff" stroke-opacity=".16" stroke-width="6" fill="none" stroke-linecap="round"/>`;
    return { svg: svg(W, 130, body), h: 130, base: cy, top: cy };
  };

  function layer(key, seed = 1, color) {
    if (key.startsWith('sauce')) return L.sauce(seed, color);
    return L[key](seed);
  }

  // A whole burger as one static svg (same seating maths as the live builder).
  const SAUCE_COL = { 'sauce:dayum': '#F0C24B', 'sauce:hot': '#E2471B' };
  function stack(fill, seed = 7, o = {}) {
    const keys = o.buns === false ? fill : ['bunBottom', ...fill, 'bunTop'];
    const arts = keys.map((k, i) => layer(k, seed + i * 3, SAUCE_COL[k]));
    let seat = 0, maxTop = 0;
    const bottoms = arts.map((a, i) => {
      if (i === 0) seat = a.h - a.base;
      const b = seat - (a.h - a.base);
      maxTop = Math.max(maxTop, b + a.h);
      seat += a.base - a.top;
      return b;
    });
    const H = Math.ceil(maxTop + 10);
    const shadow = o.shadow === false ? '' : `<ellipse cx="${CX}" cy="${H - 22}" rx="120" ry="20" fill="#000" opacity=".35" filter="url(#blur5)"/>`;
    const body = shadow + arts.map((a, i) => a.svg.replace('<svg ', `<svg x="0" y="${f(H - bottoms[i] - a.h)}" `)).join('');
    return svg(W, H, body, `class="stack-art" role="img" aria-label="${o.label || 'Burger'}"`);
  }

  /* ---------- wrap paper (closes the burger) ---------- */
  function wrap(seed = 2) {
    const R = rng(seed), top = [];
    for (let x = 6; x <= 304; x += 16) top.push([x, 16 + (R() - 0.5) * 10 + Math.abs(x - 155) * 0.05]);
    const d = `M${top.map((p) => `${f(p[0])},${f(p[1])}`).join('L')}L290,108Q155,126 20,108Z`;
    let folds = '';
    for (let i = 0; i < 5; i++) {
      const x = 30 + R() * 250;
      folds += `<path d="M${f(x)},${f(22 + R() * 6)}L${f(x + (R() - 0.5) * 30)},${f(104 + R() * 8)}" stroke="#CFCAC0" stroke-width="1.4" opacity=".8"/>`;
    }
    const body = `<path d="${d}" fill="url(#gPaper)"/>${folds}
      ${face(156, 58, 46, { rot: -6, fill: '#fff', sw: 6 })}
      <text x="156" y="100" text-anchor="middle" font-family="Archivo,sans-serif" font-weight="900" font-size="9" letter-spacing="4" fill="#0B0B0C">DAYUM BURGERS</text>
      <path d="${d}" fill="url(#gShade)" opacity=".35"/>`;
    return svg(310, 126, body, 'class="wrap-art"');
  }

  /* ---------- top-down minis for the deli tubs ---------- */
  function scatter(R, n, cols, rows) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const c = i % cols, r = Math.floor(i / cols) % rows;
      out.push([14 + ((c + 0.5) / cols) * 122 + (R() - 0.5) * 16, 14 + ((r + 0.5) / rows) * 80 + (R() - 0.5) * 14]);
    }
    return out;
  }
  const MINI = {
    bun: () => [[42, 40], [108, 38], [76, 80]].map(([x, y]) =>
      `<circle cx="${x}" cy="${y + 3}" r="31" fill="#4E1E08" opacity=".5"/><circle cx="${x}" cy="${y}" r="31" fill="url(#gDome)" filter="url(#grainSoft)"/><ellipse cx="${x - 9}" cy="${y - 11}" rx="11" ry="6" fill="#fff" opacity=".4" transform="rotate(-30 ${x - 9} ${y - 11})"/>`).join(''),
    patty: (R) => [[44, 38], [106, 36], [46, 82], [108, 80]].map(([x, y]) => {
      let s = `<path d="${blob(x, y + 3, 25, 25, R, { j: 0.08 })}" fill="#8E2E38"/><path d="${blob(x, y, 25, 25, R, { j: 0.08 })}" fill="url(#gRaw)" filter="url(#grainHard)"/>`;
      for (let k = 0; k < 7; k++) { const [mx, my] = inEllipse(R, x, y, 18, 18); s += `<ellipse cx="${f(mx)}" cy="${f(my)}" rx="${f(2 + R() * 3)}" ry="1.4" fill="#FBE3E0" opacity=".7"/>`; }
      for (let k = 0; k < 2; k++) s += `<circle cx="${f(x + (R() - 0.5) * 10)}" cy="${f(y + (R() - 0.5) * 10)}" r="${f(9 + R() * 4)}" fill="none" stroke="#F3DDF1" stroke-width="2.4"/>`;
      return s;
    }).join(''),
    chicken: (R) => [[48, 40], [108, 44], [70, 84]].map(([x, y]) => {
      let s = `<path d="${blob(x, y + 3, 34, 26, R, { j: 0.12, n: 30 })}" fill="#8A4A14"/><path d="${blob(x, y, 34, 26, R, { j: 0.12, n: 30 })}" fill="url(#gChicken)" filter="url(#grainHard)"/>`;
      for (let k = 0; k < 14; k++) { const [bx, by] = inEllipse(R, x, y, 28, 20); s += `<circle cx="${f(bx)}" cy="${f(by)}" r="${f(1.5 + R() * 3)}" fill="${R() > 0.5 ? '#F9D893' : '#C7792C'}"/>`; }
      return s;
    }).join(''),
    cheese: (R) => [[50, 44], [96, 40], [62, 74], [104, 76]].map(([x, y]) => {
      const rot = f(R() * 40 - 20);
      return `<rect x="${x - 30}" y="${y - 30}" width="60" height="60" rx="3" transform="rotate(${rot} ${x} ${y})" fill="url(#gCheese)" stroke="#E39A00" stroke-width="1.5"/>`;
    }).join(''),
    onion: (R) => {
      const cols = ['#5E2A0A', '#8A4416', '#B8702C', '#E0A85A', '#F2CF8C'];
      let s = '<rect x="0" y="0" width="150" height="108" fill="#6E3410"/>';
      for (let i = 0; i < 120; i++) {
        const x = 10 + R() * 130, y = 10 + R() * 88, len = 8 + R() * 18, a = R() * Math.PI * 2;
        s += `<path d="M${f(x)},${f(y)}q${f(Math.cos(a) * len * 0.5 + 4)},${f(Math.sin(a) * len * 0.5 - 4)} ${f(Math.cos(a) * len)},${f(Math.sin(a) * len)}" stroke="${cols[Math.floor(R() * 5)]}" stroke-width="${f(2.5 + R() * 2)}" stroke-linecap="round" fill="none"/>`;
      }
      return s;
    },
    pickle: (R) => scatter(R, 16, 5, 4).map(([x, y]) => {
      let s = `<circle cx="${f(x)}" cy="${f(y)}" r="12" fill="#8FAA31" stroke="#5E7C16" stroke-width="1.8" stroke-dasharray="2.5 1.8"/><circle cx="${f(x)}" cy="${f(y)}" r="7.5" fill="#C7D36B"/>`;
      for (let k = 0; k < 4; k++) s += `<circle cx="${f(x + Math.cos(k * 1.57) * 4)}" cy="${f(y + Math.sin(k * 1.57) * 4)}" r="1.2" fill="#F2F4C0"/>`;
      return s;
    }).join(''),
    jalapeno: (R) => scatter(R, 18, 6, 3).map(([x, y]) =>
      `<circle cx="${f(x)}" cy="${f(y)}" r="10" fill="#DCE995" stroke="#2F7A1C" stroke-width="4.5"/><circle cx="${f(x)}" cy="${f(y)}" r="3.5" fill="#F4F6D2"/><circle cx="${f(x - 3)}" cy="${f(y + 2)}" r="1.3" fill="#FFF7CC"/>`).join(''),
    lettuce: (R) => scatter(R, 6, 3, 2).map(([x, y]) =>
      `<path d="${blob(x, y, 30, 26, R, { n: 40, j: 0.04, wave: 9, amp: 0.1, ph: R() * 6 })}" fill="url(#gLettuce)" stroke="#4E8C22" stroke-width="1.5"/><path d="M${f(x - 18)},${f(y + 6)}Q${f(x)},${f(y - 4)} ${f(x + 18)},${f(y - 8)}" stroke="#EAF7C2" stroke-width="2" fill="none" opacity=".7"/>`).join(''),
  };

  function tub(key, seed = 1) {
    const R = rng(seed), id = 'tc' + uid++;
    const body = `
      <rect x="2" y="2" width="146" height="104" rx="16" fill="rgba(200,206,212,.16)" stroke="rgba(255,255,255,.55)" stroke-width="2.5"/>
      <rect x="9" y="9" width="132" height="90" rx="11" fill="#1a1c1e"/>
      <clipPath id="${id}"><rect x="9" y="9" width="132" height="90" rx="11"/></clipPath>
      <g clip-path="url(#${id})">${MINI[key](R)}</g>
      <rect x="9" y="9" width="132" height="90" rx="11" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="2"/>
      <rect x="2" y="2" width="146" height="104" rx="16" fill="url(#gPlastic)"/>
      <path d="M16,8 L60,8" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`;
    return svg(150, 108, body, 'class="tub-art"');
  }

  /* ---------- squeeze bottles ---------- */
  function bottle(name, color) {
    const [a, b = ''] = name.toUpperCase().split(' ');
    const body = `
      <path d="M44,4 L52,4 L57,30 L39,30 Z" fill="#1b1b1c"/>
      <rect x="29" y="28" width="38" height="28" rx="6" fill="#1b1b1c"/>
      <rect x="29" y="28" width="38" height="28" rx="6" fill="url(#gShade)" opacity=".9"/>
      <rect x="25" y="53" width="46" height="9" rx="3" fill="#2a2a2c"/>
      <path d="M18,70 Q18,60 30,60 L66,60 Q78,60 78,70 L83,196 Q83,214 64,214 L32,214 Q13,214 13,196 Z" fill="${color}"/>
      <path d="M18,70 Q18,60 30,60 L66,60 Q78,60 78,70 L83,196 Q83,214 64,214 L32,214 Q13,214 13,196 Z" fill="url(#gShade)"/>
      <rect x="19" y="100" width="58" height="80" rx="8" fill="#0B0B0C"/>
      ${face(48, 124, 30, { fill: '#EFE7D6', sw: 6 })}
      <text x="48" y="158" text-anchor="middle" font-family="'Lilita One',sans-serif" font-size="12" fill="#1CF43A">${a}</text>
      <text x="48" y="171" text-anchor="middle" font-family="'Lilita One',sans-serif" font-size="12" fill="#1CF43A">${b}</text>
      <rect x="24" y="72" width="6" height="124" rx="3" fill="#fff" opacity=".35"/>`;
    return svg(96, 220, body, 'class="bottle-art"');
  }

  /* ---------- sides: cups + trays ---------- */
  const cup = (content) => `${content}
      <path d="M20,92 L140,92 L126,196 Q125,202 118,202 L42,202 Q35,202 34,196 Z" fill="#F6F4EF"/>
      <path d="M20,92 L140,92 L126,196 Q125,202 118,202 L42,202 Q35,202 34,196 Z" fill="url(#gShade)" opacity=".55"/>
      <path d="M22,104 L138,104 L136,118 L24,118 Z" fill="#1CF43A"/>
      <text x="80" y="115" text-anchor="middle" font-family="'Lilita One',sans-serif" font-size="11" letter-spacing="2" fill="#0B0B0C">DAYUMMMMM</text>
      ${face(80, 156, 44, { fill: '#fff', sw: 7 })}
      <ellipse cx="80" cy="92" rx="60" ry="5" fill="#BDB8AE"/>`;
  const tray = (content) => `${content}
      <path d="M8,128 L152,128 L138,196 Q137,202 130,202 L30,202 Q23,202 22,196 Z" fill="#F6F4EF"/>
      <path d="M8,128 L152,128 L138,196 Q137,202 130,202 L30,202 Q23,202 22,196 Z" fill="url(#gShade)" opacity=".5"/>
      <path d="M10,140 L150,140" stroke="#1CF43A" stroke-width="7"/>
      ${face(80, 172, 34, { fill: '#fff', sw: 7 })}
      <ellipse cx="80" cy="128" rx="72" ry="5" fill="#BDB8AE"/>`;
  function fries(R, dust) {
    let s = '';
    for (let i = 0; i < 18; i++) {
      const x = 30 + R() * 100, top = 10 + R() * 34, rot = f(-16 + R() * 32);
      s += `<g transform="rotate(${rot} ${f(x)} 100)"><rect x="${f(x - 5.5)}" y="${f(top)}" width="11" height="${f(100 - top)}" rx="2.5" fill="url(#gFries)"/><rect x="${f(x - 5.5)}" y="${f(top)}" width="11" height="5" rx="2.5" fill="#C9822A" opacity=".75"/></g>`;
    }
    for (let i = 0; i < 40; i++) s += `<circle cx="${f(28 + R() * 104)}" cy="${f(16 + R() * 72)}" r="${f(0.7 + R() * 1.2)}" fill="${dust}" opacity="${dust === '#fff' ? 0.9 : 0.85}"/>`;
    return s;
  }
  const SIDES = {
    fries: (R) => cup(fries(R, '#fff')),
    peri: (R) => cup(fries(R, '#C2261B')),
    tenders: (R) => {
      let s = '';
      [[42, 70, -24], [70, 58, -8], [98, 62, 10], [122, 76, 26], [82, 84, 2]].forEach(([x, y, rot]) => {
        const d = blob(x, y, 15, 46, R, { n: 26, j: 0.1 });
        s += `<g transform="rotate(${rot} ${x} ${y})"><path d="${d}" transform="translate(2 3)" fill="#8A4A14"/><path d="${d}" fill="url(#gChicken)" filter="url(#grainHard)"/>`;
        for (let k = 0; k < 10; k++) { const [bx, by] = inEllipse(R, x, y, 11, 40); s += `<circle cx="${f(bx)}" cy="${f(by)}" r="${f(1.5 + R() * 2.5)}" fill="${R() > 0.5 ? '#F9D893' : '#C7792C'}"/>`; }
        s += '</g>';
      });
      return tray(s);
    },
    wings: (R) => {
      let s = '';
      [[44, 96, -30], [80, 84, 10], [116, 98, 34], [62, 110, -6], [100, 112, 16]].forEach(([x, y, rot]) => {
        const d = `M${x - 26},${y}C${x - 28},${y - 22} ${x - 6},${y - 30} ${x + 8},${y - 18}C${x + 20},${y - 8} ${x + 30},${y - 4} ${x + 30},${y + 8}C${x + 30},${y + 22} ${x + 10},${y + 22} ${x - 2},${y + 18}C${x - 14},${y + 16} ${x - 24},${y + 14} ${x - 26},${y}Z`;
        s += `<g transform="rotate(${rot} ${x} ${y})"><path d="${d}" transform="translate(2 3)" fill="#5E1E08"/><path d="${d}" fill="url(#gWing)" filter="url(#grainHard)"/><ellipse cx="${x - 6}" cy="${y - 14}" rx="10" ry="3.5" fill="#fff" opacity=".45"/></g>`;
      });
      for (let i = 0; i < 18; i++) s += `<ellipse cx="${f(30 + R() * 100)}" cy="${f(70 + R() * 50)}" rx="2" ry="1" fill="#FFF3D6"/>`;
      return tray(s);
    },
  };
  const side = (key, seed = 3) => svg(160, 205, SIDES[key](rng(seed)), 'class="side-art"');

  /* ---------- drinks ---------- */
  const CANS = {
    coke: { body: '#E01E2B', ink: '#fff', label: 'COKE' },
    diet: { body: '#C9CDD2', ink: '#D41E2B', label: 'DIET COKE' },
    thums: { body: '#1C3F94', ink: '#fff', label: 'THUMS UP' },
  };
  function can(key) {
    const c = CANS[key];
    const body = `
      <rect x="6" y="10" width="52" height="104" rx="8" fill="${c.body}"/>
      <rect x="6" y="10" width="52" height="104" rx="8" fill="url(#gShade)"/>
      <ellipse cx="32" cy="12" rx="24" ry="6" fill="#D4D7DB"/><ellipse cx="32" cy="12" rx="17" ry="3.5" fill="#A8ADB3"/>
      <rect x="27" y="8" width="10" height="4" rx="2" fill="#8E949A"/>
      <text x="32" y="64" text-anchor="middle" font-family="Archivo,sans-serif" font-weight="900" font-size="${c.label.length > 6 ? 8.5 : 11}" letter-spacing="1" fill="${c.ink}" transform="rotate(-90 32 64)">${c.label}</text>
      <path d="M10,22 L10,104" stroke="#fff" stroke-opacity=".35" stroke-width="4" stroke-linecap="round"/>`;
    return svg(64, 120, body, 'class="can-art"');
  }

  /* ---------- word pops, in the IG caption style ---------- */
  function word(text) {
    const id = 'arc' + uid++;
    return `<svg viewBox="0 0 320 120" width="320" height="120"><path id="${id}" d="M20,108 Q160,0 300,108" fill="none"/>
      <text font-family="'Lilita One',sans-serif" font-size="${text.length > 8 ? 38 : 46}" fill="#1CF43A" stroke="#0B0B0C" stroke-width="7" paint-order="stroke" text-anchor="middle" letter-spacing="1"><textPath href="#${id}" startOffset="50%">${text}</textPath></text></svg>`;
  }

  /* ---------- backgrounds ---------- */
  const uri = (s) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
  const brushed = uri(`<svg xmlns='http://www.w3.org/2000/svg' width='900' height='900'><filter id='b'><feTurbulence type='fractalNoise' baseFrequency='0.0025 0.7' numOctaves='3' seed='2' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(#b)'/></svg>`);
  const linerFace = (x, y, s, r) => `<g transform='translate(${x} ${y}) scale(${s}) rotate(${r} 50 50)'><path d='${FACE_PATH}' fill='none' stroke='#cfcac1' stroke-width='7'/><ellipse cx='36' cy='40' rx='6.5' ry='11' fill='#cfcac1'/><ellipse cx='63' cy='38' rx='6.5' ry='11' fill='#cfcac1'/><ellipse cx='49' cy='70' rx='9' ry='12' fill='#cfcac1'/></g>`;
  const liner = uri(`<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><rect width='160' height='160' fill='#FAF9F6'/>${linerFace(14, 12, 0.34, -12)}${linerFace(96, 92, 0.34, 10)}<g fill='#d6d1c8' font-family='Arial Black,Arial,sans-serif' font-weight='900' font-size='11' letter-spacing='1'><text x='70' y='40' transform='rotate(-14 100 36)'>DAYUM</text><text x='8' y='122' transform='rotate(-14 40 118)'>DAYUM</text></g></svg>`);

  return { defs, layer, stack, tub, bottle, side, can, wrap, word, face, faceSvg, brushed, liner };
})();
