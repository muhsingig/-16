/* Dayum Burgers: one source of truth for the brand, the menu and the builder.
   Facts come from @getdayum's own posts (latest 3 Dec 2026), magicpin and Zomato.
   Photos in assets/ig are the brand's own Instagram posts.
   Anything marked "estimate" or price:null still needs the brand to confirm. */
window.DAYUM = (() => {
  const BRAND = {
    name: 'Dayum Burgers',
    line: 'Home to the smashiest smashburgers.',
    instagram: 'https://www.instagram.com/getdayum/',
    handle: '@getdayum',
    zomato: 'https://www.zomato.com/mumbai/dayum-burgers-pali-hill-bandra-west',
    maps: 'https://www.google.com/maps/search/?api=1&query=Dayum+Burgers+Perry+Cross+Road+Bandra+West+Mumbai',
    mapEmbed: 'https://www.google.com/maps?q=Perry+Cross+Road,+Bandra+West,+Mumbai&z=16&output=embed',
    address: 'Shop 1, 71A Perry Cross Road, Pali Hill, Bandra West, Mumbai',
    shortAddress: 'Pali Hill · Bandra West',
    hours: 'Open every day · 11 AM – 11:45 PM', // from their 3 Dec 2026 post (it was 12 PM – 2 AM before)
    open: 11 * 60, // minutes after midnight, IST
    close: 23 * 60 + 45,
    closeLabel: '11:45 PM',
    openLabel: '11 AM',
    phone: '+91 85919 45554',
    // WhatsApp orders go straight to this number. Their posts say "text us at" it to order.
    whatsapp: '918591945554',
    delivery: 'Delivering around Bandra',
  };

  // Burgers. `stack` is the filling between the buns, bottom to top, used to draw each one.
  const BURGERS = [
    { id: 'dayum', name: 'A Dayum Burger', price: 199, photo: 'assets/ig/b-dayum.jpg', post: 'DX_-HZGCHvT', desc: 'Lacey smashed buff patty, cheddar, onions, gherkins and our Dayum sauce on a brioche bun.', stack: ['patty', 'cheese', 'onion', 'pickle', 'sauce:dayum'] },
    { id: 'double', name: 'Double Dayum', price: 299, photo: 'assets/ig/b-double.jpg', post: 'DRUXMfXCLqs', desc: 'Two lacey smash patties, two slices of cheddar, onions, gherkins and Dayum sauce.', stack: ['patty', 'cheese', 'patty', 'cheese', 'onion', 'pickle', 'sauce:dayum'] },
    { id: 'heatwave', name: 'Heatwave', price: 229, photo: 'assets/ig/b-heatwave.jpg', post: 'DXg1AEliMEy', desc: 'Smash patty, cheddar, lettuce, jalapeños and Heatwave sauce, the hot one.', stack: ['lettuce', 'patty', 'cheese', 'jalapeno', 'onion', 'sauce:hot'] },
    { id: 'growlin', name: 'Growlin Chicken', price: null, photo: 'assets/ig/b-growlin.jpg', post: 'DXbequfCAKb', desc: 'Fried chicken breast, shredded lettuce and plenty of spicy Growlin sauce.', stack: ['sauce:hot', 'lettuce', 'chicken', 'sauce:hot'] },
  ];
  const SIDES = [
    { id: 'fries', name: 'Classic Fries', price: 120, desc: 'Skin-on fries, salted straight out of the fryer.' },
    { id: 'peri', name: 'Peri-Peri Fries', price: 140, photo: 'assets/ig/s-peri.jpg', desc: 'Fries with a proper peri-peri dusting.' },
    { id: 'tenders', name: 'Chicken Tenders', price: 240, photo: 'assets/ig/s-tenders.jpg', desc: 'Fried chicken tenders with sauce on top.' },
    { id: 'wings', name: 'Hot Wings', price: 290, photo: 'assets/ig/s-wings.jpg', desc: 'Fried wings tossed in hot sauce.' },
  ];
  const DRINKS = [
    { id: 'coke', name: 'Coke', price: 65 },
    { id: 'diet', name: 'Diet Coke', price: 65 },
    { id: 'thums', name: 'Thums Up', price: 65 },
  ];

  // Recent posts for the Instagram strip (image saved locally, links to the post).
  const POSTS = [
    { code: 'DZCvzxLomTK', img: 'assets/ig/ig-1.jpg', alt: 'A Dayum smashburger on a metal tray' },
    { code: 'DYkAmPesNlL', img: 'assets/ig/ig-2.jpg', alt: 'A brioche bun covered in Dayum sauce' },
    { code: 'DU-Iak_iKfm', img: 'assets/ig/ig-3.jpg', alt: 'Two cheddar slices landing on a smash patty' },
    { code: 'DWTlxGriLna', img: 'assets/ig/ig-4.jpg', alt: 'Close-up of a Heatwave burger' },
    { code: 'DcTmjrVo5kI', img: 'assets/ig/ig-5.jpg', alt: 'A crusty smash patty in a wrapped burger' },
    { code: 'DV3ZzgiCNLf', img: 'assets/ig/ig-6.jpg', alt: 'A thin, lacey smash patty with cheese on the flat-top' },
  ];

  // Builder pantry. Custom-build add-on prices are an estimate, confirmed on WhatsApp.
  const ING = {
    bun: { name: 'Brioche bun', tag: '' },
    patty: { name: 'Buff smash ball', tag: '₹199', short: 'smashed buff patty' },
    chicken: { name: 'Crispy chicken', tag: '₹199', short: 'crispy chicken' },
    cheese: { name: 'Cheddar', tag: '', short: 'cheddar' },
    onion: { name: 'Grilled onions', tag: '', short: 'grilled onions' },
    pickle: { name: 'Gherkins', tag: '', short: 'gherkins' },
    jalapeno: { name: 'Jalapeños', tag: '+₹10', short: 'jalapeños' },
    lettuce: { name: 'Lettuce', tag: '+₹10', short: 'lettuce' },
  };
  const SAUCE = {
    dayum: { name: 'Dayum sauce', color: '#F0C24B', tag: '' },
    hot: { name: 'Hotness sauce', color: '#E2471B', tag: '+₹10' },
  };

  const all = [
    ...BURGERS.map((b) => ({ ...b, kind: 'burger' })),
    ...SIDES.map((s) => ({ ...s, kind: 'side' })),
    ...DRINKS.map((d) => ({ ...d, kind: 'can' })),
  ];
  const byId = Object.fromEntries(all.map((i) => [i.id, i]));

  // Open / closed right now, in Mumbai time, whatever the visitor's clock says.
  function status(now = new Date()) {
    const m = (now.getUTCHours() * 60 + now.getUTCMinutes() + 330) % 1440;
    const open = BRAND.close > 1440 ? m >= BRAND.open || m < BRAND.close - 1440 : m >= BRAND.open && m < BRAND.close;
    return open
      ? { open: true, label: 'Open now', detail: `until ${BRAND.closeLabel}` }
      : { open: false, label: 'Closed', detail: `opens at ${BRAND.openLabel}` };
  }

  const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');
  const priceLabel = (p) => (p == null ? 'TBC' : inr(p));

  return { BRAND, BURGERS, SIDES, DRINKS, POSTS, ING, SAUCE, byId, status, inr, priceLabel };
})();
