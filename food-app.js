const FREE_DELIVERY_THRESHOLD = 35000;
const DELIVERY_FEE = 2500;
const CART_STORAGE_KEY = 'cmd-food-cart-v2';
const ORDERS_STORAGE_KEY = 'cmd-food-orders-v1';
const FAVORITES_STORAGE_KEY = 'cmd-food-favorites-v1';

const PROMO_CODES = {
  WELCOME10: { type: 'percent', value: 0.1, label: '10% off (WELCOME10)' },
  FREEDEL: { type: 'free-delivery', value: 0, label: 'Free delivery (FREEDEL)' }
};

const UPSELL_IDS = ['crispy-plantain', 'moi-moi', 'puff-puff', 'kilishi'];
const EMPTY_PICK_IDS = ['nigerian-jollof', 'beef-suya', 'crispy-plantain'];

const menu = [
  { id: 'nigerian-jollof', name: 'Nigerian Jollof Rice', category: 'Nigerian', price: 12500, image: 'https://www.etsu.edu/international/pictures/christmas/nigeria_jollof_rice-quote-social.jpg', badge: 'Nigerian classic', description: 'Smoky tomato-and-pepper party rice served with sweet fried plantain.', time: '20-25 min', prepMinutes: 22, spiceLabel: 'Medium heat', tags: ['spicy', 'signature'] },
  { id: 'beef-suya', name: 'Beef Suya', category: 'Nigerian', price: 14000, image: 'https://cheflolaskitchen.com/wp-content/uploads/2023/05/nigerian-suya-27.jpg', badge: 'Open flame', description: 'Char-grilled beef skewers dusted in toasted peanut yaji spice with red onions.', time: '15-20 min', prepMinutes: 17, spiceLabel: 'Bold spice', tags: ['spicy', 'signature'] },
  { id: 'egusi-pounded-yam', name: 'Egusi & Pounded Yam', category: 'Nigerian', price: 16500, image: 'https://img-global.cpcdn.com/recipes/049779667d1d3d73/680x781cq80/egusi-soup-recipe-main-photo.jpg', badge: 'House soup', description: 'Slow-simmered melon-seed soup with bitterleaf and greens, paired with pounded yam.', time: '20-25 min', prepMinutes: 24, spiceLabel: 'Mild heat', tags: ['signature'] },
  { id: 'ofada-ayamase', name: 'Ofada Rice & Ayamase', category: 'Nigerian', price: 15000, image: 'https://humblesagefood.com/wp-content/uploads/Ofada-and-Ayamase-sauce.jpg', badge: 'Southwest favorite', description: 'Earthy local rice with bleached palm oil green pepper and locust bean stew.', time: '20-25 min', prepMinutes: 23, spiceLabel: 'Hot', tags: ['spicy', 'signature'] },
  { id: 'pepper-chicken', name: 'Pepper Chicken Plate', category: 'Mains', price: 15500, image: 'https://images.unsplash.com/photo-1676471984382-a6dd86b507e9?auto=format&fit=crop&w=900&q=85', badge: 'House grill', description: 'Glazed pepper chicken over steamed rice with blistered bell peppers.', time: '15-20 min', prepMinutes: 18, spiceLabel: 'Medium heat', tags: ['spicy', 'signature'] },
  { id: 'catfish-pepper-soup', name: 'Catfish Pepper Soup', category: 'Nigerian', price: 18000, image: 'https://img-global.cpcdn.com/recipes/374652ce8b7c1a13/680x781cq80/catfish-pepper-soup-recipe-main-photo.jpg', badge: 'Aromatic broth', description: 'Light, warming broth simmered with fresh catfish, uziza, and calabash nutmeg.', time: '20-25 min', prepMinutes: 22, spiceLabel: 'Hot', tags: ['spicy'] },
  { id: 'afang-fufu', name: 'Afang Soup & Fufu', category: 'Nigerian', price: 16500, image: 'https://bestnigerianfoodinkigali.com/cdn/shop/products/Afangsoup_1024x.jpg?v=1628784514', badge: 'South-South', description: 'Rich leafy afang and waterleaf soup served with smooth, warm fufu.', time: '20-25 min', prepMinutes: 24, spiceLabel: 'Mild heat', tags: [] },
  { id: 'banga-soup', name: 'Banga Soup & Starch', category: 'Nigerian', price: 16000, image: '/images/banga-soup.jpg', badge: 'Delta classic', description: 'Fragrant palm-fruit soup scented with banga spice and served with soft starch.', time: '20-25 min', prepMinutes: 23, spiceLabel: 'Mild heat', tags: [] },
  { id: 'tuwo-kuka', name: 'Tuwo Shinkafa & Miyan Kuka', category: 'Nigerian', price: 15000, image: '/images/tuwo-kuka.jpg', badge: 'Northern staple', description: 'Soft mashed rice swallow served with savory baobab-leaf soup.', time: '20-25 min', prepMinutes: 22, spiceLabel: 'Mild heat', tags: [] },
  { id: 'yam-porridge', name: 'Yam Porridge (Asaro)', category: 'Nigerian', price: 12000, image: '/images/yam-porridge.jpg', badge: 'Comfort bowl', description: 'Tender yam simmered in a rich tomato, tatashe, and palm-oil sauce.', time: '20-25 min', prepMinutes: 20, spiceLabel: 'Mild heat', tags: ['veg'] },
  { id: 'beef-skillet', name: 'Beef & Veg Skillet', category: 'Mains', price: 17500, image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=85', badge: 'Charred & hearty', description: 'Seared beef strips with roasted peppers, caramelized onions, and house spice.', time: '18-22 min', prepMinutes: 19, spiceLabel: 'Medium heat', tags: ['spicy'] },
  { id: 'plantain-bowl', name: 'Sweet Plantain Bowl', category: 'Bowls', price: 11500, image: 'https://images.unsplash.com/photo-1649255653482-98835d2a5f42?auto=format&fit=crop&w=900&q=85', badge: 'Kitchen bowl', description: 'Caramelized plantain, stewed honey beans, greens, and herb dressing.', time: '12-18 min', prepMinutes: 14, spiceLabel: 'Mild heat', tags: ['quick', 'veg'] },
  { id: 'garden-bowl', name: 'Garden Glow Bowl', category: 'Bowls', price: 10500, image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=85', badge: 'Market greens', description: 'Crisp greens, roasted seasonal vegetables, ancient grains, and lemon vinaigrette.', time: '10-15 min', prepMinutes: 12, spiceLabel: 'No heat', tags: ['quick', 'veg'] },
  { id: 'moi-moi', name: 'Moi Moi', category: 'Nigerian', price: 5500, image: 'https://static.wixstatic.com/media/8c17b5_69c352a7f26e458c96229e661ae7bfbc~mv2.jpg', badge: 'Steamed side', description: 'Silky steamed black-eyed pea pudding seasoned with peppers and onions.', time: '10-15 min', prepMinutes: 12, spiceLabel: 'Mild heat', tags: ['quick', 'veg'] },
  { id: 'kilishi', name: 'Kilishi', category: 'Nigerian', price: 6500, image: 'https://cdn.shopify.com/s/files/1/0807/4903/5848/files/Spicy_Kilishi_Beef_Jerky_African_Style.jpg?v=1738278591', badge: 'Northern snack', description: 'Paper-thin spiced beef jerky coated in roasted groundnut and chili paste.', time: '5-8 min', prepMinutes: 6, spiceLabel: 'Bold spice', tags: ['spicy', 'quick'] },
  { id: 'market-salad', name: 'Market Fresh Salad', category: 'Sides', price: 7500, image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=85', badge: 'Crisp side', description: 'Cucumber, ripe avocado, heirloom tomato, and fresh parsley vinaigrette.', time: '8-10 min', prepMinutes: 9, spiceLabel: 'No heat', tags: ['quick', 'veg'] },
  { id: 'crispy-plantain', name: 'Crispy Plantain (Dodo)', category: 'Sides', price: 4500, image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=900&q=85', badge: 'Golden side', description: 'Ripe sweet plantain slices fried golden with caramelized edges.', time: '8-10 min', prepMinutes: 8, spiceLabel: 'No heat', tags: ['quick', 'veg'] },
  { id: 'puff-puff', name: 'Puff Puff', category: 'Nigerian', price: 4000, image: '/images/puff-puff.jpg', badge: 'Warm pastry', description: 'Light, pillowy fried dough bites dusted with a hint of nutmeg.', time: '8-10 min', prepMinutes: 9, spiceLabel: 'Sweet', tags: ['quick', 'veg'] }
];

const menuById = new Map(menu.map((item, index) => [item.id, { ...item, featuredRank: index }]));

const state = {
  cart: loadCart(),
  orders: loadOrders(),
  favorites: loadFavorites(),
  activeCategory: 'All',
  activeTags: new Set(),
  searchQuery: '',
  sortBy: 'featured',
  fulfillmentMode: 'delivery',
  promoCode: null,
  tipRate: 0,
  drawerStep: 'cart',
  modalDishId: null,
  editingCartKey: null,
  modalQty: 1,
  toastTimer: null,
  receiptPollTimer: null,
  apiConnected: window.location.protocol.startsWith('http'),
  drawerLastFocus: null,
  modalLastFocus: null
};

const el = {
  menuGrid: document.querySelector('#menuGrid'),
  menuSearch: document.querySelector('#menuSearch'),
  clearSearch: document.querySelector('#clearSearch'),
  menuSort: document.querySelector('#menuSort'),
  categoryFilters: document.querySelector('#categoryFilters'),
  tagFilters: document.querySelector('#tagFilters'),
  resultsMeta: document.querySelector('#resultsMeta'),
  heroFeaturedBtn: document.querySelector('#heroFeaturedBtn'),
  heroSuyaBtn: document.querySelector('#heroSuyaBtn'),
  visitOrderBtn: document.querySelector('#visitOrderBtn'),
  mobileOrderBar: document.querySelector('#mobileOrderBar'),
  mobileOrderBtn: document.querySelector('#mobileOrderBtn'),
  mobileOrderCount: document.querySelector('#mobileOrderCount'),
  mobileOrderTotal: document.querySelector('#mobileOrderTotal'),
  openOrders: document.querySelector('#openOrders'),
  openCart: document.querySelector('#openCart'),
  closeCart: document.querySelector('#closeCart'),
  overlay: document.querySelector('#overlay'),
  cartPanel: document.querySelector('#cartPanel'),
  drawerTitle: document.querySelector('#drawerTitle'),
  drawerSubtitle: document.querySelector('#drawerSubtitle'),
  cartCount: document.querySelector('#cartCount'),
  cartTitleCount: document.querySelector('#cartTitleCount'),
  cartView: document.querySelector('#cartView'),
  checkoutView: document.querySelector('#checkoutView'),
  receiptView: document.querySelector('#receiptView'),
  deliveryMeter: document.querySelector('#deliveryMeter'),
  orderNote: document.querySelector('#orderNote'),
  meterFill: document.querySelector('#meterFill'),
  cartItems: document.querySelector('#cartItems'),
  upsellStrip: document.querySelector('#upsellStrip'),
  upsellList: document.querySelector('#upsellList'),
  promoInput: document.querySelector('#promoInput'),
  applyPromo: document.querySelector('#applyPromo'),
  promoStatus: document.querySelector('#promoStatus'),
  subtotal: document.querySelector('#subtotal'),
  discountRow: document.querySelector('#discountRow'),
  discountLabel: document.querySelector('#discountLabel'),
  discountAmount: document.querySelector('#discountAmount'),
  deliveryLabel: document.querySelector('#deliveryLabel'),
  deliveryFee: document.querySelector('#deliveryFee'),
  total: document.querySelector('#total'),
  checkout: document.querySelector('#checkout'),
  clearCart: document.querySelector('#clearCart'),
  orderSteps: document.querySelector('#orderSteps'),
  backToCart: document.querySelector('#backToCart'),
  checkoutModeBadge: document.querySelector('#checkoutModeBadge'),
  checkoutSummaryPill: document.querySelector('#checkoutSummaryPill'),
  customerName: document.querySelector('#customerName'),
  customerPhone: document.querySelector('#customerPhone'),
  deliveryFields: document.querySelector('#deliveryFields'),
  deliveryAddress: document.querySelector('#deliveryAddress'),
  deliveryNotes: document.querySelector('#deliveryNotes'),
  timingLabel: document.querySelector('#timingLabel'),
  tipChoices: document.querySelector('#tipChoices'),
  tipPreview: document.querySelector('#tipPreview'),
  paymentMethodChoices: document.querySelector('#paymentMethodChoices'),
  cardFields: document.querySelector('#cardFields'),
  fillTestCardBtn: document.querySelector('#fillTestCardBtn'),
  cardNumber: document.querySelector('#cardNumber'),
  cardExpiry: document.querySelector('#cardExpiry'),
  cardCvc: document.querySelector('#cardCvc'),
  checkoutFinalTotal: document.querySelector('#checkoutFinalTotal'),
  receiptContent: document.querySelector('#receiptContent'),
  dishModal: document.querySelector('#dishModal'),
  closeModal: document.querySelector('#closeModal'),
  modalMedia: document.querySelector('#modalMedia'),
  modalImg: document.querySelector('#modalImg'),
  modalBadge: document.querySelector('#modalBadge'),
  modalMeta: document.querySelector('#modalMeta'),
  modalTitle: document.querySelector('#modalTitle'),
  modalBasePrice: document.querySelector('#modalBasePrice'),
  modalDesc: document.querySelector('#modalDesc'),
  customizeForm: document.querySelector('#customizeForm'),
  dishNote: document.querySelector('#dishNote'),
  modalQtyDec: document.querySelector('#modalQtyDec'),
  modalQtyInc: document.querySelector('#modalQtyInc'),
  modalQtyValue: document.querySelector('#modalQtyValue'),
  modalSubmitBtn: document.querySelector('#modalSubmitBtn'),
  toast: document.querySelector('#toast'),
  year: document.querySelector('#year')
};

const money = (amount) => `₦${Number(amount || 0).toLocaleString('en-NG', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
})}`;

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getInitials(name) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');
}

function loadCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((line) => (
      line &&
      typeof line.key === 'string' &&
      menuById.has(line.id) &&
      Number.isInteger(line.qty) &&
      line.qty > 0 &&
      typeof line.unitPrice === 'number' &&
      line.unitPrice >= 100
    ));
  } catch {
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state.cart));
  } catch {
    // Ignore storage errors
  }
}

function loadOrders() {
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveOrders() {
  try {
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(state.orders.slice(0, 5)));
  } catch {
    // Ignore storage errors
  }
}

function loadFavorites() {
  try {
    const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((id) => menuById.has(id)));
  } catch {
    return new Set();
  }
}

function saveFavorites() {
  try {
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify([...state.favorites]));
  } catch {
    // Ignore storage errors
  }
}

function getHeatCount(spiceLabel) {
  if (!spiceLabel) return 0;
  const lower = spiceLabel.toLowerCase();
  if (lower.includes('hot') || lower.includes('bold')) return 3;
  if (lower.includes('medium')) return 2;
  if (lower.includes('mild')) return 1;
  return 0;
}

function getCartQtyByDish() {
  const counts = new Map();
  for (const line of state.cart) {
    counts.set(line.id, (counts.get(line.id) || 0) + line.qty);
  }
  return counts;
}

function buildCartKey(id, size, spice, addons, note) {
  const addonKey = [...addons].sort().join(',');
  return `${id}|${size}|${spice}|${addonKey}|${note.trim().toLowerCase()}`;
}

function addLineToCart({ id, size = 'Regular', spice = 'Medium', addons = [], extraUnitPrice = 0, note = '', qty = 1 }) {
  const item = menuById.get(id);
  if (!item) return;
  if (item.available === false) {
    showToast(`${item.name} is currently sold out`);
    return;
  }

  const cleanNote = note.trim();
  const key = buildCartKey(id, size, spice, addons, cleanNote);
  const unitPrice = Number((item.price + extraUnitPrice).toFixed(2));
  const existing = state.cart.find((line) => line.key === key);

  if (existing) {
    existing.qty += qty;
  } else {
    state.cart.push({
      key,
      id,
      size,
      spice,
      addons,
      note: cleanNote,
      unitPrice,
      qty
    });
  }

  saveCart();
  renderCart();
  showToast(`${item.name} added to your order`);
}

function getCartTotals() {
  let count = 0;
  let subtotal = 0;
  for (const line of state.cart) {
    count += line.qty;
    subtotal += line.unitPrice * line.qty;
  }

  let discount = 0;
  const promo = state.promoCode ? PROMO_CODES[state.promoCode] : null;
  if (promo && promo.type === 'percent') {
    discount = subtotal * promo.value;
  }

  const discountedSubtotal = Math.max(0, subtotal - discount);
  const freeByPromo = promo && promo.type === 'free-delivery';
  const freeByThreshold = discountedSubtotal >= FREE_DELIVERY_THRESHOLD;
  const delivery = state.fulfillmentMode === 'pickup' || subtotal === 0 || freeByPromo || freeByThreshold
    ? 0
    : DELIVERY_FEE;
  const tipAmount = subtotal > 0 ? Number((discountedSubtotal * state.tipRate).toFixed(2)) : 0;
  const total = discountedSubtotal + delivery;

  return {
    count,
    subtotal,
    discount,
    delivery,
    tipAmount,
    total,
    totalWithTip: total + tipAmount,
    promo
  };
}

function getFilteredMenu() {
  const q = state.searchQuery.trim().toLowerCase();

  const filtered = menu.filter((item) => {
    if (state.activeCategory !== 'All' && item.category !== state.activeCategory) {
      return false;
    }
    for (const tag of state.activeTags) {
      if (tag === 'saved') {
        if (!state.favorites.has(item.id)) return false;
      } else if (!item.tags.includes(tag)) {
        return false;
      }
    }
    if (q) {
      const haystack = `${item.name} ${item.description} ${item.category} ${item.badge}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  if (state.sortBy === 'price-asc') {
    filtered.sort((a, b) => a.price - b.price);
  } else if (state.sortBy === 'price-desc') {
    filtered.sort((a, b) => b.price - a.price);
  } else if (state.sortBy === 'time-asc') {
    filtered.sort((a, b) => a.prepMinutes - b.prepMinutes);
  }

  return filtered;
}

function renderCategoryCounts() {
  const counts = { All: menu.length };
  for (const item of menu) {
    counts[item.category] = (counts[item.category] || 0) + 1;
  }
  document.querySelectorAll('[data-count]').forEach((node) => {
    const key = node.dataset.count;
    node.textContent = counts[key] ?? 0;
  });
}

function renderMenu() {
  const items = getFilteredMenu();
  const hasFilters = state.activeCategory !== 'All' || state.activeTags.size > 0 || state.searchQuery.trim() !== '';

  el.clearSearch.hidden = state.searchQuery.length === 0;

  if (hasFilters) {
    el.resultsMeta.innerHTML = `
      <span>Showing <strong>${items.length}</strong> of ${menu.length} dishes</span>
      <button type="button" class="reset-filters-btn" id="resetFiltersBtn">Reset filters</button>
    `;
  } else {
    el.resultsMeta.innerHTML = `<span>Showing all <strong>${items.length}</strong> dishes · Cooked to order</span>`;
  }

  if (!items.length) {
    el.menuGrid.innerHTML = `
      <div class="empty-menu">
        <strong>No dishes match those filters</strong>
        <p>Try clearing your search or switching category filters to see the full kitchen board.</p>
        <button type="button" class="btn-secondary" id="emptyResetBtn">Show all dishes</button>
      </div>
    `;
    return;
  }

  const qtyByDish = getCartQtyByDish();

  el.menuGrid.innerHTML = items.map((item) => {
    const safeId = escapeHtml(item.id);
    const safeName = escapeHtml(item.name);
    const inCartQty = qtyByDish.get(item.id) || 0;
    const isSaved = state.favorites.has(item.id);
    const isSoldOut = item.available === false;
    const heatCount = getHeatCount(item.spiceLabel);
    const pipsHtml = heatCount > 0
      ? `<div class="heat-row" aria-label="${escapeHtml(item.spiceLabel)}">
           <span class="heat-pips" aria-hidden="true">
             ${[1, 2, 3].map((n) => `<span class="heat-pip ${n <= heatCount ? 'on' : ''}"></span>`).join('')}
           </span>
           <span>${escapeHtml(item.spiceLabel)}</span>
         </div>`
      : `<div class="heat-row"><span>${escapeHtml(item.spiceLabel || 'Mild')}</span></div>`;

    return `
      <article class="food-card ${inCartQty ? 'in-cart' : ''} ${isSoldOut ? 'is-sold-out' : ''}" data-card-id="${safeId}">
        <div class="food-art" ${isSoldOut ? '' : `data-open-dish="${safeId}" role="button" tabindex="0" aria-label="Customize ${safeName}"`}>
          <img src="${escapeHtml(item.image)}" alt="${safeName}" loading="lazy">
          <span class="food-badge">${escapeHtml(item.badge)}</span>
          <button type="button" class="fav-btn ${isSaved ? 'is-saved' : ''}" data-fav-id="${safeId}" aria-label="${isSaved ? 'Remove' : 'Save'} ${safeName} ${isSaved ? 'from' : 'to'} favorites" aria-pressed="${isSaved}">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="${isSaved ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M12 21s-7-4.35-9.5-8.5C.5 9.1 2.4 5 6.3 5c2.1 0 3.7 1.1 4.7 2.6C12 6.1 13.6 5 15.7 5 19.6 5 21.5 9.1 19.5 12.5 17 16.65 12 21 12 21z"/>
            </svg>
          </button>
          ${isSoldOut ? '<span class="sold-out-badge">Sold out</span>' : (inCartQty ? `<span class="in-cart-badge">In order · ${inCartQty}</span>` : '')}
        </div>
        <div class="food-info">
          <div class="food-title-row">
            <button type="button" class="food-title-btn" ${isSoldOut ? 'disabled' : `data-open-dish="${safeId}"`}>${safeName}</button>
            <span class="price">${money(item.price)}</span>
          </div>
          <p class="food-desc">${escapeHtml(item.description)}</p>
          ${pipsHtml}
          <div class="food-meta">
            <span class="food-meta-text">${escapeHtml(item.time)} · ${escapeHtml(item.category)}</span>
            <div class="card-actions">
              <button type="button" class="customize-btn" ${isSoldOut ? 'disabled' : `data-open-dish="${safeId}"`}>${isSoldOut ? 'Unavailable' : 'Options'}</button>
              <button type="button" class="add-button" ${isSoldOut ? 'disabled' : `data-quick-add="${safeId}"`} aria-label="Quick add ${safeName}">+</button>
            </div>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

function renderUpsells() {
  const inCartIds = new Set(state.cart.map((line) => line.id));
  const suggestions = UPSELL_IDS
    .filter((id) => !inCartIds.has(id))
    .map((id) => menuById.get(id))
    .filter(Boolean)
    .slice(0, 3);

  if (!state.cart.length || !suggestions.length) {
    el.upsellStrip.hidden = true;
    el.upsellList.innerHTML = '';
    return;
  }

  el.upsellStrip.hidden = false;
  el.upsellList.innerHTML = suggestions.map((item) => `
    <button type="button" class="upsell-chip" data-quick-add="${escapeHtml(item.id)}">
      <img src="${escapeHtml(item.image)}" alt="">
      <div>
        <strong>${escapeHtml(item.name)}</strong>
        <span>+ ${money(item.price)}</span>
      </div>
    </button>
  `).join('');
}

function renderPromoStatus() {
  if (state.promoCode && PROMO_CODES[state.promoCode]) {
    el.promoStatus.classList.remove('is-error');
    el.promoStatus.innerHTML = `
      <span>Applied: <strong>${escapeHtml(PROMO_CODES[state.promoCode].label)}</strong></span>
      <button type="button" class="remove-promo-btn" id="removePromoBtn">Remove</button>
    `;
  } else if (!el.promoStatus.classList.contains('is-error')) {
    el.promoStatus.textContent = '';
  }
}

function renderCart() {
  const { count, subtotal, discount, delivery, total, promo } = getCartTotals();

  el.cartCount.textContent = count;
  el.cartTitleCount.textContent = count ? `(${count})` : '';
  el.openOrders.hidden = state.orders.length === 0;
  el.mobileOrderBar.hidden = count === 0;
  el.mobileOrderCount.textContent = count;
  el.mobileOrderTotal.textContent = money(total);
  renderMenu();

  if (!count) {
    const quickPicks = EMPTY_PICK_IDS.map((id) => menuById.get(id)).filter(Boolean);
    el.cartItems.innerHTML = `
      <div class="empty-cart">
        <div class="empty-cart-icon" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M6 6h15l-1.5 9h-12z"/><path d="M6 6L5 3H2"/>
          </svg>
        </div>
        <strong>Your bag is empty</strong>
        <p>Start with a kitchen favorite below or customize dishes from the menu.</p>
        <div class="empty-picks">
          ${quickPicks.map((item) => `
            <button type="button" class="empty-pick-btn" data-empty-add="${escapeHtml(item.id)}">
              <img src="${escapeHtml(item.image)}" alt="">
              <div>
                <strong>${escapeHtml(item.name)}</strong>
                <small>${escapeHtml(item.time)} · ${money(item.price)}</small>
              </div>
              <span class="empty-pick-add">+ Add</span>
            </button>
          `).join('')}
        </div>
      </div>
    `;
  } else {
    el.cartItems.innerHTML = state.cart.map((line) => {
      const item = menuById.get(line.id);
      if (!item) return '';
      const safeKey = escapeHtml(line.key);
      const safeName = escapeHtml(item.name);
      const tags = [line.size, line.spice, ...line.addons];

      return `
        <div class="cart-item">
          <div class="cart-thumb">
            <img src="${escapeHtml(item.image)}" alt="${safeName}">
          </div>
          <div class="cart-item-details">
            <strong>${safeName}</strong>
            <div class="cart-option-tags">
              ${tags.map((tag) => `<span class="cart-opt-tag">${escapeHtml(tag)}</span>`).join('')}
            </div>
            ${line.note ? `<div class="cart-item-note">Note: “${escapeHtml(line.note)}”</div>` : ''}
            <div class="cart-item-controls">
              <div class="qty">
                <button type="button" data-qty-key="${safeKey}" data-delta="-1" aria-label="Decrease quantity of ${safeName}">−</button>
                <span>${line.qty}</span>
                <button type="button" data-qty-key="${safeKey}" data-delta="1" aria-label="Increase quantity of ${safeName}">+</button>
              </div>
              <button type="button" class="edit-item-btn" data-edit-key="${safeKey}">Edit</button>
            </div>
          </div>
          <div class="cart-item-actions">
            <span class="cart-line-total">${money(line.unitPrice * line.qty)}</span>
            <button type="button" class="remove-item" data-remove-key="${safeKey}">Remove</button>
          </div>
        </div>
      `;
    }).join('');
  }

  renderUpsells();
  renderPromoStatus();

  el.subtotal.textContent = money(subtotal);
  el.discountRow.hidden = discount <= 0;
  if (discount > 0 && promo) {
    el.discountLabel.textContent = `(${state.promoCode})`;
    el.discountAmount.textContent = `-${money(discount)}`;
  }

  el.deliveryLabel.textContent = state.fulfillmentMode === 'pickup' ? 'Pickup' : 'Delivery';
  el.deliveryFee.textContent = state.fulfillmentMode === 'pickup'
    ? 'Free'
    : (delivery === 0 ? (subtotal ? 'Free' : '₦0') : money(delivery));
  el.total.textContent = money(total);
  el.checkout.disabled = count === 0;
  el.checkout.textContent = count ? `Proceed to checkout · ${money(total)}` : 'Proceed to checkout';
  el.clearCart.hidden = count === 0;

  if (state.fulfillmentMode === 'pickup') {
    el.deliveryMeter.hidden = true;
  } else {
    el.deliveryMeter.hidden = false;
    const effective = Math.max(0, subtotal - discount);
    const pct = Math.min(100, Math.round((effective / FREE_DELIVERY_THRESHOLD) * 100));
    el.meterFill.style.width = `${pct}%`;

    if (subtotal === 0) {
      el.orderNote.textContent = `Free delivery on orders over ${money(FREE_DELIVERY_THRESHOLD)}.`;
    } else if (effective < FREE_DELIVERY_THRESHOLD) {
      el.orderNote.textContent = `Add ${money(FREE_DELIVERY_THRESHOLD - effective)} more for free delivery.`;
    } else {
      el.orderNote.textContent = 'Free delivery unlocked on this order.';
    }
  }

  updateCheckoutTotals();
}

function updateCheckoutTotals() {
  const { count, total, tipAmount, totalWithTip } = getCartTotals();
  el.tipPreview.textContent = money(tipAmount);
  el.checkoutFinalTotal.textContent = money(totalWithTip);
  const placeBtn = document.querySelector('#placeOrderBtn');
  if (placeBtn) {
    placeBtn.textContent = `Place order · ${money(totalWithTip)}`;
  }
  if (el.checkoutSummaryPill) {
    el.checkoutSummaryPill.textContent = `${count} item${count === 1 ? '' : 's'} · ${state.fulfillmentMode === 'pickup' ? 'Pickup (Free)' : 'Delivery'} · Order ${money(total)}`;
  }
}

function setFulfillmentMode(mode) {
  state.fulfillmentMode = mode;
  document.querySelectorAll('.fulfillment-btn').forEach((btn) => {
    const active = btn.dataset.mode === mode;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  renderCart();
}

function setDrawerStep(step) {
  state.drawerStep = step;
  el.cartView.hidden = step !== 'cart';
  el.checkoutView.hidden = step !== 'checkout';
  el.receiptView.hidden = step !== 'receipt';

  const orderOrder = ['cart', 'checkout', 'receipt'];
  const currentIdx = orderOrder.indexOf(step);
  el.orderSteps.querySelectorAll('[data-step-pill]').forEach((pill) => {
    const idx = orderOrder.indexOf(pill.dataset.stepPill);
    pill.classList.toggle('active', idx === currentIdx);
    pill.classList.toggle('done', idx < currentIdx);
  });

  if (step === 'cart') {
    const count = getCartTotals().count;
    el.drawerTitle.innerHTML = `Your order <span id="cartTitleCount">${count ? `(${count})` : ''}</span>`;
    el.cartTitleCount = document.querySelector('#cartTitleCount');
    el.drawerSubtitle.textContent = 'Review items or switch between delivery & pickup';
  } else if (step === 'checkout') {
    const { count } = getCartTotals();
    el.drawerTitle.textContent = 'Checkout details';
    el.drawerSubtitle.textContent = `${state.fulfillmentMode === 'pickup' ? 'Counter pickup' : 'Local delivery'} · ${count} item${count === 1 ? '' : 's'}`;
    el.checkoutModeBadge.textContent = state.fulfillmentMode === 'pickup' ? 'Pickup · Free' : 'Delivery';
    const isDelivery = state.fulfillmentMode === 'delivery';
    el.deliveryFields.hidden = !isDelivery;
    el.deliveryAddress.required = isDelivery;
    el.timingLabel.textContent = isDelivery ? 'Delivery window' : 'Pickup window';
    updateCheckoutTotals();
  } else if (step === 'receipt') {
    el.drawerTitle.textContent = 'Order status';
    el.drawerSubtitle.textContent = 'Live kitchen progress & recent receipts';
    renderReceipts();
  }
}

async function apiRequest(path, options = {}) {
  if (!state.apiConnected) {
    throw new Error('Offline mode');
  }
  const response = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.error || data.message || `Request failed (${response.status})`);
    err.status = response.status;
    throw err;
  }
  return data;
}

function hydrateMenuFromServer(items) {
  if (!Array.isArray(items) || !items.length) return;
  menu.splice(0, menu.length, ...items);
  menuById.clear();
  menu.forEach((item, index) => menuById.set(item.id, { ...item, featuredRank: index }));
  renderCategoryCounts();
  renderMenu();
  renderCart();
}

async function syncOrdersFromBackend() {
  if (!state.apiConnected || !state.orders.length) return;
  try {
    const ids = state.orders.map((ord) => ord.id).join(',');
    const { orders } = await apiRequest(`/api/orders?ids=${encodeURIComponent(ids)}`);
    if (!Array.isArray(orders) || !orders.length) return;
    const byId = new Map(orders.map((ord) => [ord.id, ord]));
    state.orders = state.orders.map((ord) => byId.get(ord.id) || ord);
    saveOrders();
    if (state.drawerStep === 'receipt' && el.cartPanel.classList.contains('open')) {
      renderReceipts();
    }
  } catch {
    // Keep cached orders if server is unavailable
  }
}

function startReceiptPolling() {
  stopReceiptPolling();
  syncOrdersFromBackend();
  state.receiptPollTimer = setInterval(syncOrdersFromBackend, 8000);
}

function stopReceiptPolling() {
  if (state.receiptPollTimer) {
    clearInterval(state.receiptPollTimer);
    state.receiptPollTimer = null;
  }
}

function renderReceipts() {
  if (!state.orders.length) {
    el.receiptContent.innerHTML = `
      <div class="empty-cart">
        <strong>No recent orders</strong>
        <p>Once you place an order, its receipt and kitchen status will appear here.</p>
      </div>
    `;
    return;
  }

  const [latest, ...older] = state.orders;
  const isCancelled = latest.status === 'Cancelled' || latest.stageIndex === -1;
  const stageNames = latest.stageNames || (latest.mode === 'pickup'
    ? ['Confirmed', 'Cooking', 'Ready for pickup']
    : ['Confirmed', 'Cooking', 'Out for delivery']);

  let stageIndex = typeof latest.stageIndex === 'number' ? latest.stageIndex : 0;
  if (!isCancelled && typeof latest.stageIndex !== 'number') {
    const elapsedSec = Math.floor((Date.now() - latest.createdAt) / 1000);
    stageIndex = elapsedSec > 45 ? 2 : elapsedSec > 12 ? 1 : 0;
  }

  const statusBadge = isCancelled ? 'Cancelled' : stageNames[stageIndex];

  el.receiptContent.innerHTML = `
    <div class="receipt-hero-card">
      <div class="receipt-hero-top">
        <span class="receipt-id">Order #${escapeHtml(latest.id)}</span>
        <span class="receipt-badge ${isCancelled ? 'is-cancelled' : ''}">${escapeHtml(statusBadge)}</span>
      </div>
      <p class="receipt-customer">
        ${escapeHtml(latest.customerName)} · ${escapeHtml(latest.mode === 'pickup' ? 'Counter Pickup' : latest.address)} · ${escapeHtml(latest.timing)}
      </p>
      ${!isCancelled ? `
        <div class="receipt-stages">
          ${stageNames.map((name, i) => `<div class="stage ${i <= stageIndex ? 'done' : ''}">${escapeHtml(name)}</div>`).join('')}
        </div>
      ` : ''}
      ${!isCancelled && stageIndex < 2 ? `
        <div class="receipt-hero-actions">
          <button type="button" class="receipt-action-btn" data-advance-id="${escapeHtml(latest.id)}" data-next-status="${stageIndex === 0 ? 'Preparing' : 'Ready'}">
            ${stageIndex === 0 ? 'Mark preparing' : 'Mark ready'}
          </button>
          ${stageIndex === 0 ? `<button type="button" class="receipt-cancel-btn" data-cancel-id="${escapeHtml(latest.id)}">Cancel order</button>` : ''}
        </div>
      ` : ''}
    </div>

    <div class="receipt-card">
      <ul class="receipt-lines">
        ${latest.items.map((line) => `
          <li>
            <span>${line.qty}× ${escapeHtml(line.name)} <small>(${escapeHtml(line.size)}, ${escapeHtml(line.spice)})</small></span>
            <strong>${money(line.unitPrice * line.qty)}</strong>
          </li>
        `).join('')}
        ${latest.discount > 0 ? `<li><span>Promo discount</span><strong class="discount-val">-${money(latest.discount)}</strong></li>` : ''}
        ${typeof latest.deliveryFee === 'number' ? `<li><span>${latest.mode === 'pickup' ? 'Pickup' : 'Delivery'}</span><strong>${latest.deliveryFee === 0 ? 'Free' : money(latest.deliveryFee)}</strong></li>` : ''}
        ${latest.tipAmount > 0 ? `<li><span>Kitchen &amp; courier tip</span><strong>${money(latest.tipAmount)}</strong></li>` : ''}
      </ul>
      <div class="receipt-total">
        <span>Total (${escapeHtml(latest.paymentMethod)})</span>
        <strong>${money(latest.total)}</strong>
      </div>
    </div>

    <button type="button" class="btn-secondary checkout-btn" id="startNewOrderBtn">Back to menu</button>

    ${older.length ? `
      <h3 class="past-orders-title">Earlier orders</h3>
      ${older.map((ord) => `
        <div class="past-order-card">
          <div>
            <span class="receipt-id">#${escapeHtml(ord.id)} · <small>${escapeHtml(ord.statusLabel || ord.status || 'Confirmed')}</small></span>
            <div class="cart-item-options">${ord.items.length} item(s) · ${money(ord.total)} · ${new Date(ord.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
          </div>
          <button type="button" class="reorder-btn" data-reorder-id="${escapeHtml(ord.id)}">Order again</button>
        </div>
      `).join('')}
    ` : ''}
  `;
}

function openDrawer(step = 'cart') {
  if (el.dishModal.classList.contains('open')) {
    closeDishModal();
  }
  state.drawerLastFocus = document.activeElement;
  setDrawerStep(step);
  if (step === 'receipt') {
    startReceiptPolling();
  } else {
    stopReceiptPolling();
  }
  el.cartPanel.classList.add('open');
  el.overlay.classList.add('open');
  el.cartPanel.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  el.closeCart.focus();
}

function closeDrawer() {
  if (!el.cartPanel.classList.contains('open')) return;
  stopReceiptPolling();
  el.cartPanel.classList.remove('open');
  el.overlay.classList.remove('open');
  el.cartPanel.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  if (state.drawerLastFocus && document.contains(state.drawerLastFocus) && typeof state.drawerLastFocus.focus === 'function') {
    state.drawerLastFocus.focus();
  }
}

function calculateModalTotal() {
  const item = menuById.get(state.modalDishId);
  if (!item) return 0;

  const sizeInput = el.customizeForm.querySelector('input[name="size"]:checked');
  const sizeExtra = sizeInput ? Number(sizeInput.dataset.extra || 0) : 0;

  let addonsExtra = 0;
  el.customizeForm.querySelectorAll('input[name="addon"]:checked').forEach((box) => {
    addonsExtra += Number(box.dataset.price || 0);
  });

  return (item.price + sizeExtra + addonsExtra) * state.modalQty;
}

function updateModalSubmitLabel() {
  const action = state.editingCartKey ? 'Save changes' : 'Add to order';
  el.modalSubmitBtn.textContent = `${action} · ${money(calculateModalTotal())}`;
  el.modalQtyValue.textContent = state.modalQty;
}

function openDishModal(id, existingLine = null) {
  const item = menuById.get(id);
  if (!item) return;

  state.modalLastFocus = document.activeElement;
  state.modalDishId = id;
  state.editingCartKey = existingLine ? existingLine.key : null;
  state.modalQty = existingLine ? existingLine.qty : 1;

  el.customizeForm.reset();
  el.modalMedia.classList.remove('is-fallback');
  const existingFallback = el.modalMedia.querySelector('.fallback-monogram');
  if (existingFallback) existingFallback.remove();

  el.modalImg.src = item.image;
  el.modalImg.alt = item.name;
  el.modalBadge.textContent = item.badge;
  el.modalMeta.textContent = `${item.category} · ${item.time}`;
  el.modalTitle.textContent = item.name;
  el.modalBasePrice.textContent = money(item.price);
  el.modalDesc.textContent = item.description;

  if (existingLine) {
    const sizeRadio = el.customizeForm.querySelector(`input[name="size"][value="${existingLine.size}"]`);
    if (sizeRadio) sizeRadio.checked = true;
    const spiceRadio = el.customizeForm.querySelector(`input[name="spice"][value="${existingLine.spice}"]`);
    if (spiceRadio) spiceRadio.checked = true;
    existingLine.addons.forEach((addonName) => {
      const box = el.customizeForm.querySelector(`input[name="addon"][value="${addonName}"]`);
      if (box) box.checked = true;
    });
    el.dishNote.value = existingLine.note || '';
  } else {
    const defaultSpice = item.spiceLabel.includes('Hot') ? 'Extra Hot' : 'Medium';
    const spiceRadio = el.customizeForm.querySelector(`input[name="spice"][value="${defaultSpice}"]`);
    if (spiceRadio) spiceRadio.checked = true;
  }

  updateModalSubmitLabel();

  el.dishModal.classList.add('open');
  el.overlay.classList.add('open');
  el.dishModal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  el.closeModal.focus();
}

function closeDishModal() {
  if (!el.dishModal.classList.contains('open')) return;
  const wasEditing = Boolean(state.editingCartKey);
  el.dishModal.classList.remove('open');
  if (!wasEditing) {
    el.overlay.classList.remove('open');
    document.body.style.overflow = '';
  }
  el.dishModal.setAttribute('aria-hidden', 'true');
  state.modalDishId = null;
  state.editingCartKey = null;
  if (state.modalLastFocus && document.contains(state.modalLastFocus) && typeof state.modalLastFocus.focus === 'function') {
    state.modalLastFocus.focus();
  } else if (wasEditing) {
    el.closeCart.focus();
  }
}

function showToast(text) {
  el.toast.textContent = text;
  el.toast.classList.add('show');
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2300);
}

// Event Listeners
el.menuSearch.addEventListener('input', (event) => {
  state.searchQuery = event.target.value;
  renderMenu();
});

el.clearSearch.addEventListener('click', () => {
  state.searchQuery = '';
  el.menuSearch.value = '';
  el.menuSearch.focus();
  renderMenu();
});

el.menuSort.addEventListener('change', (event) => {
  state.sortBy = event.target.value;
  renderMenu();
});

el.categoryFilters.addEventListener('click', (event) => {
  const btn = event.target.closest('[data-filter]');
  if (!btn) return;
  state.activeCategory = btn.dataset.filter;
  el.categoryFilters.querySelectorAll('.filter').forEach((node) => {
    const active = node === btn;
    node.classList.toggle('active', active);
    node.setAttribute('aria-pressed', String(active));
  });
  renderMenu();
});

el.tagFilters.addEventListener('click', (event) => {
  const btn = event.target.closest('[data-tag]');
  if (!btn) return;
  const tag = btn.dataset.tag;
  if (state.activeTags.has(tag)) {
    state.activeTags.delete(tag);
  } else {
    state.activeTags.add(tag);
  }
  const active = state.activeTags.has(tag);
  btn.classList.toggle('active', active);
  btn.setAttribute('aria-pressed', String(active));
  renderMenu();
});

function resetAllFilters() {
  state.activeCategory = 'All';
  state.activeTags.clear();
  state.searchQuery = '';
  state.sortBy = 'featured';
  el.menuSearch.value = '';
  el.menuSort.value = 'featured';
  el.categoryFilters.querySelectorAll('.filter').forEach((btn) => {
    const active = btn.dataset.filter === 'All';
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
  el.tagFilters.querySelectorAll('.tag-pill').forEach((btn) => {
    btn.classList.remove('active');
    btn.setAttribute('aria-pressed', 'false');
  });
  renderMenu();
}

el.resultsMeta.addEventListener('click', (event) => {
  if (event.target.closest('#resetFiltersBtn')) resetAllFilters();
});

el.menuGrid.addEventListener('click', (event) => {
  if (event.target.closest('#emptyResetBtn')) {
    resetAllFilters();
    return;
  }

  const favBtn = event.target.closest('[data-fav-id]');
  if (favBtn) {
    event.stopPropagation();
    const id = favBtn.dataset.favId;
    if (state.favorites.has(id)) {
      state.favorites.delete(id);
      showToast('Removed from saved dishes');
    } else {
      state.favorites.add(id);
      showToast('Saved to favorites');
    }
    saveFavorites();
    renderMenu();
    return;
  }

  const quickBtn = event.target.closest('[data-quick-add]');
  if (quickBtn) {
    addLineToCart({ id: quickBtn.dataset.quickAdd });
    return;
  }

  const openTarget = event.target.closest('[data-open-dish]');
  if (openTarget) {
    openDishModal(openTarget.dataset.openDish);
  }
});

el.menuGrid.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  const art = event.target.closest('.food-art[data-open-dish]');
  if (!art) return;
  event.preventDefault();
  openDishModal(art.dataset.openDish);
});

el.menuGrid.addEventListener('error', (event) => {
  const img = event.target;
  if (!(img instanceof HTMLImageElement)) return;
  const art = img.closest('.food-art');
  if (!art || art.classList.contains('is-fallback')) return;
  const card = art.closest('[data-card-id]');
  const item = card ? menuById.get(card.dataset.cardId) : null;
  art.classList.add('is-fallback');
  art.insertAdjacentHTML('beforeend', `<span class="fallback-monogram" aria-hidden="true">${escapeHtml(getInitials(item ? item.name : 'CMD'))}</span>`);
}, true);

el.modalImg.addEventListener('error', () => {
  const item = menuById.get(state.modalDishId);
  if (el.modalMedia.classList.contains('is-fallback')) return;
  el.modalMedia.classList.add('is-fallback');
  el.modalMedia.insertAdjacentHTML('beforeend', `<span class="fallback-monogram" aria-hidden="true">${escapeHtml(getInitials(item ? item.name : 'CMD'))}</span>`);
});

el.cartItems.addEventListener('error', (event) => {
  const img = event.target;
  if (!(img instanceof HTMLImageElement)) return;
  const thumb = img.closest('.cart-thumb');
  if (!thumb) return;
  thumb.className = 'cart-emoji';
  thumb.textContent = getInitials(img.alt || 'CMD');
}, true);

el.customizeForm.addEventListener('change', updateModalSubmitLabel);

el.modalQtyDec.addEventListener('click', () => {
  if (state.modalQty > 1) {
    state.modalQty -= 1;
    updateModalSubmitLabel();
  }
});

el.modalQtyInc.addEventListener('click', () => {
  if (state.modalQty < 20) {
    state.modalQty += 1;
    updateModalSubmitLabel();
  }
});

el.customizeForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const item = menuById.get(state.modalDishId);
  if (!item) return;

  const sizeInput = el.customizeForm.querySelector('input[name="size"]:checked');
  const spiceInput = el.customizeForm.querySelector('input[name="spice"]:checked');
  const size = sizeInput ? sizeInput.value : 'Regular';
  const sizeExtra = sizeInput ? Number(sizeInput.dataset.extra || 0) : 0;
  const spice = spiceInput ? spiceInput.value : 'Medium';

  const addons = [];
  let addonsExtra = 0;
  el.customizeForm.querySelectorAll('input[name="addon"]:checked').forEach((box) => {
    addons.push(box.value);
    addonsExtra += Number(box.dataset.price || 0);
  });

  if (state.editingCartKey) {
    state.cart = state.cart.filter((line) => line.key !== state.editingCartKey);
  }

  addLineToCart({
    id: item.id,
    size,
    spice,
    addons,
    extraUnitPrice: sizeExtra + addonsExtra,
    note: el.dishNote.value,
    qty: state.modalQty
  });

  if (state.editingCartKey) {
    showToast(`${item.name} updated`);
  }

  closeDishModal();
});

el.closeModal.addEventListener('click', closeDishModal);
el.dishModal.addEventListener('click', (event) => {
  if (event.target === el.dishModal) closeDishModal();
});

el.cartItems.addEventListener('click', (event) => {
  const emptyAddBtn = event.target.closest('[data-empty-add]');
  if (emptyAddBtn) {
    addLineToCart({ id: emptyAddBtn.dataset.emptyAdd });
    return;
  }

  const editBtn = event.target.closest('[data-edit-key]');
  if (editBtn) {
    const line = state.cart.find((entry) => entry.key === editBtn.dataset.editKey);
    if (line) openDishModal(line.id, line);
    return;
  }

  const qtyBtn = event.target.closest('[data-qty-key]');
  if (qtyBtn) {
    const line = state.cart.find((entry) => entry.key === qtyBtn.dataset.qtyKey);
    if (!line) return;
    line.qty += Number(qtyBtn.dataset.delta);
    if (line.qty <= 0) {
      state.cart = state.cart.filter((entry) => entry.key !== line.key);
    }
    saveCart();
    renderCart();
    return;
  }

  const removeBtn = event.target.closest('[data-remove-key]');
  if (removeBtn) {
    state.cart = state.cart.filter((entry) => entry.key !== removeBtn.dataset.removeKey);
    saveCart();
    renderCart();
  }
});

el.promoStatus.addEventListener('click', (event) => {
  if (!event.target.closest('#removePromoBtn')) return;
  state.promoCode = null;
  el.promoInput.value = '';
  el.promoStatus.textContent = '';
  el.promoStatus.classList.remove('is-error');
  renderCart();
});

el.tipChoices.addEventListener('click', (event) => {
  const btn = event.target.closest('[data-tip]');
  if (!btn) return;
  state.tipRate = Number(btn.dataset.tip || 0);
  el.tipChoices.querySelectorAll('.tip-btn').forEach((node) => {
    const active = node === btn;
    node.classList.toggle('active', active);
    node.setAttribute('aria-pressed', String(active));
  });
  updateCheckoutTotals();
});

el.upsellList.addEventListener('click', (event) => {
  const btn = event.target.closest('[data-quick-add]');
  if (btn) addLineToCart({ id: btn.dataset.quickAdd });
});

document.querySelectorAll('.fulfillment-btn').forEach((btn) => {
  btn.addEventListener('click', () => setFulfillmentMode(btn.dataset.mode));
});

el.applyPromo.addEventListener('click', async () => {
  const code = el.promoInput.value.trim().toUpperCase();
  if (!code) {
    state.promoCode = null;
    el.promoStatus.textContent = '';
    el.promoStatus.classList.remove('is-error');
    renderCart();
    return;
  }

  try {
    const result = await apiRequest('/api/promo/validate', {
      method: 'POST',
      body: JSON.stringify({ code })
    });
    state.promoCode = result.code;
    el.promoStatus.classList.remove('is-error');
    renderCart();
  } catch (err) {
    if (!state.apiConnected && PROMO_CODES[code]) {
      state.promoCode = code;
      el.promoStatus.classList.remove('is-error');
      renderCart();
      return;
    }
    el.promoStatus.textContent = err.message || 'Code not recognized. Try WELCOME10 or FREEDEL.';
    el.promoStatus.classList.add('is-error');
  }
});

el.clearCart.addEventListener('click', () => {
  state.cart = [];
  state.promoCode = null;
  el.promoInput.value = '';
  el.promoStatus.textContent = '';
  saveCart();
  renderCart();
  showToast('Order cleared');
});

function syncCardFieldsVisibility() {
  const paymentInput = el.checkoutView.querySelector('input[name="paymentMethod"]:checked');
  const isCard = paymentInput && paymentInput.value === 'Pay online';
  el.cardFields.hidden = !isCard;
  el.cardNumber.required = Boolean(isCard);
  el.cardExpiry.required = Boolean(isCard);
  el.cardCvc.required = Boolean(isCard);
}

el.paymentMethodChoices.addEventListener('change', syncCardFieldsVisibility);

el.fillTestCardBtn.addEventListener('click', () => {
  el.cardNumber.value = '4242 4242 4242 4242';
  el.cardExpiry.value = '12/28';
  el.cardCvc.value = '424';
});

el.cardNumber.addEventListener('input', () => {
  const digits = el.cardNumber.value.replace(/\D/g, '').slice(0, 19);
  el.cardNumber.value = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
});

el.cardExpiry.addEventListener('input', () => {
  const digits = el.cardExpiry.value.replace(/\D/g, '').slice(0, 4);
  el.cardExpiry.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
});

el.checkout.addEventListener('click', () => {
  syncCardFieldsVisibility();
  setDrawerStep('checkout');
});
el.backToCart.addEventListener('click', () => setDrawerStep('cart'));

el.checkoutView.addEventListener('submit', async (event) => {
  event.preventDefault();
  const { count, tipAmount, totalWithTip } = getCartTotals();
  if (!count) return;

  const placeBtn = document.querySelector('#placeOrderBtn');
  const paymentInput = el.checkoutView.querySelector('input[name="paymentMethod"]:checked');
  const timingInput = el.checkoutView.querySelector('input[name="orderTiming"]:checked');
  const paymentMethod = paymentInput ? paymentInput.value : 'Pay at handoff';

  const payload = {
    customerName: el.customerName.value.trim(),
    phone: el.customerPhone.value.trim(),
    mode: state.fulfillmentMode,
    address: state.deliveryAddress.value.trim(),
    notes: el.deliveryNotes.value.trim(),
    timing: timingInput ? timingInput.value : 'ASAP (20–30 min)',
    paymentMethod,
    paymentCard: paymentMethod === 'Pay online'
      ? {
          number: el.cardNumber.value,
          expiry: el.cardExpiry.value,
          cvc: el.cardCvc.value
        }
      : undefined,
    tipRate: state.tipRate,
    promoCode: state.promoCode,
    items: state.cart.map((line) => ({
      id: line.id,
      size: line.size,
      spice: line.spice,
      addons: line.addons || [],
      note: line.note || '',
      qty: line.qty
    }))
  };

  if (placeBtn) {
    placeBtn.disabled = true;
    placeBtn.textContent = 'Sending to kitchen...';
  }

  let savedOrder = null;
  try {
    const response = await apiRequest('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    savedOrder = response.order;
  } catch (err) {
    if (err.status && err.status >= 400 && err.status < 500) {
      showToast(err.message);
      if (placeBtn) {
        placeBtn.disabled = false;
        updateCheckoutTotals();
      }
      return;
    }

    // Fallback when running static file:// without backend
    savedOrder = {
      id: `CMD-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: Date.now(),
      status: 'Confirmed',
      ...payload,
      tipAmount,
      total: totalWithTip,
      items: state.cart.map((line) => {
        const item = menuById.get(line.id);
        return {
          ...line,
          name: item ? item.name : line.id
        };
      })
    };
  } finally {
    if (placeBtn) placeBtn.disabled = false;
  }

  state.orders.unshift(savedOrder);
  saveOrders();

  state.cart = [];
  state.promoCode = null;
  state.tipRate = 0;
  el.tipChoices.querySelectorAll('.tip-btn').forEach((btn) => {
    const isZero = btn.dataset.tip === '0';
    btn.classList.toggle('active', isZero);
    btn.setAttribute('aria-pressed', String(isZero));
  });
  el.promoInput.value = '';
  el.promoStatus.textContent = '';
  saveCart();
  renderCart();
  setDrawerStep('receipt');
  startReceiptPolling();
  showToast(`Order #${savedOrder.id} sent to kitchen`);
});

el.receiptContent.addEventListener('click', async (event) => {
  if (event.target.closest('#startNewOrderBtn')) {
    closeDrawer();
    return;
  }

  const advanceBtn = event.target.closest('[data-advance-id]');
  if (advanceBtn) {
    const orderId = advanceBtn.dataset.advanceId;
    const nextStatus = advanceBtn.dataset.nextStatus;
    try {
      const { order } = await apiRequest(`/api/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus })
      });
      state.orders = state.orders.map((ord) => (ord.id === order.id ? order : ord));
      saveOrders();
      renderReceipts();
      showToast(`Order #${order.id} updated: ${order.statusLabel}`);
    } catch (err) {
      showToast(err.message);
    }
    return;
  }

  const cancelBtn = event.target.closest('[data-cancel-id]');
  if (cancelBtn) {
    const orderId = cancelBtn.dataset.cancelId;
    try {
      const { order } = await apiRequest(`/api/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'Cancelled' })
      });
      state.orders = state.orders.map((ord) => (ord.id === order.id ? order : ord));
      saveOrders();
      renderReceipts();
      showToast(`Order #${order.id} cancelled`);
    } catch (err) {
      showToast(err.message);
    }
    return;
  }

  const reorderBtn = event.target.closest('[data-reorder-id]');
  if (reorderBtn) {
    const past = state.orders.find((ord) => ord.id === reorderBtn.dataset.reorderId);
    if (!past) return;
    past.items.forEach((line) => {
      const menuItem = menuById.get(line.id) || menu.find((m) => m.name === line.name);
      if (!menuItem) return;
      addLineToCart({
        id: menuItem.id,
        size: line.size || 'Regular',
        spice: line.spice || 'Medium',
        addons: line.addons || [],
        extraUnitPrice: Math.max(0, line.unitPrice - menuItem.price),
        note: line.note || '',
        qty: line.qty || 1
      });
    });
    setDrawerStep('cart');
    showToast(`Items from #${past.id} added to bag`);
  }
});

el.heroFeaturedBtn.addEventListener('click', () => openDishModal('nigerian-jollof'));
el.heroSuyaBtn.addEventListener('click', () => openDishModal('beef-suya'));
el.visitOrderBtn.addEventListener('click', () => openDrawer('cart'));
el.mobileOrderBtn.addEventListener('click', () => openDrawer('cart'));
el.openOrders.addEventListener('click', () => openDrawer('receipt'));
el.openCart.addEventListener('click', () => openDrawer('cart'));
el.closeCart.addEventListener('click', closeDrawer);
el.overlay.addEventListener('click', () => {
  closeDishModal();
  closeDrawer();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (el.dishModal.classList.contains('open')) {
      closeDishModal();
    } else if (el.cartPanel.classList.contains('open')) {
      closeDrawer();
    }
  }
});

if (el.year) {
  el.year.textContent = new Date().getFullYear();
}

renderCategoryCounts();
renderMenu();
renderCart();

if (state.apiConnected) {
  apiRequest('/api/menu')
    .then((data) => hydrateMenuFromServer(data.items))
    .catch(() => {});
  syncOrdersFromBackend();
}
