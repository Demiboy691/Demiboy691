const CART_STORAGE_KEY = 'cmd-food-cart-v2';
const ORDERS_STORAGE_KEY = 'cmd-food-orders-v1';

const EMPTY_PICK_IDS = ['nigerian-jollof', 'beef-suya', 'crispy-plantain'];
const UPSELL_IDS = ['crispy-plantain', 'moi-moi', 'puff-puff', 'kilishi'];

const state = {
  menu: [],
  menuById: new Map(),
  config: { freeDeliveryThreshold: 35000, deliveryFee: 2500 },
  cart: [],
  orders: [],
  fulfillmentMode: 'delivery',
  promoCode: null,
  tipRate: 0,
  activeTab: 'checkout',
  editingKey: null,
  editQty: 1,
  pollTimer: null,
  toastTimer: null
};

const el = {
  headerBagCount: document.querySelector('#headerBagCount'),
  headerOrdersCount: document.querySelector('#headerOrdersCount'),
  checkoutWorkspace: document.querySelector('#checkoutWorkspace'),
  trackerWorkspace: document.querySelector('#trackerWorkspace'),
  fulfillmentHint: document.querySelector('#fulfillmentHint'),
  deliveryMeter: document.querySelector('#deliveryMeter'),
  orderNote: document.querySelector('#orderNote'),
  meterFill: document.querySelector('#meterFill'),
  bagTitleCount: document.querySelector('#bagTitleCount'),
  clearBagBtn: document.querySelector('#clearBagBtn'),
  orderItems: document.querySelector('#orderItems'),
  upsellStrip: document.querySelector('#upsellStrip'),
  upsellList: document.querySelector('#upsellList'),
  orderCheckoutForm: document.querySelector('#orderCheckoutForm'),
  customerName: document.querySelector('#customerName'),
  customerPhone: document.querySelector('#customerPhone'),
  deliveryFields: document.querySelector('#deliveryFields'),
  deliveryAddress: document.querySelector('#deliveryAddress'),
  deliveryNotes: document.querySelector('#deliveryNotes'),
  timingLabel: document.querySelector('#timingLabel'),
  paymentMethodChoices: document.querySelector('#paymentMethodChoices'),
  cardFields: document.querySelector('#cardFields'),
  fillTestCardBtn: document.querySelector('#fillTestCardBtn'),
  cardNumber: document.querySelector('#cardNumber'),
  cardExpiry: document.querySelector('#cardExpiry'),
  cardCvc: document.querySelector('#cardCvc'),
  summaryRecapList: document.querySelector('#summaryRecapList'),
  promoInput: document.querySelector('#promoInput'),
  applyPromoBtn: document.querySelector('#applyPromoBtn'),
  promoStatus: document.querySelector('#promoStatus'),
  tipPreview: document.querySelector('#tipPreview'),
  tipChoices: document.querySelector('#tipChoices'),
  subtotal: document.querySelector('#subtotal'),
  discountRow: document.querySelector('#discountRow'),
  discountLabel: document.querySelector('#discountLabel'),
  discountAmount: document.querySelector('#discountAmount'),
  deliveryLabel: document.querySelector('#deliveryLabel'),
  deliveryFee: document.querySelector('#deliveryFee'),
  tipRow: document.querySelector('#tipRow'),
  tipFee: document.querySelector('#tipFee'),
  grandTotal: document.querySelector('#grandTotal'),
  placeOrderBtn: document.querySelector('#placeOrderBtn'),
  trackerContent: document.querySelector('#trackerContent'),
  backToCheckoutBtn: document.querySelector('#backToCheckoutBtn'),
  editModal: document.querySelector('#editModal'),
  editModalTitle: document.querySelector('#editModalTitle'),
  closeEditModal: document.querySelector('#closeEditModal'),
  editItemForm: document.querySelector('#editItemForm'),
  editDishNote: document.querySelector('#editDishNote'),
  editQtyDec: document.querySelector('#editQtyDec'),
  editQtyVal: document.querySelector('#editQtyVal'),
  editQtyInc: document.querySelector('#editQtyInc'),
  saveEditBtn: document.querySelector('#saveEditBtn'),
  oToast: document.querySelector('#oToast')
};

const money = (amount) => `₦${Number(amount || 0).toLocaleString('en-NG', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
})}`;

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(msg) {
  el.oToast.textContent = msg;
  el.oToast.classList.add('show');
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => el.oToast.classList.remove('show'), 2400);
}

function loadCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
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
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveOrders() {
  try {
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(state.orders.slice(0, 8)));
  } catch {
    // Ignore storage errors
  }
}

function buildCartKey(id, size, spice, addons, note) {
  return `${id}|${size}|${spice}|${[...addons].sort().join(',')}|${note.trim().toLowerCase()}`;
}

function addLineToCart({ id, size = 'Regular', spice = 'Medium', addons = [], extraUnitPrice = 0, note = '', qty = 1 }) {
  const item = state.menuById.get(id);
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
    state.cart.push({ key, id, size, spice, addons, note: cleanNote, unitPrice, qty });
  }
  saveCart();
  renderAll();
  showToast(`${item.name} added to bag`);
}

function getTotals() {
  let count = 0;
  let subtotal = 0;
  for (const line of state.cart) {
    count += line.qty;
    subtotal += line.unitPrice * line.qty;
  }

  const discount = state.promoCode === 'WELCOME10' ? Math.round(subtotal * 0.1) : 0;
  const discountedSubtotal = Math.max(0, subtotal - discount);
  const freeByPromo = state.promoCode === 'FREEDEL';
  const freeByThreshold = discountedSubtotal >= state.config.freeDeliveryThreshold;
  const delivery = state.fulfillmentMode === 'pickup' || subtotal === 0 || freeByPromo || freeByThreshold
    ? 0
    : state.config.deliveryFee;

  const tipAmount = subtotal > 0 ? Math.round(discountedSubtotal * state.tipRate) : 0;
  const grandTotal = discountedSubtotal + delivery + tipAmount;

  return { count, subtotal, discount, discountedSubtotal, delivery, tipAmount, grandTotal };
}

function renderAll() {
  const { count, subtotal, discount, discountedSubtotal, delivery, tipAmount, grandTotal } = getTotals();

  el.headerBagCount.textContent = count;
  el.headerOrdersCount.textContent = state.orders.length;
  el.bagTitleCount.textContent = count ? `(${count})` : '';
  el.clearBagBtn.hidden = count === 0;

  // Fulfillment & delivery meter
  const isPickup = state.fulfillmentMode === 'pickup';
  el.deliveryFields.hidden = isPickup;
  el.deliveryAddress.required = !isPickup;
  el.timingLabel.textContent = isPickup ? 'Pickup window' : 'Delivery window';
  el.deliveryMeter.hidden = isPickup;
  if (!isPickup) {
    const pct = Math.min(100, Math.round((discountedSubtotal / state.config.freeDeliveryThreshold) * 100));
    el.meterFill.style.width = `${pct}%`;
    if (subtotal === 0) {
      el.orderNote.textContent = `Free delivery on orders over ${money(state.config.freeDeliveryThreshold)}.`;
    } else if (discountedSubtotal < state.config.freeDeliveryThreshold) {
      el.orderNote.textContent = `Add ${money(state.config.freeDeliveryThreshold - discountedSubtotal)} more to unlock free delivery.`;
    } else {
      el.orderNote.textContent = 'Free delivery unlocked on this order!';
    }
  }

  // Bag items
  if (!count) {
    const picks = EMPTY_PICK_IDS.map((id) => state.menuById.get(id)).filter(Boolean);
    el.orderItems.innerHTML = `
      <div class="o-empty-bag">
        <strong>Your bag is empty</strong>
        <p>Start with a popular Nigerian classic below or return to the full menu.</p>
        <div class="o-quick-picks">
          ${picks.map((item) => `
            <button type="button" class="o-pick-btn" data-quick-add="${escapeHtml(item.id)}">
              <img src="${escapeHtml(item.image)}" alt="">
              <div>
                <strong>${escapeHtml(item.name)}</strong>
                <small>${money(item.price)}</small>
              </div>
              <span class="o-mini-btn">+ Add</span>
            </button>
          `).join('')}
        </div>
      </div>
    `;
  } else {
    el.orderItems.innerHTML = state.cart.map((line) => {
      const item = state.menuById.get(line.id);
      const name = item ? item.name : line.id;
      const image = item ? item.image : '';
      const tags = [line.size, line.spice, ...(line.addons || [])];
      return `
        <div class="o-item">
          <img class="o-item-thumb" src="${escapeHtml(image)}" alt="${escapeHtml(name)}">
          <div class="o-item-main">
            <strong>${escapeHtml(name)}</strong>
            <div class="o-opt-tags">
              ${tags.map((t) => `<span class="o-opt-tag">${escapeHtml(t)}</span>`).join('')}
            </div>
            ${line.note ? `<div class="o-item-note">Note: “${escapeHtml(line.note)}”</div>` : ''}
            <div class="o-item-controls">
              <div class="o-qty">
                <button type="button" data-qty-key="${escapeHtml(line.key)}" data-delta="-1" aria-label="Decrease quantity">−</button>
                <span>${line.qty}</span>
                <button type="button" data-qty-key="${escapeHtml(line.key)}" data-delta="1" aria-label="Increase quantity">+</button>
              </div>
              <button type="button" class="o-mini-btn" data-edit-key="${escapeHtml(line.key)}">Edit</button>
              <button type="button" class="o-text-btn" data-remove-key="${escapeHtml(line.key)}">Remove</button>
            </div>
          </div>
          <div class="o-item-right">
            <span class="o-item-price">${money(line.unitPrice * line.qty)}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  // Upsells
  const inBag = new Set(state.cart.map((l) => l.id));
  const upsells = UPSELL_IDS.filter((id) => !inBag.has(id))
    .map((id) => state.menuById.get(id))
    .filter((i) => i && i.available !== false)
    .slice(0, 3);
  el.upsellStrip.hidden = !count || !upsells.length;
  el.upsellList.innerHTML = upsells.map((item) => `
    <button type="button" class="o-upsell-chip" data-quick-add="${escapeHtml(item.id)}">
      <img src="${escapeHtml(item.image)}" alt="">
      <div>
        <strong>${escapeHtml(item.name)}</strong>
        <span>+ ${money(item.price)}</span>
      </div>
    </button>
  `).join('');

  // Summary recap
  el.summaryRecapList.innerHTML = count
    ? state.cart.map((line) => {
        const item = state.menuById.get(line.id);
        return `<li><span>${line.qty}× ${escapeHtml(item ? item.name : line.id)}</span><strong>${money(line.unitPrice * line.qty)}</strong></li>`;
      }).join('')
    : '<li style="color:var(--muted)"><span>No items yet</span><strong>₦0</strong></li>';

  // Promo status
  if (state.promoCode) {
    el.promoStatus.classList.remove('is-error');
    el.promoStatus.innerHTML = `<span>Applied: <strong>${escapeHtml(state.promoCode)}</strong></span><button type="button" class="o-text-btn" id="removePromoBtn">Remove</button>`;
  } else if (!el.promoStatus.classList.contains('is-error')) {
    el.promoStatus.innerHTML = '';
  }

  // Totals
  el.tipPreview.textContent = money(tipAmount);
  el.subtotal.textContent = money(subtotal);
  el.discountRow.hidden = discount <= 0;
  el.discountLabel.textContent = state.promoCode ? `(${state.promoCode})` : '';
  el.discountAmount.textContent = `-${money(discount)}`;
  el.deliveryLabel.textContent = isPickup ? 'Pickup' : 'Delivery';
  el.deliveryFee.textContent = isPickup ? 'Free' : (delivery === 0 ? (subtotal ? 'Free' : '₦0') : money(delivery));
  el.tipRow.hidden = tipAmount <= 0;
  el.tipFee.textContent = money(tipAmount);
  el.grandTotal.textContent = money(grandTotal);
  el.placeOrderBtn.disabled = count === 0;
  el.placeOrderBtn.textContent = count ? `Place Order · ${money(grandTotal)}` : 'Place Order · ₦0';
}

function renderTracker() {
  if (!state.orders.length) {
    el.trackerContent.innerHTML = `
      <div class="o-empty-bag">
        <strong>No orders placed yet</strong>
        <p>Once you submit an order, you can track its live kitchen progress here.</p>
      </div>
    `;
    return;
  }

  const [latest, ...older] = state.orders;
  const isCancelled = latest.status === 'Cancelled' || latest.stageIndex === -1;
  const stageNames = latest.stageNames || (latest.mode === 'pickup'
    ? ['Confirmed', 'Cooking', 'Ready for pickup']
    : ['Confirmed', 'Cooking', 'Out for delivery']);
  const stageIndex = typeof latest.stageIndex === 'number' ? latest.stageIndex : 0;

  el.trackerContent.innerHTML = `
    <div class="o-track-hero">
      <div class="o-track-top">
        <span class="o-track-id">Order #${escapeHtml(latest.id)}</span>
        <span class="o-track-badge ${isCancelled ? 'cancelled' : ''}">${escapeHtml(isCancelled ? 'Cancelled' : stageNames[stageIndex])}</span>
      </div>
      <p style="margin:6px 0 0; font-size:0.84rem; color:#c2d4ca;">
        ${escapeHtml(latest.customerName)} · ${escapeHtml(latest.mode === 'pickup' ? 'Counter Pickup' : latest.address)} · ${escapeHtml(latest.timing)}
      </p>
      ${!isCancelled ? `
        <div class="o-track-stages">
          ${stageNames.map((n, i) => `<div class="o-stage ${i <= stageIndex ? 'done' : ''}">${escapeHtml(n)}</div>`).join('')}
        </div>
      ` : ''}
      ${!isCancelled && stageIndex < 2 ? `
        <div class="o-track-actions">
          <button type="button" class="o-track-btn" data-advance-id="${escapeHtml(latest.id)}" data-next-status="${stageIndex === 0 ? 'Preparing' : 'Ready'}">
            ${stageIndex === 0 ? 'Mark preparing' : 'Mark ready'}
          </button>
          ${stageIndex === 0 ? `<button type="button" class="o-track-cancel" data-cancel-id="${escapeHtml(latest.id)}">Cancel order</button>` : ''}
        </div>
      ` : ''}
    </div>

    <div class="o-card">
      <h2 style="margin:0 0 12px; font-family:var(--font-display); font-size:1.15rem;">Receipt Breakdown</h2>
      <ul class="o-recap-list" style="margin-bottom:0; border-bottom:0; padding-bottom:0;">
        ${latest.items.map((l) => `<li><span>${l.qty}× ${escapeHtml(l.name)} (${escapeHtml(l.size)}, ${escapeHtml(l.spice)})</span><strong>${money(l.unitPrice * l.qty)}</strong></li>`).join('')}
        ${latest.discount > 0 ? `<li style="color:var(--forest);"><span>Promo discount</span><strong>-${money(latest.discount)}</strong></li>` : ''}
        <li><span>${latest.mode === 'pickup' ? 'Pickup' : 'Delivery'}</span><strong>${latest.deliveryFee ? money(latest.deliveryFee) : 'Free'}</strong></li>
        ${latest.tipAmount > 0 ? `<li><span>Tip</span><strong>${money(latest.tipAmount)}</strong></li>` : ''}
        <li style="margin-top:6px; padding-top:8px; border-top:1px solid var(--line); font-weight:700; font-size:0.98rem;">
          <span>Total (${escapeHtml(latest.paymentMethod)} · ${escapeHtml(latest.paymentStatus || '')})</span>
          <strong>${money(latest.total)}</strong>
        </li>
      </ul>
    </div>

    ${older.length ? `
      <div class="o-card">
        <h2 style="margin:0 0 12px; font-family:var(--font-display); font-size:1.1rem;">Past Orders</h2>
        <div style="display:flex; flex-direction:column; gap:10px;">
          ${older.map((ord) => `
            <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; padding:10px 12px; border:1px solid var(--line); border-radius:8px; background:var(--bg);">
              <div>
                <strong style="font-family:var(--font-mono); font-size:0.84rem;">#${escapeHtml(ord.id)}</strong>
                <div style="font-size:0.78rem; color:var(--muted);">${ord.items.length} item(s) · ${money(ord.total)} · ${escapeHtml(ord.statusLabel || ord.status)}</div>
              </div>
              <button type="button" class="o-mini-btn" data-reorder-id="${escapeHtml(ord.id)}">Order again</button>
            </div>
          `).join('')}
        </div>
      </div>
    ` : ''}
  `;
}

function setTab(tab) {
  state.activeTab = tab;
  document.querySelectorAll('[data-page-tab]').forEach((btn) => {
    const active = btn.dataset.pageTab === tab;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  el.checkoutWorkspace.hidden = tab !== 'checkout';
  el.trackerWorkspace.hidden = tab !== 'tracker';

  clearInterval(state.pollTimer);
  if (tab === 'tracker') {
    syncOrders();
    renderTracker();
    state.pollTimer = setInterval(syncOrders, 8000);
  }
}

async function syncOrders() {
  if (!state.orders.length) return;
  try {
    const ids = state.orders.map((o) => o.id).join(',');
    const res = await fetch(`/api/orders?ids=${encodeURIComponent(ids)}`);
    if (!res.ok) return;
    const { orders } = await res.json();
    const byId = new Map((orders || []).map((o) => [o.id, o]));
    state.orders = state.orders.map((o) => byId.get(o.id) || o);
    saveOrders();
    if (state.activeTab === 'tracker') renderTracker();
  } catch {
    // Ignore transient network errors
  }
}

function openEditModal(key) {
  const line = state.cart.find((l) => l.key === key);
  if (!line) return;
  const item = state.menuById.get(line.id);
  state.editingKey = key;
  state.editQty = line.qty;

  el.editItemForm.reset();
  el.editModalTitle.textContent = item ? item.name : line.id;
  const sizeInput = el.editItemForm.querySelector(`input[name="size"][value="${line.size}"]`);
  if (sizeInput) sizeInput.checked = true;
  const spiceInput = el.editItemForm.querySelector(`input[name="spice"][value="${line.spice}"]`);
  if (spiceInput) spiceInput.checked = true;
  (line.addons || []).forEach((name) => {
    const box = el.editItemForm.querySelector(`input[name="addon"][value="${name}"]`);
    if (box) box.checked = true;
  });
  el.editDishNote.value = line.note || '';
  updateEditPrice();
  el.editModal.hidden = false;
}

function updateEditPrice() {
  const line = state.cart.find((l) => l.key === state.editingKey);
  if (!line) return;
  const item = state.menuById.get(line.id);
  const base = item ? item.price : line.unitPrice;
  const sizeExtra = Number(el.editItemForm.querySelector('input[name="size"]:checked')?.dataset.extra || 0);
  let addonExtra = 0;
  el.editItemForm.querySelectorAll('input[name="addon"]:checked').forEach((b) => {
    addonExtra += Number(b.dataset.price || 0);
  });
  el.editQtyVal.textContent = state.editQty;
  el.saveEditBtn.textContent = `Save · ${money((base + sizeExtra + addonExtra) * state.editQty)}`;
}

// Event Listeners
document.querySelectorAll('[data-page-tab]').forEach((btn) => {
  btn.addEventListener('click', () => setTab(btn.dataset.pageTab));
});

el.backToCheckoutBtn.addEventListener('click', () => setTab('checkout'));

document.querySelectorAll('.o-fulfill-card').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.fulfillmentMode = btn.dataset.mode;
    document.querySelectorAll('.o-fulfill-card').forEach((node) => {
      const active = node === btn;
      node.classList.toggle('active', active);
      node.setAttribute('aria-pressed', String(active));
    });
    renderAll();
  });
});

el.orderItems.addEventListener('click', (e) => {
  const addBtn = e.target.closest('[data-quick-add]');
  if (addBtn) {
    addLineToCart({ id: addBtn.dataset.quickAdd });
    return;
  }
  const qtyBtn = e.target.closest('[data-qty-key]');
  if (qtyBtn) {
    const line = state.cart.find((l) => l.key === qtyBtn.dataset.qtyKey);
    if (!line) return;
    line.qty += Number(qtyBtn.dataset.delta);
    if (line.qty <= 0) state.cart = state.cart.filter((l) => l.key !== line.key);
    saveCart();
    renderAll();
    return;
  }
  const editBtn = e.target.closest('[data-edit-key]');
  if (editBtn) {
    openEditModal(editBtn.dataset.editKey);
    return;
  }
  const removeBtn = e.target.closest('[data-remove-key]');
  if (removeBtn) {
    state.cart = state.cart.filter((l) => l.key !== removeBtn.dataset.removeKey);
    saveCart();
    renderAll();
  }
});

el.upsellList.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-quick-add]');
  if (btn) addLineToCart({ id: btn.dataset.quickAdd });
});

el.clearBagBtn.addEventListener('click', () => {
  state.cart = [];
  state.promoCode = null;
  saveCart();
  renderAll();
  showToast('Bag cleared');
});

el.applyPromoBtn.addEventListener('click', async () => {
  const code = el.promoInput.value.trim().toUpperCase();
  if (!code) {
    state.promoCode = null;
    el.promoStatus.classList.remove('is-error');
    renderAll();
    return;
  }
  try {
    const res = await fetch('/api/promo/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Invalid promo code');
    state.promoCode = data.code;
    el.promoStatus.classList.remove('is-error');
    renderAll();
  } catch (err) {
    el.promoStatus.classList.add('is-error');
    el.promoStatus.textContent = err.message;
  }
});

el.promoStatus.addEventListener('click', (e) => {
  if (!e.target.closest('#removePromoBtn')) return;
  state.promoCode = null;
  el.promoInput.value = '';
  el.promoStatus.classList.remove('is-error');
  renderAll();
});

el.tipChoices.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-tip]');
  if (!btn) return;
  state.tipRate = Number(btn.dataset.tip || 0);
  el.tipChoices.querySelectorAll('.o-tip-btn').forEach((n) => {
    const active = n === btn;
    n.classList.toggle('active', active);
    n.setAttribute('aria-pressed', String(active));
  });
  renderAll();
});

function syncCardFields() {
  const method = el.orderCheckoutForm.querySelector('input[name="paymentMethod"]:checked')?.value;
  const isCard = method === 'Pay online';
  el.cardFields.hidden = !isCard;
  el.cardNumber.required = isCard;
  el.cardExpiry.required = isCard;
  el.cardCvc.required = isCard;
}

el.paymentMethodChoices.addEventListener('change', syncCardFields);
el.fillTestCardBtn.addEventListener('click', () => {
  el.cardNumber.value = '4242 4242 4242 4242';
  el.cardExpiry.value = '12/28';
  el.cardCvc.value = '424';
});
el.cardNumber.addEventListener('input', () => {
  const d = el.cardNumber.value.replace(/\D/g, '').slice(0, 19);
  el.cardNumber.value = d.replace(/(\d{4})(?=\d)/g, '$1 ');
});
el.cardExpiry.addEventListener('input', () => {
  const d = el.cardExpiry.value.replace(/\D/g, '').slice(0, 4);
  el.cardExpiry.value = d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
});

el.orderCheckoutForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!state.cart.length) return;
  if (!el.orderCheckoutForm.reportValidity()) return;

  const paymentMethod = el.orderCheckoutForm.querySelector('input[name="paymentMethod"]:checked')?.value || 'Pay at handoff';
  const timing = el.orderCheckoutForm.querySelector('input[name="orderTiming"]:checked')?.value || 'ASAP (20–30 min)';

  const payload = {
    customerName: el.customerName.value.trim(),
    phone: el.customerPhone.value.trim(),
    mode: state.fulfillmentMode,
    address: el.deliveryAddress.value.trim(),
    notes: el.deliveryNotes.value.trim(),
    timing,
    paymentMethod,
    paymentCard: paymentMethod === 'Pay online'
      ? { number: el.cardNumber.value, expiry: el.cardExpiry.value, cvc: el.cardCvc.value }
      : undefined,
    tipRate: state.tipRate,
    promoCode: state.promoCode,
    items: state.cart.map((l) => ({
      id: l.id,
      size: l.size,
      spice: l.spice,
      addons: l.addons || [],
      note: l.note || '',
      qty: l.qty
    }))
  };

  el.placeOrderBtn.disabled = true;
  el.placeOrderBtn.textContent = 'Sending to kitchen...';

  try {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not place order');

    state.orders.unshift(data.order);
    saveOrders();
    state.cart = [];
    state.promoCode = null;
    state.tipRate = 0;
    saveCart();
    renderAll();
    setTab('tracker');
    showToast(`Order #${data.order.id} confirmed!`);
  } catch (err) {
    showToast(err.message);
    renderAll();
  }
});

el.trackerContent.addEventListener('click', async (e) => {
  const adv = e.target.closest('[data-advance-id]');
  if (adv) {
    const res = await fetch(`/api/orders/${encodeURIComponent(adv.dataset.advanceId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: adv.dataset.nextStatus })
    });
    if (res.ok) {
      const { order } = await res.json();
      state.orders = state.orders.map((o) => (o.id === order.id ? order : o));
      saveOrders();
      renderTracker();
    }
    return;
  }
  const can = e.target.closest('[data-cancel-id]');
  if (can) {
    const res = await fetch(`/api/orders/${encodeURIComponent(can.dataset.cancelId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Cancelled' })
    });
    if (res.ok) {
      const { order } = await res.json();
      state.orders = state.orders.map((o) => (o.id === order.id ? order : o));
      saveOrders();
      renderTracker();
      showToast(`Order #${order.id} cancelled`);
    }
    return;
  }
  const reord = e.target.closest('[data-reorder-id]');
  if (reord) {
    const past = state.orders.find((o) => o.id === reord.dataset.reorderId);
    if (!past) return;
    past.items.forEach((l) => {
      const m = state.menuById.get(l.id) || state.menu.find((x) => x.name === l.name);
      if (!m) return;
      addLineToCart({
        id: m.id,
        size: l.size || 'Regular',
        spice: l.spice || 'Medium',
        addons: l.addons || [],
        extraUnitPrice: Math.max(0, l.unitPrice - m.price),
        note: l.note || '',
        qty: l.qty || 1
      });
    });
    setTab('checkout');
  }
});

el.editItemForm.addEventListener('change', updateEditPrice);
el.editQtyDec.addEventListener('click', () => {
  if (state.editQty > 1) {
    state.editQty -= 1;
    updateEditPrice();
  }
});
el.editQtyInc.addEventListener('click', () => {
  if (state.editQty < 20) {
    state.editQty += 1;
    updateEditPrice();
  }
});
el.editItemForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const old = state.cart.find((l) => l.key === state.editingKey);
  if (!old) return;
  const size = el.editItemForm.querySelector('input[name="size"]:checked')?.value || 'Regular';
  const sizeExtra = Number(el.editItemForm.querySelector('input[name="size"]:checked')?.dataset.extra || 0);
  const spice = el.editItemForm.querySelector('input[name="spice"]:checked')?.value || 'Medium';
  const addons = [];
  let addonExtra = 0;
  el.editItemForm.querySelectorAll('input[name="addon"]:checked').forEach((b) => {
    addons.push(b.value);
    addonExtra += Number(b.dataset.price || 0);
  });

  state.cart = state.cart.filter((l) => l.key !== state.editingKey);
  addLineToCart({
    id: old.id,
    size,
    spice,
    addons,
    extraUnitPrice: sizeExtra + addonExtra,
    note: el.editDishNote.value,
    qty: state.editQty
  });
  el.editModal.hidden = true;
});
el.closeEditModal.addEventListener('click', () => { el.editModal.hidden = true; });
el.editModal.addEventListener('click', (e) => { if (e.target === el.editModal) el.editModal.hidden = true; });

async function init() {
  state.cart = loadCart();
  state.orders = loadOrders();
  try {
    const res = await fetch('/api/menu');
    const data = await res.json();
    state.menu = data.items || [];
    state.menuById = new Map(state.menu.map((i) => [i.id, i]));
    if (data.config) {
      state.config = {
        freeDeliveryThreshold: data.config.freeDeliveryThreshold || 35000,
        deliveryFee: data.config.deliveryFee || 2500
      };
    }
  } catch {
    showToast('Unable to load menu from server');
  }
  if (window.location.hash === '#tracker') {
    setTab('tracker');
  }
  renderAll();
  syncOrders();
}

init();
