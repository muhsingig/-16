(() => {
  const { BRAND, BURGERS, SIDES, DRINKS, POSTS, byId, status, inr, priceLabel } = window.DAYUM;
  const postUrl = (code) => `https://www.instagram.com/p/${code}/`;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  $('#defs').innerHTML = Art.defs;
  document.documentElement.style.setProperty('--brushed', Art.brushed);
  document.documentElement.style.setProperty('--liner', Art.liner);

  /* ---------- brand facts into the page ---------- */
  $$('[data-face]').forEach((el) => (el.innerHTML = Art.faceSvg(+el.dataset.face, { rot: -8, sw: 7 })));
  $$('[data-brand]').forEach((el) => (el.textContent = BRAND[el.dataset.brand]));
  $$('[data-brand-href]').forEach((el) => (el.href = BRAND[el.dataset.brandHref]));
  const tel = 'tel:' + BRAND.phone.replace(/\s/g, '');
  $$('a[data-brand="phone"], a[data-tel]').forEach((el) => (el.href = tel));
  $$('[data-src-brand]').forEach((el) => (el.src = BRAND[el.dataset.srcBrand]));

  function paintStatus() {
    const st = status();
    $$('[data-status]').forEach((el) => {
      el.classList.toggle('open', st.open);
      el.querySelector('b').textContent = st.label;
      const sp = el.querySelector('span');
      if (sp) sp.textContent = st.detail;
    });
    $$('[data-status-text]').forEach((el) => (el.textContent = st.open ? `Open now, until ${BRAND.closeLabel}` : `Closed now, opens at ${BRAND.openLabel}`));
  }
  paintStatus();
  setInterval(paintStatus, 60000);

  /* ---------- menu ---------- */
  function addBtn(item) {
    const q = Bag.qtyOf(item.id);
    return q
      ? `<div class="stepper" role="group" aria-label="${item.name} in bag"><button data-q="${item.id}" data-d="-1" aria-label="One less ${item.name}">−</button><span>${q}</span><button data-q="${item.id}" data-d="1" aria-label="One more ${item.name}">+</button></div>`
      : `<button class="add" data-add-item="${item.id}">Add <span aria-hidden="true">+</span></button>`;
  }
  $('#burgers').innerHTML = BURGERS.map((b, i) => `
    <article class="bcard reveal" style="--d:${i * 70}ms">
      <div class="bcard-photo">
        <img src="${b.photo}" alt="${b.name}, from @getdayum" loading="lazy" width="720" height="900" />
      </div>
      <div class="bcard-body">
        <div class="bcard-top"><h3>${b.name}</h3><span class="price${b.price == null ? ' tbc' : ''}">${priceLabel(b.price)}</span></div>
        <p>${b.desc}</p>
        <div class="bcard-act">
          <span class="slot" data-slot="${b.id}">${addBtn(b)}</span>
          <a class="tweak" href="build.html?classic=${b.id}">Customise</a>
        </div>
      </div>
    </article>`).join('');
  $('#sides').innerHTML = SIDES.map((s, i) => `
    <article class="scard reveal" style="--d:${i * 60}ms">
      <div class="scard-art${s.photo ? ' photo' : ''}">${s.photo ? `<img src="${s.photo}" alt="${s.name}, from @getdayum" loading="lazy" width="480" height="600" />` : `<span class="fries-tile">${Art.faceSvg(40, { fill: '#fff', sw: 8 })}<b>Fries</b></span>`}</div>
      <div class="scard-body"><h4>${s.name}</h4><p>${s.desc}</p>
        <div class="scard-act"><span class="price">${inr(s.price)}</span><span class="slot" data-slot="${s.id}">${addBtn(s)}</span></div></div>
    </article>`).join('');
  $('#drinks').innerHTML = DRINKS.map((d, i) => `
    <article class="dcard reveal" style="--d:${i * 60}ms">
      <div class="dcard-art">${Art.can(d.id)}</div>
      <h4>${d.name}</h4><span class="price">${inr(d.price)}</span>
      <span class="slot" data-slot="${d.id}">${addBtn(d)}</span>
    </article>`).join('');

  const refreshSlots = () => $$('[data-slot]').forEach((s) => {
    const item = byId[s.dataset.slot];
    const html = addBtn(item);
    if (s.innerHTML !== html) {
      const hadFocus = s.contains(document.activeElement);
      s.innerHTML = html;
      if (hadFocus) (s.querySelector('[data-d="1"]') || s.querySelector('button'))?.focus();
    }
  });
  Bag.on(refreshSlots);

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-add-item]');
    if (!b) return;
    const item = byId[b.dataset.addItem];
    Bag.add({ id: item.id, name: item.name, price: item.price });
    snack(`${item.name} is in the bag.`, { label: 'View bag', fn: Bag.open });
  });

  /* ---------- snackbar ---------- */
  let snackT = 0;
  function snack(msg, action) {
    const el = $('#snack');
    el.innerHTML = `<span></span>`;
    el.firstChild.textContent = msg;
    if (action) {
      const btn = document.createElement('button');
      btn.textContent = action.label;
      btn.addEventListener('click', () => { el.classList.remove('show'); action.fn(); });
      el.appendChild(btn);
    }
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(snackT);
    snackT = setTimeout(() => el.classList.remove('show'), 3200);
  }

  /* ---------- how we smash ---------- */
  const STEPS = [
    { title: 'Ball it', text: 'Buff, rolled into a loose ball and crowned with thin-sliced onion.', img: 'assets/ig/step-ball.jpg', pos: '50% 70%' },
    { title: 'Smash it', text: 'Onto the flat-top at full heat and pressed hard and thin, so as much of it as possible browns.', img: 'assets/ig/step-smash.jpg', pos: '20% 80%' },
    { title: 'Lace it', text: 'Left alone until the edges crisp into brown, crackly lace. Cheddar on to melt.', img: 'assets/ig/step-lacey.jpg', pos: '50% 60%' },
    { title: 'Wrap it', text: 'Gherkins, Dayum sauce, brioche, then boxed and out the door.', img: 'assets/ig/step-wrap.jpg', pos: '50% 60%' },
  ];
  $('#steps').innerHTML = STEPS.map((s, i) => `
    <li class="step reveal" style="--d:${i * 90}ms">
      <div class="step-photo"><img src="${s.img}" alt="" loading="lazy" style="object-position:${s.pos}" /></div>
      <h3>${s.title}</h3><p>${s.text}</p>
    </li>`).join('');

  /* ---------- Instagram: their real posts ---------- */
  $('#igGrid').innerHTML = POSTS.map((p, i) => `
    <a class="ig-tile reveal" style="--d:${i * 50}ms" href="${postUrl(p.code)}" target="_blank" rel="noopener" aria-label="${p.alt} (opens Instagram)">
      <img src="${p.img}" alt="${p.alt}" loading="lazy" width="420" height="525" />
    </a>`).join('');

  /* ---------- builder demo: builds itself on a loop ---------- */
  const demo = $('#demoStack'), demoTag = $('#demoTag');
  const DEMOS = [
    { name: 'The Pali Hill Double Trouble', fill: ['patty', 'cheese', 'patty', 'cheese', 'onion', 'sauce:dayum'] },
    { name: 'The Carter Road Heatwave Smash', fill: ['lettuce', 'patty', 'cheese', 'jalapeno', 'jalapeno', 'sauce:hot'] },
    { name: 'The Bandstand Extra-Cheesy Smash', fill: ['patty', 'cheese', 'cheese', 'pickle', 'onion', 'sauce:dayum'] },
  ];
  let demoI = 0, demoTimer = 0, demoOn = false;
  function demoBuild() {
    const d = DEMOS[demoI++ % DEMOS.length];
    const keys = ['bunBottom', ...d.fill, 'bunTop'];
    demo.innerHTML = '';
    demoTag.classList.remove('show');
    let seat = 0, i = 0;
    const step = () => {
      if (!demoOn) return;
      if (i >= keys.length) {
        demoTag.innerHTML = `<b>${d.name}</b>`;
        demoTag.classList.add('show');
        demoTimer = setTimeout(demoBuild, 2600);
        return;
      }
      const k = keys[i];
      const a = Art.layer(k, 40 + i * 7, k === 'sauce:hot' ? '#E2471B' : '#F0C24B');
      if (i === 0) seat = a.h - a.base;
      const el = document.createElement('div');
      el.className = 'demo-layer';
      el.innerHTML = a.svg;
      el.style.bottom = seat - (a.h - a.base) + 'px';
      el.style.zIndex = i + 1;
      seat += a.base - a.top;
      demo.appendChild(el);
      if (!reduced) el.animate([{ transform: 'translateY(-120px)', opacity: 0 }, { transform: 'translateY(6px) scale(1.04,.92)', opacity: 1, offset: 0.7 }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.4,0,.6,1)' });
      i++;
      demoTimer = setTimeout(step, reduced ? 0 : 380);
    };
    step();
  }
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !demoOn) { demoOn = true; demoBuild(); }
    else if (!e.isIntersecting && demoOn) { demoOn = false; clearTimeout(demoTimer); }
  }, { threshold: 0.3 }).observe($('.build-demo'));

  /* ---------- footer name: fit the word to the content width ---------- */
  const word = $('.foot-word'), wordSpan = $('.foot-word span');
  const fitWord = () => {
    word.style.fontSize = '100px';
    word.style.fontSize = Math.floor((word.clientWidth / wordSpan.offsetWidth) * 100 * 0.995) + 'px';
  };
  fitWord();
  addEventListener('resize', fitWord);
  document.fonts?.ready.then(fitWord);

  /* ---------- reveal on scroll ---------- */
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach((el) => io.observe(el));

  /* ---------- nav ---------- */
  const nav = $('#nav'), toggle = $('#menuToggle');
  const onScroll = () => nav.classList.toggle('scrolled', scrollY > 20);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
  });
  $$('#links a').forEach((a) => a.addEventListener('click', () => { toggle.setAttribute('aria-expanded', 'false'); nav.classList.remove('open'); }));

  // returning from the builder with "#bag" opens the bag
  if (location.hash === '#bag') { history.replaceState(null, '', location.pathname); Bag.open(); }
})();
