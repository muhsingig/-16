(() => {
  const $ = (s) => document.querySelector(s);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- menu + brand facts live in js/data.js ---------- */
  const { BRAND, ING, SAUCE, BURGERS, SIDES, DRINKS } = window.DAYUM;
  const EXTRA = Object.fromEntries([
    ...SIDES.map((s) => [s.id, { ...s, kind: 'side' }]),
    ...DRINKS.map((d) => [d.id, { ...d, kind: 'can' }]),
  ]);
  const CLASSICS = Object.fromEntries(BURGERS.map((b) => [b.id, { ...b }]));
  const TICKETS = ['dayum', 'double', 'heatwave', 'growlin'];
  const MAX_LAYERS = 18;
  const phone = () => document.documentElement.clientWidth < 700 && document.documentElement.clientWidth / document.documentElement.clientHeight < 0.82;

  const state = { layers: [], extras: [], closed: false, building: false, seed: 11, history: [], order: 4000 + Math.floor(Math.random() * 5000), name: '', wrapEl: null };
  let S = 1;

  /* ---------- setup ---------- */
  $('#defs').innerHTML = Art.defs;
  document.documentElement.style.setProperty('--brushed', Art.brushed);
  document.documentElement.style.setProperty('--liner', Art.liner);
  $('#logoBadge').innerHTML = Art.faceSvg(44, { rot: -10, sw: 7 });
  $('#lidFace').innerHTML = Art.faceSvg(52, { fill: '#fff' });

  const stage = $('#stage'), stackInner = $('#stackInner'), burgerWell = $('#burgerWell');
  const box = $('#box'), toastEl = $('#toast'), receipt = $('#receipt'), paper = $('#paper');

  const make = (tag, cls, attrs, html) => {
    const el = document.createElement(tag);
    el.className = cls;
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    el.innerHTML = html;
    return el;
  };
  Object.entries(ING).forEach(([k, v], i) => {
    $('#tubs').appendChild(make('button', 'tub', { 'data-add': 'ing:' + k, 'aria-label': `Add ${v.name}` },
      Art.tub(k, i * 37 + 5) + `<span class="tape" style="--r:${((i % 3) - 1) * 1.6}deg">${v.name}${v.tag ? ` <em>${v.tag}</em>` : ''}</span>`));
  });
  Object.entries(SAUCE).forEach(([k, v], i) => {
    $('#sauces').appendChild(make('button', 'bottle', { 'data-add': 'sauce:' + k, 'aria-label': `Add ${v.name}` },
      Art.bottle(v.name, v.color) + `<span class="tape" style="--r:${i ? 2.5 : -2.5}deg">${v.name}${v.tag ? ` <em>${v.tag}</em>` : ''}</span>`));
  });
  TICKETS.map((k) => [k, CLASSICS[k]]).forEach(([k, v]) => {
    $('#tickets').appendChild(make('button', 'ticket', { 'data-classic': k, 'aria-label': `Build a ${v.name}` },
      `<span class="t-top"><b>${v.name}</b><span class="t-price">${v.price ? '₹' + v.price : 'TBC'}</span></span><small>${v.desc}</small>`));
  });
  Object.entries(EXTRA).forEach(([k, v], i) => {
    const isCan = v.kind === 'can';
    const el = make('button', isCan ? 'can' : 'cup', { 'data-add': 'extra:' + k, 'aria-label': `Add ${v.name}, ₹${v.price}` },
      (isCan ? Art.can(k) : Art.side(k, i * 13 + 3)) + `<span class="tape" style="--r:${(i % 2 ? 2 : -2)}deg">${v.name} <em>₹${v.price}</em></span>`);
    (isCan ? $('#cans') : $('#sideCups')).appendChild(el);
  });

  /* ---------- fit the design canvas to the window ---------- */
  // Three layouts: landscape (1440×900), tablet portrait (900×1600) and phone,
  // where the canvas is 430 wide and as tall as the screen allows.
  function fit() {
    const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
    const ph = phone(), port = !ph && vw / vh < 0.82;
    stage.classList.toggle('phone', ph);
    stage.classList.toggle('port', port);
    stage.classList.toggle('land', !port && !ph);
    if (ph) {
      S = Math.min(vw / 430, vh / 700);
      stage.style.height = vh / S + 'px';
    } else {
      const W = port ? 900 : 1440, H = port ? 1600 : 900;
      S = Math.min(vw / W, vh / H);
      stage.style.height = '';
    }
    stage.style.setProperty('--s', S);
    layout();
    renderExtras(null);
  }
  addEventListener('resize', fit);

  /* ---------- sound ---------- */
  let ac = null, muted = false;
  const audio = () => (ac ||= new (window.AudioContext || window.webkitAudioContext)());
  function tone(freq, to, dur, vol = 0.3, type = 'sine') {
    if (muted) return;
    const a = audio(), t = a.currentTime, o = a.createOscillator(), g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  function noise(dur, freq, q, vol, type = 'bandpass') {
    if (muted) return;
    const a = audio(), t = a.currentTime;
    const buf = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
    src.buffer = buf; fl.type = type; fl.frequency.value = freq; fl.Q.value = q;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(fl).connect(g).connect(a.destination);
    src.start(t);
  }
  const sfx = {
    pop: (p = 1) => tone(520 * p, 130 * p, 0.14, 0.32),
    smash: () => { tone(140, 50, 0.18, 0.5, 'triangle'); noise(0.9, 4200, 0.6, 0.1, 'highpass'); },
    squirt: () => { noise(0.42, 900, 1.4, 0.35); tone(300, 160, 0.3, 0.06, 'triangle'); },
    crunch: () => noise(0.18, 1800, 0.8, 0.35),
    clink: () => { tone(1800, 1700, 0.15, 0.12); tone(2400, 2300, 0.2, 0.06); },
    tick: () => noise(0.025, 3000, 2, 0.15),
    paper: () => noise(0.35, 2600, 0.5, 0.18),
    ding: () => { tone(880, 870, 0.5, 0.18); setTimeout(() => tone(1320, 1300, 0.6, 0.14), 110); },
    nope: () => tone(220, 150, 0.2, 0.2, 'square'),
  };
  $('#muteBtn').addEventListener('click', (e) => {
    muted = !muted;
    e.currentTarget.setAttribute('aria-pressed', String(muted));
    e.currentTarget.setAttribute('aria-label', muted ? 'Sound off' : 'Sound on');
  });

  /* ---------- pricing ---------- */
  const inr = (n) => '₹' + n.toLocaleString('en-IN');
  const counts = () => {
    const c = { patty: 0, chicken: 0, cheese: 0, jalapeno: 0, lettuce: 0, 'sauce:hot': 0 };
    state.layers.forEach((l) => { c[l.key] = (c[l.key] || 0) + 1; });
    return c;
  };
  const proteins = () => { const c = counts(); return c.patty + c.chicken; };
  function burgerPrice() {
    if (!state.layers.length) return 0;
    const hit = state.closed && matchClassic();
    if (hit && hit.price != null) return hit.price;
    const c = counts(), p = c.patty + c.chicken;
    let price = 199 + Math.max(0, p - 1) * 100;
    price += Math.max(0, c.cheese - Math.max(1, p)) * 30;
    price += (c.jalapeno + c.lettuce + c['sauce:hot']) * 10;
    return price;
  }
  const extrasPrice = () => state.extras.reduce((s, k) => s + EXTRA[k].price, 0);
  const total = () => burgerPrice() + extrasPrice();
  const hasBottom = () => state.layers.length > 0;

  function matchClassic() {
    const fill = state.layers.map((l) => l.key).filter((k) => !k.startsWith('bun')).sort().join();
    return Object.values(CLASSICS).find((c) => [...c.stack].sort().join() === fill);
  }
  function burgerName() {
    const hit = matchClassic();
    if (hit) return hit.name;
    const c = counts(), p = c.patty + c.chicken;
    const keys = state.layers.map((l) => l.key).join();
    let h = 0;
    for (const ch of keys) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const places = ['Carter Road', 'Pali Hill', 'Perry Cross', 'Bandstand', 'Hill Road', 'Chapel Road', 'Linking Road', 'Mount Mary', 'Waterfield', 'Khar Danda'];
    const noun = c.chicken && !c.patty ? (c.chicken > 1 ? 'Double Cluck' : 'Cluck') : (['Veg Stack', 'Smash', 'Double Trouble', 'Triple Dayum'][p] || 'Skyscraper');
    const adj = c.jalapeno || c['sauce:hot'] ? 'Heatwave ' : c.cheese > Math.max(1, p) ? 'Extra-Cheesy ' : '';
    return `The ${places[h % places.length]} ${adj}${noun}`;
  }

  /* ---------- stack layout ---------- */
  let stackTop = 0;
  function layout() {
    let seat = 0, maxTop = 0;
    state.layers.forEach((L, i) => {
      const a = L.art;
      if (i === 0) seat = a.h - a.base;
      const bottom = seat - (a.h - a.base);
      L.el.style.bottom = bottom + 'px';
      maxTop = Math.max(maxTop, bottom + a.h);
      seat += a.base - a.top;
    });
    const avail = burgerWell.offsetHeight + 150 - 36;
    const s = maxTop > avail ? avail / maxTop : 1;
    stackInner.style.transform = `scale(${s})`;
    stackTop = 36 + maxTop * s;
    $('#nameTag').style.bottom = stackTop + 6 + 'px';
  }

  /* ---------- motion helpers ---------- */
  function flyIn(el, from, done, { lift = 120, dur = 640 } = {}) {
    if (!from || reduced) { done && done(); return; }
    const t = el.getBoundingClientRect();
    el.style.visibility = 'hidden';
    const g = document.createElement('div');
    g.className = 'fly';
    g.innerHTML = el.innerHTML;
    Object.assign(g.style, { position: 'fixed', left: t.left + 'px', top: t.top + 'px', width: t.width + 'px', zIndex: 1000, pointerEvents: 'none' });
    document.body.appendChild(g);
    const dx = from.left + from.width / 2 - (t.left + t.width / 2);
    const dy = from.top + from.height / 2 - (t.top + t.height / 2);
    const k = Math.min(1, (from.width / t.width) * 1.1);
    g.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(${k}) rotate(-10deg)` },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - lift * S}px) scale(${(k + 1) / 2 + 0.08}) rotate(6deg)`, offset: 0.55 },
      { transform: `translate(0, ${-14 * S}px) scale(1.03) rotate(0deg)`, offset: 0.86 },
      { transform: 'none' },
    ], { duration: dur, easing: 'cubic-bezier(.3,.6,.35,1)' }).onfinish = () => { g.remove(); el.style.visibility = ''; done && done(); };
  }
  const squash = (el) => el && !reduced && el.animate([
    { transform: 'scale(1.08, .8)' }, { transform: 'scale(.97, 1.06)' }, { transform: 'none' },
  ], { duration: 300, easing: 'ease-out' });
  function jiggleStack() {
    if (reduced) return;
    state.layers.slice(0, -1).forEach((L, i, arr) => {
      L.el.animate([{ transform: 'none' }, { transform: `scaleY(${0.96 + (i / arr.length) * 0.02})` }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
    });
  }
  let lastPop = 0;
  function popWord(text, big = false) {
    if (reduced) return;
    const now = performance.now();
    if (!big && now - lastPop < 500) return;
    lastPop = now;
    const zone = $('.box-zone').getBoundingClientRect(), well = burgerWell.getBoundingClientRect();
    const el = make('div', 'pop-word', {}, Art.word(text));
    const x = (well.left + well.width / 2 - zone.left) / S;
    const y = (well.bottom - zone.top) / S - stackTop - 30 - 110;
    el.style.left = x + (Math.random() * 40 - 20) + 'px';
    el.style.top = y + 'px';
    $('#pops').appendChild(el);
    const r = (Math.random() * 10 - 5).toFixed(1);
    el.animate([
      { transform: `scale(.3) rotate(${r}deg)`, opacity: 0 },
      { transform: `scale(1.12) rotate(${r}deg)`, opacity: 1, offset: 0.25 },
      { transform: `scale(1) rotate(${r}deg)`, opacity: 1, offset: 0.7 },
      { transform: `translateY(-30px) scale(1) rotate(${r}deg)`, opacity: 0 },
    ], { duration: 1050, easing: 'cubic-bezier(.3,1.3,.5,1)' }).onfinish = () => el.remove();
  }

  /* ---------- burger actions ---------- */
  function pushLayer(key, from, done) {
    const seed = state.seed++;
    const color = key.startsWith('sauce:') ? SAUCE[key.slice(6)].color : null;
    const art = Art.layer(key, seed, color);
    const el = make('div', 'layer', {}, art.svg);
    el.style.zIndex = state.layers.length + 1;
    const L = { key, art, el };
    state.layers.push(L);
    state.history.push({ type: 'layer' });
    stackInner.appendChild(el);
    layout();
    update();

    if (key.startsWith('sauce:')) {
      sfx.squirt();
      if (!reduced) {
        el.querySelectorAll('.drizzle').forEach((p) => p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 700, easing: 'ease-out', fill: 'backwards' }));
        el.querySelectorAll('.drip').forEach((p, i) => p.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 420, delay: 380 + i * 90, easing: 'ease-out', fill: 'backwards' }));
      }
      popWord(key === 'sauce:hot' ? 'HEATWAVE' : 'SAUCED');
      done && done();
      return;
    }
    const land = () => {
      squash(el); jiggleStack();
      if (key === 'patty') { sfx.smash(); popWord(counts().patty > 1 ? 'LACEY' : 'SMASH'); }
      else if (key === 'chicken') { sfx.crunch(); popWord('GRRRRRR'); }
      else if (key === 'jalapeno') { sfx.pop(1.2); popWord('HEATWAVE'); }
      else sfx.pop(key === 'bunTop' ? 0.8 : 1 + Math.random() * 0.3);
      done && done();
    };
    if (from) flyIn(el, from, land);
    else if (reduced) land();
    else el.animate([{ transform: 'translateY(-140px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.5,0,.8,.4)' }).onfinish = land;
  }

  function addIngredient(key, from) {
    if (state.closed) { toast("It's wrapped already. Unwrap it?", { label: 'Unwrap', fn: openBurger }); sfx.nope(); wobble(); return; }
    if (state.layers.length >= MAX_LAYERS) { toast("That's a skyscraper. Tap the bun to close it."); sfx.nope(); wobble(); return; }
    if (key === 'bun') {
      if (!hasBottom()) { pushLayer('bunBottom', from); toast('Bun down. Now smash something on it.', undoAction()); }
      else if (!proteins()) { toast("No patty? That's a sandwich. Grab a smash ball."); sfx.nope(); wobble(); }
      else pushLayer('bunTop', from, closeBurger);
      return;
    }
    if (!hasBottom()) {
      pushLayer('bunBottom', null);
      setTimeout(() => pushLayer(key, from), reduced ? 0 : 240);
      toast(`Bun's down for you. ${ING[key].name} on.`, undoAction());
      return;
    }
    pushLayer(key, from);
    toast(`${ING[key].name} on · ${inr(burgerPrice())} so far`, undoAction());
  }

  function addSauce(key, src) {
    if (state.closed) { toast('Sauce goes inside, boss. Unwrap it?', { label: 'Unwrap', fn: openBurger }); sfx.nope(); return; }
    if (!hasBottom()) { toast('Start with a bun or a smash ball, then sauce it.'); sfx.nope(); wobble(); return; }
    if (state.layers.length >= MAX_LAYERS) { toast("That's a skyscraper. Tap the bun to close it."); sfx.nope(); return; }
    const go = () => { pushLayer('sauce:' + key); toast(`${SAUCE[key].name} on.`, undoAction()); };
    if (!src || reduced) return go();
    const art = src.querySelector('.bottle-art');
    const b = art.getBoundingClientRect();
    const top = state.layers[state.layers.length - 1].el.getBoundingClientRect();
    const tx = top.left + top.width / 2, ty = top.top - 40 * S;
    const dx = (tx - (b.left + b.width / 2)) / S, dy = (ty - (b.top + b.height / 2)) / S;
    src.style.zIndex = 50;
    art.animate([
      { transform: 'none' },
      { transform: `translate(${dx}px, ${dy}px) rotate(172deg)`, offset: 0.3 },
      { transform: `translate(${dx}px, ${dy}px) rotate(180deg) scale(.86, 1.02)`, offset: 0.42 },
      { transform: `translate(${dx + 26}px, ${dy}px) rotate(186deg) scale(.86, 1.02)`, offset: 0.66 },
      { transform: `translate(${dx}px, ${dy}px) rotate(180deg) scale(1)`, offset: 0.78 },
      { transform: 'none' },
    ], { duration: 1400, easing: 'cubic-bezier(.4,0,.3,1)' }).onfinish = () => { src.style.zIndex = ''; };
    setTimeout(go, 480);
  }

  function toggleExtra(key, from) {
    const had = state.extras.includes(key);
    state.history.push({ type: 'extra', prev: [...state.extras] });
    state.extras = had ? state.extras.filter((k) => k !== key) : [...state.extras, key];
    renderExtras(had ? null : key, from);
    update();
    if (receipt.classList.contains('open')) renderReceipt();
    toast(had ? `${EXTRA[key].name} out.` : `${EXTRA[key].name} in · ${inr(EXTRA[key].price)}`, undoAction());
  }
  function renderExtras(fresh, from) {
    const slot = $('#sideSlot');
    slot.innerHTML = '';
    const sides = state.extras.filter((k) => EXTRA[k].kind === 'side').length;
    const k = stage.classList.contains('phone') ? 0.52 : 1;
    const w = (sides <= 1 ? 170 : sides === 2 ? 128 : 96) * k;
    let newEl = null;
    state.extras.forEach((k, i) => {
      const isCan = EXTRA[k].kind === 'can';
      const el = make('div', 'side-item', {}, isCan ? Art.can(k) : Art.side(k, 99 + i));
      el.style.width = (isCan ? 50 * Math.max(k, 0.7) : w) + 'px';
      el.style.setProperty('--r', ((i % 2 ? 1 : -1) * (2 + (i % 3))) + 'deg');
      slot.appendChild(el);
      if (k === fresh) newEl = el;
    });
    document.querySelectorAll('[data-add^="extra:"]').forEach((c) => c.classList.toggle('picked', state.extras.includes(c.dataset.add.slice(6))));
    if (newEl) flyIn(newEl, from, () => { squash(newEl); EXTRA[fresh].kind === 'can' ? sfx.clink() : sfx.pop(0.9); });
  }

  function addWrap() {
    const el = make('div', 'wrap', {}, Art.wrap(state.seed));
    state.wrapEl = el;
    stackInner.appendChild(el);
    layout();
    sfx.paper();
    if (!reduced) el.animate([{ transform: 'translateY(90px) scaleY(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.3,1.3,.5,1)' });
  }
  function removeWrap() {
    if (!state.wrapEl) return;
    const el = state.wrapEl;
    state.wrapEl = null;
    if (reduced) el.remove();
    else el.animate([{ opacity: 1 }, { transform: 'translateY(80px)', opacity: 0 }], { duration: 240 }).onfinish = () => el.remove();
  }

  function closeBurger() {
    state.closed = true;
    state.name = burgerName();
    const tag = $('#nameTag');
    tag.innerHTML = `Meet <b>${state.name}</b>`;
    tag.classList.add('show');
    setTimeout(addWrap, reduced ? 0 : 280);
    setTimeout(() => popWord('WRAPPED', true), 420);
    update();
    sfx.ding();
    splash();
    toast(`${state.name}, wrapped and ready.`, undoAction());
    setTimeout(() => { if (!receipt.classList.contains('open')) openReceipt(); }, state.building ? 1500 : 1300);
  }
  function openBurger() {
    const last = state.layers[state.layers.length - 1];
    if (last && last.key === 'bunTop') undo();
  }
  function splash() {
    if (reduced) return;
    $('#splash').animate([
      { transform: 'translate(-50%,-50%) scale(.95)', opacity: 0 },
      { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0.2 },
      { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0.7 },
      { transform: 'translate(-50%,-56%) scale(1)', opacity: 0 },
    ], { duration: 1100, easing: 'cubic-bezier(.2,.9,.3,1)' });
  }
  function wobble() {
    if (reduced) return;
    box.animate([{ transform: 'none' }, { transform: 'translateX(-8px) rotate(-.6deg)' }, { transform: 'translateX(7px) rotate(.5deg)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], { duration: 380 });
  }

  function removeTopLayer() {
    const L = state.layers.pop();
    if (!L) return;
    if (L.key === 'bunTop') { state.closed = false; $('#nameTag').classList.remove('show'); removeWrap(); }
    if (reduced) L.el.remove();
    else L.el.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-60px) rotate(-6deg)', opacity: 0 }], { duration: 220, easing: 'cubic-bezier(.2,.9,.3,1)' }).onfinish = () => L.el.remove();
  }
  function undo() {
    if (state.building) return;
    const h = state.history.pop();
    if (!h) return;
    if (h.type === 'extra') { state.extras = h.prev; renderExtras(null); }
    else removeTopLayer();
    sfx.pop(0.7);
    layout();
    update();
    if (receipt.classList.contains('open')) renderReceipt();
  }
  const undoAction = () => ({ label: 'Undo', fn: undo });

  function clearBurger() {
    state.layers.forEach((L) => L.el.remove());
    removeWrap();
    state.layers = [];
    state.closed = false;
    state.history = state.history.filter((h) => h.type !== 'layer');
    $('#nameTag').classList.remove('show');
    layout();
  }
  function reset() {
    clearBurger();
    Object.assign(state, { extras: [], history: [], name: '', order: state.order + 1 });
    renderExtras(null);
    closeReceipt();
    update();
    toast('Fresh box. Go again.');
  }

  function buildClassic(key) {
    if (state.building) return;
    const c = CLASSICS[key];
    closeReceipt();
    clearBurger();
    state.building = true;
    toast(`One ${c.name}, coming right up…`);
    const seq = ['bunBottom', ...c.stack, 'bunTop'];
    const gap = reduced ? 0 : 330;
    seq.forEach((k, i) => setTimeout(() => {
      if (k === 'bunTop') pushLayer('bunTop', null, () => { closeBurger(); state.building = false; });
      else pushLayer(k, null);
    }, i * gap));
  }

  /* ---------- UI state ---------- */
  let lastTotal = 0;
  function update() {
    const t = total();
    if (t !== lastTotal) {
      const c = $('#reviewBtn');
      c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump');
      lastTotal = t;
    }
    $('#burgerHint').classList.toggle('gone', state.layers.length > 0);
    $('#sideHint').classList.toggle('gone', state.extras.length > 0);
    burgerWell.classList.toggle('filled', state.layers.length > 0);
    const rb = $('#reviewBtn');
    rb.classList.toggle('on', t > 0 && !receipt.classList.contains('open'));
    rb.textContent = state.closed ? `Print my bill · ${inr(t)}` : `Review · ${inr(t)}`;
  }

  let toastTimer = 0;
  function toast(msg, action) {
    toastEl.innerHTML = '';
    const span = document.createElement('span');
    span.textContent = msg;
    toastEl.appendChild(span);
    if (action) {
      const b = document.createElement('button');
      b.textContent = action.label;
      b.addEventListener('click', action.fn);
      toastEl.appendChild(b);
    }
    toastEl.classList.remove('show'); void toastEl.offsetWidth; toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3400);
  }

  /* ---------- receipt ---------- */
  const canCheckout = () => total() > 0 && (state.layers.length === 0 || state.closed);
  function buildSummary() {
    const c = {};
    state.layers.forEach((l) => {
      if (l.key.startsWith('bun')) return;
      const n = l.key.startsWith('sauce:') ? SAUCE[l.key.slice(6)].name.toLowerCase() : ING[l.key].short;
      c[n] = (c[n] || 0) + 1;
    });
    return Object.entries(c).map(([n, q]) => (q > 1 ? `${q}× ${n}` : n)).join(', ');
  }
  function renderReceipt() {
    const rows = [];
    if (state.layers.length) rows.push({ name: state.closed ? state.name : 'Burger (still open)', sub: buildSummary(), price: burgerPrice() });
    const ex = {};
    state.extras.forEach((k) => (ex[k] = (ex[k] || 0) + 1));
    Object.entries(ex).forEach(([k, q]) => rows.push({ name: `${q} × ${EXTRA[k].name}`, price: EXTRA[k].price * q }));
    const sub = total();
    const now = new Date();
    const when = now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) + ' · ' + now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    paper.innerHTML = `
      <div class="r-head">${Art.faceSvg(38, { fill: '#fff' })}<b>DAYUM BURGERS</b><span>Perry Cross Rd · Bandra West</span><span>${when} · Order #${state.order}</span></div>
      <div class="r-rule"></div>
      <ul class="r-lines">${rows.map((r) => `<li><span>${r.name}${r.sub ? `<small>${r.sub}</small>` : ''}</span><span>${r.price.toFixed(2)}</span></li>`).join('') || '<li><span>Nothing yet</span><span>0.00</span></li>'}</ul>
      <div class="r-rule"></div>
      <div class="r-total"><span>Total</span><span>${inr(sub)}${matchTBC() ? '+' : ''}</span></div>
      <p class="r-sub">Taxes and delivery get confirmed on WhatsApp.</p>
      <div class="r-actions">
        <button class="pill green" id="checkoutBtn" ${canCheckout() ? '' : 'disabled'}>${canCheckout() ? 'Add to bag' : 'Close the bun first'}</button>
        <button class="r-back" id="backBtn">← Back to building</button>
      </div>
      <p class="r-note">Get yo' Dayum Burgers. Thank you, come hungry.</p>
      <div class="stamp">In the bag<small>Ready to order</small></div>`;
    $('#checkoutBtn').addEventListener('click', checkout);
    $('#backBtn').addEventListener('click', closeReceipt);
  }
  function openReceipt() {
    renderReceipt();
    receipt.classList.add('open');
    receipt.setAttribute('aria-hidden', 'false');
    update();
    if (reduced) return;
    paper.animate([{ clipPath: 'inset(0 0 100% 0)', transform: 'translateY(-40px)' }, { clipPath: 'inset(0 0 0 0)', transform: 'none' }], { duration: 1100, easing: 'steps(14, end)' });
    for (let i = 0; i < 14; i++) setTimeout(sfx.tick, i * 78);
  }
  function closeReceipt() {
    receipt.classList.remove('open');
    receipt.setAttribute('aria-hidden', 'true');
    paper.classList.remove('done');
    update();
  }
  // A burger that matches a menu classic goes in as that classic (its listed price);
  // anything else goes in as a custom build at the builder's estimated price.
  function matchTBC() { const hit = state.layers.length && matchClassic(); return !!(hit && hit.price == null); }
  function checkout() {
    if (!canCheckout()) return;
    if (state.layers.length) {
      const hit = matchClassic();
      if (hit) Bag.add({ id: hit.id, name: hit.name, price: hit.price });
      else Bag.add({ id: 'c' + Date.now().toString(36), name: state.name, sub: buildSummary(), price: burgerPrice(), custom: true });
    }
    state.extras.forEach((k) => Bag.add({ id: k, name: EXTRA[k].name, price: EXTRA[k].price }));
    paper.classList.add('done');
    sfx.smash();
    setTimeout(sfx.ding, 250);
    const btn = $('#checkoutBtn');
    btn.textContent = `View bag · ${Bag.count()} item${Bag.count() > 1 ? 's' : ''}`;
    btn.removeEventListener('click', checkout);
    btn.addEventListener('click', () => { reset(); Bag.open(); });
    const back = $('#backBtn');
    back.textContent = 'Build another one';
    back.removeEventListener('click', closeReceipt);
    back.addEventListener('click', reset);
    paper.querySelector('.r-note').textContent = "In your bag. Check out on WhatsApp whenever you're ready.";
  }

  /* ---------- modals ---------- */
  const MODALS = {
    find: () => `
      <h3 id="modalTitle">Find us</h3>
      <ul class="find-list">
        <li><b>Address</b>${BRAND.address}</li>
        <li><b>Hours</b>${BRAND.hours}</li>
        <li><b>Delivery</b>Around Bandra, straight from us. Further out, order on Zomato.</li>
        <li><b>Call</b><a href="tel:${BRAND.phone.replace(/\s/g, '')}">${BRAND.phone}</a></li>
      </ul>
      <div class="row">
        <a class="pill green" href="${BRAND.maps}" target="_blank" rel="noopener">Get directions</a>
        <a class="pill dark" href="${BRAND.instagram}" target="_blank" rel="noopener">Instagram</a>
        <a class="pill dark" href="${BRAND.zomato}" target="_blank" rel="noopener">Zomato</a>
      </div>`,
  };
  let lastFocus = null;
  function openModal(name) {
    lastFocus = document.activeElement;
    $('#modalBody').innerHTML = MODALS[name]();
    $('#modal').hidden = false;
    $('#modalClose').focus();
  }
  function closeModal() {
    $('#modal').hidden = true;
    lastFocus && lastFocus.focus();
  }
  document.querySelectorAll('[data-modal]').forEach((b) => b.addEventListener('click', () => openModal(b.dataset.modal)));
  $('#modalClose').addEventListener('click', closeModal);
  $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });

  $('#reviewBtn').addEventListener('click', openReceipt);
  document.querySelectorAll('[data-classic]').forEach((b) => b.addEventListener('click', () => buildClassic(b.dataset.classic)));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (!$('#modal').hidden) closeModal(); else if (receipt.classList.contains('open')) closeReceipt(); }
    if ((e.key === 'z' && (e.ctrlKey || e.metaKey)) || (e.key === 'Backspace' && e.target === document.body)) { e.preventDefault(); undo(); }
  });

  /* ---------- phone shelves ---------- */
  function setTab(name) {
    stage.dataset.tab = name;
    document.querySelectorAll('.tabs [data-tab]').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === name)));
  }
  document.querySelectorAll('.tabs [data-tab]').forEach((t) => t.addEventListener('click', () => setTab(t.dataset.tab)));
  setTab('stack');

  /* ---------- tap / drag ---------- */
  function act(spec, from, src) {
    if (state.building) return;
    const [kind, key] = spec.split(':');
    if (kind === 'ing') addIngredient(key, from);
    else if (kind === 'sauce') addSauce(key, src);
    else toggleExtra(key, from);
  }
  function makeGhost(spec) {
    const [kind, key] = spec.split(':');
    const g = make('div', 'ghost', {}, '');
    let w;
    if (kind === 'ing') {
      const k = key === 'bun' ? (hasBottom() && !state.closed && proteins() ? 'bunTop' : 'bunBottom') : key;
      g.innerHTML = Art.layer(k, 5).svg; w = 270 * 0.75;
    } else if (kind === 'sauce') { g.innerHTML = Art.bottle(SAUCE[key].name, SAUCE[key].color); w = 78; }
    else if (EXTRA[key].kind === 'can') { g.innerHTML = Art.can(key); w = 52; }
    else { g.innerHTML = Art.side(key, 99); w = 124; }
    g.style.width = w * S + 'px';
    return g;
  }
  const overBox = (x, y) => {
    const r = box.getBoundingClientRect(), pad = 30 * S;
    return x > r.left - pad && x < r.right + pad && y > r.top - 120 * S && y < r.bottom + pad;
  };
  let drag = null;
  document.addEventListener('pointerdown', (e) => {
    const src = e.target.closest('[data-add]');
    if (!src || e.button > 0) return;
    drag = { src, spec: src.dataset.add, x: e.clientX, y: e.clientY, moved: false };
    audio().resume?.();
  });
  document.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (!drag.moved) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) < 8) return;
      // on the phone shelf a sideways swipe scrolls; only an upward pull drags
      if (stage.classList.contains('phone') && Math.abs(dx) > Math.abs(dy)) { drag = null; return; }
      drag.moved = true;
      drag.ghost = makeGhost(drag.spec);
      document.body.appendChild(drag.ghost);
      document.body.classList.add('dragging');
      drag.src.classList.add('is-source');
    }
    const g = drag.ghost;
    g.style.transform = `translate(${e.clientX - g.offsetWidth / 2}px, ${e.clientY - g.offsetHeight / 2}px) rotate(-6deg)`;
    box.classList.toggle('hot', overBox(e.clientX, e.clientY));
  });
  function endDrag(e, cancelled) {
    if (!drag) return;
    const d = drag;
    drag = null;
    box.classList.remove('hot');
    document.body.classList.remove('dragging');
    d.src.classList.remove('is-source');
    if (!d.moved) { if (!cancelled) act(d.spec, d.src.querySelector('svg').getBoundingClientRect(), d.src); return; }
    if (!cancelled && overBox(e.clientX, e.clientY)) {
      const r = d.ghost.getBoundingClientRect();
      d.ghost.remove();
      act(d.spec, r, null);
    } else {
      const s = d.src.getBoundingClientRect(), g = d.ghost.getBoundingClientRect();
      d.ghost.animate([{ opacity: 1 }, { transform: `translate(${s.left + s.width / 2 - g.width / 2}px, ${s.top + s.height / 3 - g.height / 2}px) scale(.6)`, opacity: 0 }], { duration: 240, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' }).onfinish = () => d.ghost.remove();
    }
  }
  document.addEventListener('pointerup', (e) => endDrag(e, false));
  document.addEventListener('pointercancel', (e) => endDrag(e, true));
  // keyboard activation (Enter / Space) arrives as a click with detail 0
  document.addEventListener('click', (e) => {
    const src = e.target.closest('[data-add]');
    if (src && e.detail === 0) act(src.dataset.add, src.querySelector('svg').getBoundingClientRect(), src);
  });

  fit();
  update();
  document.fonts?.ready.then(layout);
  const want = new URLSearchParams(location.search).get('classic');
  if (want && CLASSICS[want]) setTimeout(() => buildClassic(want), reduced ? 0 : 500);
})();
