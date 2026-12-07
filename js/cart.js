/* The bag: shared by every page, kept in localStorage, checked out over WhatsApp. */
window.Bag = (() => {
  const { BRAND, inr, priceLabel, status } = window.DAYUM;
  const KEY = 'dayum-bag-v1', DETAILS = 'dayum-details-v1';
  const subs = [];
  let items = load();

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch {}
    emit();
  }
  function emit() { subs.forEach((fn) => fn(api)); render(); }

  /* ---------- data ---------- */
  // item: { id, name, price (number | null = TBC), qty, sub?, custom? }
  function add(item, qty = 1) {
    const hit = !item.custom && items.find((i) => i.id === item.id);
    if (hit) hit.qty += qty;
    else items.push({ ...item, qty });
    save();
    document.querySelectorAll('[data-bag-open]').forEach((b) => { b.classList.remove('bumped'); void b.offsetWidth; b.classList.add('bumped'); });
  }
  function setQty(id, qty) {
    const hit = items.find((i) => i.id === id);
    if (!hit) return;
    if (qty <= 0) items = items.filter((i) => i.id !== id);
    else hit.qty = Math.min(qty, 20);
    save();
  }
  const qtyOf = (id) => (items.find((i) => i.id === id) || {}).qty || 0;
  const count = () => items.reduce((s, i) => s + i.qty, 0);
  const total = () => items.reduce((s, i) => s + (i.price || 0) * i.qty, 0);
  const hasTBC = () => items.some((i) => i.price == null);
  const clear = () => { items = []; save(); };

  /* ---------- drawer ---------- */
  const root = document.createElement('div');
  root.className = 'bag';
  root.hidden = true;
  root.innerHTML = `
    <div class="bag-scrim" data-bag-close></div>
    <aside class="bag-panel" role="dialog" aria-modal="true" aria-labelledby="bagTitle">
      <header class="bag-head">
        <h2 id="bagTitle">Your bag</h2>
        <button class="bag-x" data-bag-close aria-label="Close bag">×</button>
      </header>
      <div class="bag-body" id="bagBody"></div>
      <footer class="bag-foot" id="bagFoot"></footer>
    </aside>`;
  document.body.appendChild(root);
  const body = root.querySelector('#bagBody'), foot = root.querySelector('#bagFoot');
  let step = 'list', lastFocus = null;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const face = () => (typeof Art !== 'undefined' ? Art.faceSvg(64, { fill: '#fff' }) : '');

  function render() {
    document.querySelectorAll('[data-bag-count]').forEach((el) => {
      el.textContent = count();
      el.closest('[data-bag-open]')?.classList.toggle('has-items', count() > 0);
    });
    document.querySelectorAll('[data-bag-total]').forEach((el) => (el.textContent = inr(total()) + (hasTBC() ? '+' : '')));
    if (root.hidden) return;
    if (step === 'sent') return renderSent();
    if (!items.length) { step = 'list'; return renderEmpty(); }
    if (step === 'details') return renderDetails();
    renderList();
  }

  function renderEmpty() {
    body.innerHTML = `<div class="bag-empty">${face()}<p><b>Your bag is empty.</b><br/>Add a burger from the menu, or build your own.</p>
      <div class="bag-row"><a class="btn green" href="index.html#menu" data-bag-close>See the menu</a><a class="btn ghost" href="build.html">Build your own</a></div></div>`;
    foot.innerHTML = '';
  }

  function renderList() {
    body.innerHTML = `<ul class="bag-items">${items.map((i) => `
      <li>
        <div class="bi-text"><b>${esc(i.name)}</b>${i.sub ? `<small>${esc(i.sub)}</small>` : ''}${i.custom ? '<em>Your build</em>' : ''}</div>
        <div class="bi-qty" role="group" aria-label="Quantity of ${esc(i.name)}">
          <button data-q="${esc(i.id)}" data-d="-1" aria-label="One less">−</button>
          <span>${i.qty}</span>
          <button data-q="${esc(i.id)}" data-d="1" aria-label="One more">+</button>
        </div>
        <div class="bi-price">${i.price == null ? 'TBC' : inr(i.price * i.qty)}</div>
      </li>`).join('')}</ul>`;
    foot.innerHTML = `
      <div class="bag-sum"><span>Items total</span><b>${inr(total())}${hasTBC() ? ' <small>+ TBC</small>' : ''}</b></div>
      <p class="bag-fine">${hasTBC() ? 'Some prices aren\'t listed yet; we confirm them on WhatsApp. ' : ''}Delivery and taxes are confirmed when we reply.</p>
      <button class="btn green wide" id="bagNext">Checkout · ${count()} item${count() > 1 ? 's' : ''}</button>
      <a class="bag-alt" href="${BRAND.zomato}" target="_blank" rel="noopener">Prefer Zomato? Order there instead</a>`;
    foot.querySelector('#bagNext').addEventListener('click', () => { step = 'details'; render(); });
  }

  function details() {
    try { return JSON.parse(localStorage.getItem(DETAILS)) || {}; } catch { return {}; }
  }
  function renderDetails() {
    const d = details(), st = status();
    const mode = d.mode || 'delivery';
    body.innerHTML = `
      <button class="bag-back" id="bagBack">← Back to bag</button>
      ${st.open ? '' : `<p class="bag-warn"><b>We're closed right now.</b> Send it anyway and we'll reply when the flat-top's hot (${BRAND.openLabel}).</p>`}
      <form class="bag-form" id="bagForm" novalidate>
        <div class="field"><span id="modeLbl">How do you want it?</span>
          <div class="seg" role="radiogroup" aria-labelledby="modeLbl">
            <label><input type="radio" name="mode" value="delivery" ${mode === 'delivery' ? 'checked' : ''}/><span>Delivery</span></label>
            <label><input type="radio" name="mode" value="pickup" ${mode === 'pickup' ? 'checked' : ''}/><span>Pickup</span></label>
          </div>
        </div>
        <label class="field"><span>Your name</span><input name="name" autocomplete="name" required value="${esc(d.name || '')}" placeholder="So we know who's hungry"/></label>
        <label class="field addr"><span>Delivery address</span><textarea name="address" rows="3" autocomplete="street-address" placeholder="Flat, building, road, landmark (around Bandra)">${esc(d.address || '')}</textarea></label>
        <label class="field"><span>Anything else? <i>(optional)</i></span><input name="notes" value="" placeholder="No onions, extra napkins, ring the bell twice…"/></label>
        <p class="bag-err" id="bagErr" role="alert"></p>
      </form>`;
    foot.innerHTML = `
      <div class="bag-sum"><span>Items total</span><b>${inr(total())}${hasTBC() ? ' <small>+ TBC</small>' : ''}</b></div>
      <button class="btn green wide" id="bagSend">${waIcon()} Send order on WhatsApp</button>
      <p class="bag-fine">Opens WhatsApp with your order typed out. Hit send there and we'll confirm the total, delivery time and payment.</p>`;
    const form = body.querySelector('#bagForm');
    const sync = () => form.classList.toggle('pickup', form.mode.value === 'pickup');
    form.addEventListener('change', sync);
    sync();
    body.querySelector('#bagBack').addEventListener('click', () => { step = 'list'; render(); });
    foot.querySelector('#bagSend').addEventListener('click', () => send(form));
    form.addEventListener('submit', (e) => { e.preventDefault(); send(form); });
    form.name.focus();
  }

  function orderNo() {
    let n = +sessionStorage.getItem('dayum-order') || 0;
    if (!n) { n = 1000 + Math.floor(Math.random() * 9000); sessionStorage.setItem('dayum-order', n); }
    return 'D' + n;
  }
  function message(d) {
    const lines = items.map((i) => {
      const p = i.price == null ? 'price TBC' : inr(i.price * i.qty);
      return `${i.qty}× ${i.name}${i.custom ? ' (custom)' : ''} — ${p}${i.sub ? `\n    ${i.sub}` : ''}`;
    });
    return [
      `Hi Dayum! New order from the website`,
      `Order #${orderNo()}`,
      ``,
      ...lines,
      ``,
      `Items total: ${inr(total())}${hasTBC() ? ' + TBC items' : ''}`,
      d.mode === 'pickup' ? `Pickup from ${BRAND.shortAddress}` : `Deliver to: ${d.address}`,
      `Name: ${d.name}`,
      d.notes ? `Notes: ${d.notes}` : '',
    ].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n').trim();
  }
  const waLink = (d) => `https://wa.me/${BRAND.whatsapp}?text=${encodeURIComponent(message(d))}`;

  function send(form) {
    const d = { mode: form.mode.value, name: form.name.value.trim(), address: form.address.value.trim(), notes: form.notes.value.trim() };
    const err = body.querySelector('#bagErr');
    if (!d.name) { err.textContent = 'Pop your name in.'; form.name.focus(); return; }
    if (d.mode === 'delivery' && d.address.length < 8) { err.textContent = 'We need an address to bring it to.'; form.address.focus(); return; }
    try { localStorage.setItem(DETAILS, JSON.stringify({ mode: d.mode, name: d.name, address: d.address })); } catch {}
    const url = waLink(d);
    api.lastLink = url;
    window.open(url, '_blank', 'noopener');
    step = 'sent';
    render();
  }

  function renderSent() {
    body.innerHTML = `<div class="bag-empty sent">${face()}<p><b>Over to WhatsApp.</b><br/>Your order's typed out there. Hit send and we'll confirm it.</p>
      <p class="bag-fine">WhatsApp didn't open? <a href="${api.lastLink}" target="_blank" rel="noopener">Tap here</a> or call <a href="tel:${BRAND.phone.replace(/\s/g, '')}">${BRAND.phone}</a>.</p></div>`;
    foot.innerHTML = `<button class="btn green wide" id="bagDone">Sent it. Clear my bag</button>
      <button class="btn ghost wide" id="bagKeep">Keep the bag for now</button>`;
    foot.querySelector('#bagDone').addEventListener('click', () => { step = 'list'; clear(); close(); });
    foot.querySelector('#bagKeep').addEventListener('click', () => { step = 'list'; render(); });
  }

  const waIcon = () => `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2s.2-1.1.2-1.2-.2-.2-.5-.3z"/></svg>`;

  function open() {
    lastFocus = document.activeElement;
    if (step === 'sent') step = 'list';
    root.hidden = false;
    document.documentElement.classList.add('bag-locked');
    render();
    requestAnimationFrame(() => root.classList.add('in'));
    root.querySelector('.bag-x').focus();
  }
  function close() {
    root.classList.remove('in');
    document.documentElement.classList.remove('bag-locked');
    setTimeout(() => { root.hidden = true; }, 260);
    lastFocus && lastFocus.focus?.();
  }

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-bag-open]')) { e.preventDefault(); open(); return; }
    const q = e.target.closest('[data-q]');
    if (q) { setQty(q.dataset.q, qtyOf(q.dataset.q) + +q.dataset.d); return; }
    if (e.target.closest('[data-bag-close]')) {
      const a = e.target.closest('a[href]');
      if (!a || a.getAttribute('href').startsWith('index.html#') && location.pathname.match(/(index\.html|\/)$/)) close();
    }
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !root.hidden) { e.stopImmediatePropagation(); close(); } }, true);
  addEventListener('storage', (e) => { if (e.key === KEY) { items = load(); emit(); } });

  const api = { add, setQty, qtyOf, count, total, hasTBC, clear, open, close, items: () => items, on: (fn) => subs.push(fn), message, lastLink: '' };
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', render) : render();
  return api;
})();
