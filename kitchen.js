const PIN_STORAGE_KEY = 'cmd-food-kitchen-pin';

const kState = {
  orders: [],
  menu: [],
  stats: {
    totalOrders: 0,
    activeOrders: 0,
    preparingOrders: 0,
    readyOrders: 0,
    completedOrders: 0,
    revenue: 0,
    paidRevenue: 0,
    dueRevenue: 0,
    averageOrderValue: 0,
    topDishes: []
  },
  statusFilter: 'Active',
  fulfillmentFilter: 'All',
  paymentFilter: 'All',
  searchQuery: '',
  sortBy: 'newest',
  viewMode: 'board',
  activeTab: 'orders',
  autoRefresh: true,
  soundEnabled: false,
  knownOrderIds: null,
  inspectedOrderId: null,
  pin: sessionStorage.getItem(PIN_STORAGE_KEY) || '',
  timer: null,
  toastTimer: null
};

const kEl = {
  syncStatus: document.querySelector('#syncStatus'),
  soundToggle: document.querySelector('#soundToggle'),
  autoRefreshToggle: document.querySelector('#autoRefreshToggle'),
  createDemoOrderBtn: document.querySelector('#createDemoOrderBtn'),
  refreshBtn: document.querySelector('#refreshBtn'),
  statActive: document.querySelector('#statActive'),
  statSubActive: document.querySelector('#statSubActive'),
  statTotal: document.querySelector('#statTotal'),
  statCompleted: document.querySelector('#statCompleted'),
  statRevenue: document.querySelector('#statRevenue'),
  statAvg: document.querySelector('#statAvg'),
  statPaid: document.querySelector('#statPaid'),
  statDue: document.querySelector('#statDue'),
  ordersTabCount: document.querySelector('#ordersTabCount'),
  menuTabCount: document.querySelector('#menuTabCount'),
  ordersPanel: document.querySelector('#ordersPanel'),
  menuPanel: document.querySelector('#menuPanel'),
  insightsPanel: document.querySelector('#insightsPanel'),
  orderSearch: document.querySelector('#orderSearch'),
  fulfillmentFilter: document.querySelector('#fulfillmentFilter'),
  paymentFilter: document.querySelector('#paymentFilter'),
  orderSort: document.querySelector('#orderSort'),
  orderFilters: document.querySelector('#orderFilters'),
  ticketGrid: document.querySelector('#ticketGrid'),
  orderTableWrap: document.querySelector('#orderTableWrap'),
  orderTableBody: document.querySelector('#orderTableBody'),
  kitchenMenuList: document.querySelector('#kitchenMenuList'),
  topDishesList: document.querySelector('#topDishesList'),
  exportCsvBtn: document.querySelector('#exportCsvBtn'),
  seedFromInsightsBtn: document.querySelector('#seedFromInsightsBtn'),
  orderModal: document.querySelector('#orderModal'),
  orderModalId: document.querySelector('#orderModalId'),
  orderModalTitle: document.querySelector('#orderModalTitle'),
  orderModalBody: document.querySelector('#orderModalBody'),
  orderModalFoot: document.querySelector('#orderModalFoot'),
  closeOrderModal: document.querySelector('#closeOrderModal'),
  pinOverlay: document.querySelector('#pinOverlay'),
  pinForm: document.querySelector('#pinForm'),
  pinInput: document.querySelector('#pinInput'),
  pinError: document.querySelector('#pinError'),
  kToast: document.querySelector('#kToast')
};

const money = (n) => `₦${Number(n || 0).toLocaleString('en-NG', {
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
  kEl.kToast.textContent = msg;
  kEl.kToast.classList.add('show');
  clearTimeout(kState.toastTimer);
  kState.toastTimer = setTimeout(() => kEl.kToast.classList.remove('show'), 2500);
}

function playNewOrderChime() {
  if (!kState.soundEnabled) return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    [523.25, 659.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, ctx.currentTime + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.12 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.12);
      osc.stop(ctx.currentTime + idx * 0.12 + 0.26);
    });
  } catch {
    // Ignore audio context restrictions
  }
}

function authHeaders(extra = {}) {
  const headers = { ...extra };
  if (kState.pin) {
    headers['x-kitchen-pin'] = kState.pin;
  }
  return headers;
}

function formatAge(createdAt) {
  const diffSec = Math.max(0, Math.floor((Date.now() - createdAt) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m ago`;
}

function getAgeClass(ord) {
  if (ord.status === 'Cancelled' || ord.status === 'Completed') return '';
  const mins = (Date.now() - ord.createdAt) / 60000;
  if (mins >= 25) return 'is-urgent';
  if (mins >= 15) return 'is-warn';
  return '';
}

function getFilteredOrders() {
  const q = kState.searchQuery.trim().toLowerCase();

  const filtered = kState.orders.filter((ord) => {
    const f = kState.statusFilter;
    if (f === 'Active' && (ord.status === 'Cancelled' || ord.status === 'Completed')) return false;
    if (f === 'Confirmed' && (ord.status === 'Cancelled' || ord.status === 'Completed' || ord.stageIndex !== 0)) return false;
    if (f === 'Preparing' && (ord.status === 'Cancelled' || ord.status === 'Completed' || ord.stageIndex !== 1)) return false;
    if (f === 'Ready' && (ord.status === 'Cancelled' || ord.status === 'Completed' || ord.stageIndex !== 2)) return false;
    if ((f === 'Completed' || f === 'Cancelled') && ord.status !== f) return false;

    if (kState.fulfillmentFilter !== 'All' && ord.mode !== kState.fulfillmentFilter) return false;
    if (kState.paymentFilter !== 'All' && (ord.paymentStatus || 'Due at handoff') !== kState.paymentFilter) return false;

    if (q) {
      const itemsText = (ord.items || []).map((i) => i.name).join(' ');
      const hay = `${ord.id} ${ord.customerName} ${ord.phone} ${ord.address} ${itemsText}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (kState.sortBy === 'oldest') {
    filtered.sort((a, b) => a.createdAt - b.createdAt);
  } else if (kState.sortBy === 'highest') {
    filtered.sort((a, b) => b.total - a.total);
  } else {
    filtered.sort((a, b) => b.createdAt - a.createdAt);
  }

  return filtered;
}

function renderStats() {
  kEl.statActive.textContent = kState.stats.activeOrders;
  kEl.statSubActive.textContent = `${kState.stats.preparingOrders} cooking · ${kState.stats.readyOrders} ready`;
  kEl.statTotal.textContent = kState.stats.totalOrders;
  kEl.statCompleted.textContent = `${kState.stats.completedOrders || 0} completed`;
  kEl.statRevenue.textContent = money(kState.stats.revenue);
  kEl.statAvg.textContent = `Avg ${money(kState.stats.averageOrderValue)} / order`;
  kEl.statPaid.textContent = money(kState.stats.paidRevenue);
  kEl.statDue.textContent = `${money(kState.stats.dueRevenue)} due at handoff`;
  kEl.ordersTabCount.textContent = kState.stats.activeOrders;
  kEl.menuTabCount.textContent = kState.menu.length;
}

function getNextActions(ord) {
  const isCancelled = ord.status === 'Cancelled';
  const isCompleted = ord.status === 'Completed';
  const buttons = [];

  if (!isCancelled && !isCompleted) {
    if (ord.stageIndex === 0) {
      buttons.push(`<button type="button" class="k-act-btn primary" data-set-status="Preparing" data-order-id="${escapeHtml(ord.id)}">Start Cooking</button>`);
    }
    if (ord.stageIndex <= 1) {
      buttons.push(`<button type="button" class="k-act-btn" data-set-status="Ready" data-order-id="${escapeHtml(ord.id)}">Mark Ready</button>`);
    }
    if (ord.stageIndex === 2) {
      buttons.push(`<button type="button" class="k-act-btn primary" data-set-status="Completed" data-order-id="${escapeHtml(ord.id)}">Complete</button>`);
    }
    if (ord.paymentStatus !== 'Paid') {
      buttons.push(`<button type="button" class="k-act-btn cancel" data-mark-paid="${escapeHtml(ord.id)}">Mark Paid</button>`);
    }
  }
  buttons.push(`<button type="button" class="k-act-btn cancel" data-inspect-order="${escapeHtml(ord.id)}">Details</button>`);
  return buttons.join('');
}

function renderOrders() {
  const list = getFilteredOrders();
  const isBoard = kState.viewMode === 'board';
  kEl.ticketGrid.hidden = !isBoard;
  kEl.orderTableWrap.hidden = isBoard;

  if (isBoard) {
    if (!list.length) {
      kEl.ticketGrid.innerHTML = `
        <div class="k-empty">
          <strong>No orders match this view</strong>
          <p>Place an order on the storefront or send a test order to see it appear live here.</p>
          <button type="button" class="k-act-btn primary" data-seed-empty>+ Create Test Order</button>
        </div>
      `;
      return;
    }

    kEl.ticketGrid.innerHTML = list.map((ord) => {
      const isCancelled = ord.status === 'Cancelled';
      const headClass = isCancelled
        ? 'is-cancelled'
        : ord.stageIndex === 2
          ? 'is-ready'
          : ord.stageIndex === 1
            ? 'is-preparing'
            : '';

      return `
        <article class="k-ticket">
          <div class="k-ticket-head ${headClass}">
            <span class="k-ticket-id">#${escapeHtml(ord.id)}</span>
            <span class="k-ticket-time ${getAgeClass(ord)}">${escapeHtml(ord.statusLabel)} · ${formatAge(ord.createdAt)}</span>
          </div>
          <div class="k-ticket-body">
            <div class="k-customer-meta">
              <strong>${escapeHtml(ord.customerName)} · ${escapeHtml(ord.phone)}</strong>
              <span>${escapeHtml(ord.mode === 'pickup' ? 'Counter Pickup' : ord.address)}</span>
              ${ord.notes ? `<div>Drop-off: ${escapeHtml(ord.notes)}</div>` : ''}
              <div class="k-badges">
                <span class="k-badge">${escapeHtml(ord.timing)}</span>
                <span class="k-badge ${ord.paymentStatus === 'Paid' ? 'paid' : ''}">${escapeHtml(ord.paymentStatus || ord.paymentMethod)}</span>
              </div>
            </div>

            <ul class="k-lines">
              ${ord.items.map((line) => `
                <li class="k-line">
                  <div class="k-line-top">
                    <span>${line.qty}× ${escapeHtml(line.name)}</span>
                    <span>${money(line.unitPrice * line.qty)}</span>
                  </div>
                  <div class="k-line-opts">${escapeHtml([line.size, line.spice, ...(line.addons || [])].join(' · '))}</div>
                  ${line.note ? `<div class="k-line-note">Kitchen: ${escapeHtml(line.note)}</div>` : ''}
                </li>
              `).join('')}
            </ul>
            ${ord.adminNotes ? `<div class="k-line-note">Staff note: ${escapeHtml(ord.adminNotes)}</div>` : ''}
          </div>
          <div class="k-ticket-foot">
            <div class="k-ticket-total">
              <span>Total (${escapeHtml(ord.paymentMethod)})</span>
              <strong>${money(ord.total)}</strong>
            </div>
            <div class="k-ticket-actions">${getNextActions(ord)}</div>
          </div>
        </article>
      `;
    }).join('');
  } else {
    if (!list.length) {
      kEl.orderTableBody.innerHTML = `
        <tr><td colspan="9" style="text-align:center; padding:32px; color:var(--muted);">No orders match those filters.</td></tr>
      `;
      return;
    }

    kEl.orderTableBody.innerHTML = list.map((ord) => {
      const pillClass = ord.status === 'Cancelled'
        ? 'cancelled'
        : ord.status === 'Completed'
          ? 'completed'
          : ord.stageIndex === 2
            ? 'ready'
            : ord.stageIndex === 1
              ? 'preparing'
              : '';
      const itemCount = ord.items.reduce((s, i) => s + i.qty, 0);
      const nextBtn = ord.status === 'Cancelled' || ord.status === 'Completed'
        ? ''
        : ord.stageIndex === 0
          ? `<button type="button" class="k-mini-btn primary" data-set-status="Preparing" data-order-id="${escapeHtml(ord.id)}">Cook</button>`
          : ord.stageIndex === 1
            ? `<button type="button" class="k-mini-btn primary" data-set-status="Ready" data-order-id="${escapeHtml(ord.id)}">Ready</button>`
            : `<button type="button" class="k-mini-btn primary" data-set-status="Completed" data-order-id="${escapeHtml(ord.id)}">Done</button>`;

      return `
        <tr>
          <td><span class="k-table-id">#${escapeHtml(ord.id)}</span></td>
          <td>${formatAge(ord.createdAt)}</td>
          <td><strong>${escapeHtml(ord.customerName)}</strong><br><small style="color:var(--muted)">${escapeHtml(ord.phone)}</small></td>
          <td>${escapeHtml(ord.mode === 'pickup' ? 'Pickup' : ord.address)}</td>
          <td>${itemCount} item(s)</td>
          <td><span class="k-badge ${ord.paymentStatus === 'Paid' ? 'paid' : ''}">${escapeHtml(ord.paymentStatus || 'Due')}</span></td>
          <td><span class="k-status-pill ${pillClass}">${escapeHtml(ord.statusLabel)}</span></td>
          <td><strong>${money(ord.total)}</strong></td>
          <td>
            <div class="k-table-actions">
              ${nextBtn}
              <button type="button" class="k-mini-btn" data-inspect-order="${escapeHtml(ord.id)}">View</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }
}

function renderKitchenMenu() {
  kEl.kitchenMenuList.innerHTML = kState.menu.map((item) => {
    const available = item.available !== false;
    return `
      <div class="k-menu-row">
        <img src="${escapeHtml(item.image)}" alt="">
        <div>
          <strong>${escapeHtml(item.name)}</strong>
          <small>${escapeHtml(item.category)} · ${money(item.price)}</small>
        </div>
        <button type="button" class="k-avail-btn ${available ? '' : 'sold-out'}" data-toggle-dish="${escapeHtml(item.id)}" data-next-avail="${String(!available)}">
          ${available ? 'In Stock' : 'Sold Out'}
        </button>
      </div>
    `;
  }).join('');
}

function renderInsights() {
  const top = kState.stats.topDishes || [];
  if (!top.length) {
    kEl.topDishesList.innerHTML = '<li><span>No orders recorded yet</span><strong>0</strong></li>';
    return;
  }
  kEl.topDishesList.innerHTML = top.map((dish, idx) => `
    <li>
      <span>${idx + 1}. ${escapeHtml(dish.name)}</span>
      <strong>${dish.qty} sold</strong>
    </li>
  `).join('');
}

function openOrderModal(orderId) {
  const ord = kState.orders.find((o) => o.id === orderId);
  if (!ord) return;
  kState.inspectedOrderId = orderId;

  kEl.orderModalId.textContent = `#${ord.id} · ${new Date(ord.createdAt).toLocaleString()}`;
  kEl.orderModalTitle.textContent = `${ord.customerName} — ${ord.statusLabel}`;

  kEl.orderModalBody.innerHTML = `
    <div class="k-modal-section">
      <h4>Customer &amp; Fulfillment</h4>
      <div><strong>${escapeHtml(ord.customerName)}</strong> · ${escapeHtml(ord.phone)}</div>
      <div>${escapeHtml(ord.mode === 'pickup' ? 'Counter Pickup' : `Delivery: ${ord.address}`)} · ${escapeHtml(ord.timing)}</div>
      ${ord.notes ? `<div>Drop-off notes: ${escapeHtml(ord.notes)}</div>` : ''}
      <div>Payment: <strong>${escapeHtml(ord.paymentMethod)}</strong> (${escapeHtml(ord.paymentStatus || 'Due at handoff')}) ${ord.paymentRef ? `· Ref ${escapeHtml(ord.paymentRef)}` : ''}</div>
    </div>

    <div class="k-modal-section">
      <h4>Items (${ord.items.length})</h4>
      <ul class="k-lines">
        ${ord.items.map((line) => `
          <li class="k-line">
            <div class="k-line-top">
              <span>${line.qty}× ${escapeHtml(line.name)}</span>
              <span>${money(line.unitPrice * line.qty)}</span>
            </div>
            <div class="k-line-opts">${escapeHtml([line.size, line.spice, ...(line.addons || [])].join(' · '))}</div>
            ${line.note ? `<div class="k-line-note">Kitchen: ${escapeHtml(line.note)}</div>` : ''}
          </li>
        `).join('')}
      </ul>
      <div style="margin-top:10px; padding-top:8px; border-top:1px solid var(--line); display:flex; flex-direction:column; gap:3px;">
        <div style="display:flex; justify-content:space-between;"><span>Subtotal</span><span>${money(ord.subtotal)}</span></div>
        ${ord.discount > 0 ? `<div style="display:flex; justify-content:space-between; color:var(--forest);"><span>Discount (${escapeHtml(ord.promoCode)})</span><span>-${money(ord.discount)}</span></div>` : ''}
        <div style="display:flex; justify-content:space-between;"><span>${ord.mode === 'pickup' ? 'Pickup' : 'Delivery'}</span><span>${ord.deliveryFee ? money(ord.deliveryFee) : 'Free'}</span></div>
        ${ord.tipAmount > 0 ? `<div style="display:flex; justify-content:space-between;"><span>Tip</span><span>${money(ord.tipAmount)}</span></div>` : ''}
        <div style="display:flex; justify-content:space-between; font-weight:700; margin-top:4px;"><span>Total</span><strong>${money(ord.total)}</strong></div>
      </div>
    </div>

    <div class="k-modal-section">
      <h4>Internal Staff Note</h4>
      <form class="k-note-form" id="adminNoteForm">
        <input type="text" id="adminNoteInput" maxlength="300" value="${escapeHtml(ord.adminNotes || '')}" placeholder="Add driver/kitchen note...">
        <button type="submit" class="k-mini-btn primary">Save</button>
      </form>
    </div>
  `;

  kEl.orderModalFoot.innerHTML = `
    <div style="display:flex; gap:8px; flex-wrap:wrap;">
      ${ord.paymentStatus !== 'Paid' && ord.status !== 'Cancelled' ? `<button type="button" class="k-mini-btn primary" data-mark-paid="${escapeHtml(ord.id)}">Mark Paid</button>` : ''}
      ${ord.status !== 'Cancelled' && ord.status !== 'Completed' ? `<button type="button" class="k-mini-btn" data-set-status="Cancelled" data-order-id="${escapeHtml(ord.id)}">Cancel Order</button>` : ''}
      <button type="button" class="k-mini-btn" data-delete-order="${escapeHtml(ord.id)}">Delete</button>
    </div>
    <button type="button" class="k-mini-btn primary" id="printTicketBtn">Print Ticket</button>
  `;

  kEl.orderModal.hidden = false;
  kEl.orderModal.setAttribute('aria-hidden', 'false');
}

function closeOrderModal() {
  kEl.orderModal.hidden = true;
  kEl.orderModal.setAttribute('aria-hidden', 'true');
  kState.inspectedOrderId = null;
}

async function patchOrder(orderId, payload, toastMsg) {
  const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
    method: 'PATCH',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Update failed');
  }
  showToast(toastMsg);
  await loadDashboard();
  if (kState.inspectedOrderId === orderId) {
    openOrderModal(orderId);
  }
}

async function createTestOrder() {
  const samplePool = [
    {
      customerName: 'Tunde Bakare',
      phone: '(555) 391-4420',
      mode: 'delivery',
      address: '142 Oakridge Ave, Apt 2A',
      notes: 'Ring apartment 2A bell',
      timing: 'ASAP (20–30 min)',
      paymentMethod: 'Pay at handoff',
      tipRate: 0.15,
      items: [
        { id: 'nigerian-jollof', size: 'Large', spice: 'Extra Hot', addons: ['Fried Plantain'], qty: 1 },
        { id: 'beef-suya', size: 'Regular', spice: 'Extra Hot', addons: [], qty: 1 }
      ]
    },
    {
      customerName: 'Amaka Nwosu',
      phone: '(555) 742-1804',
      mode: 'pickup',
      timing: 'In 45 minutes',
      paymentMethod: 'Pay at handoff',
      tipRate: 0.1,
      promoCode: 'WELCOME10',
      items: [
        { id: 'egusi-pounded-yam', size: 'Regular', spice: 'Medium', addons: ['Extra Protein'], qty: 1 },
        { id: 'puff-puff', size: 'Regular', spice: 'Mild', addons: [], qty: 2 }
      ]
    }
  ];
  const sample = samplePool[Math.floor(Math.random() * samplePool.length)];
  const res = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sample)
  });
  if (!res.ok) throw new Error('Failed to create test order');
  const { order } = await res.json();
  showToast(`Test order #${order.id} created`);
  await loadDashboard();
}

function exportOrdersCsv() {
  const list = getFilteredOrders();
  const headers = ['OrderID', 'CreatedAt', 'Customer', 'Phone', 'Mode', 'Address', 'Status', 'PaymentStatus', 'Total'];
  const rows = list.map((ord) => [
    ord.id,
    new Date(ord.createdAt).toISOString(),
    ord.customerName,
    ord.phone,
    ord.mode,
    ord.address || 'Pickup',
    ord.statusLabel,
    ord.paymentStatus || ord.paymentMethod,
    ord.total.toFixed(2)
  ].map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','));

  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `cmd-food-orders-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
  showToast(`Exported ${list.length} order(s)`);
}

async function ensureAuth() {
  const res = await fetch('/api/kitchen/auth', { headers: authHeaders() });
  const data = await res.json();
  if (data.required && !data.authenticated) {
    kEl.pinOverlay.hidden = false;
    kEl.pinInput.focus();
    return false;
  }
  kEl.pinOverlay.hidden = true;
  return true;
}

async function loadDashboard() {
  try {
    const authed = await ensureAuth();
    if (!authed) return;

    const [ordersResp, menuResp] = await Promise.all([
      fetch('/api/orders', { headers: authHeaders() }),
      fetch('/api/menu', { headers: authHeaders() })
    ]);

    if (ordersResp.status === 401) {
      kState.pin = '';
      sessionStorage.removeItem(PIN_STORAGE_KEY);
      kEl.pinOverlay.hidden = false;
      return;
    }

    const ordersRes = await ordersResp.json();
    const menuRes = await menuResp.json();
    const incomingOrders = ordersRes.orders || [];

    if (kState.knownOrderIds !== null) {
      const brandNew = incomingOrders.filter((o) => !kState.knownOrderIds.has(o.id));
      if (brandNew.length > 0) {
        showToast(`New order #${brandNew[0].id} from ${brandNew[0].customerName}`);
        playNewOrderChime();
      }
    }
    kState.knownOrderIds = new Set(incomingOrders.map((o) => o.id));

    kState.orders = incomingOrders;
    kState.stats = ordersRes.stats || kState.stats;
    kState.menu = menuRes.items || [];

    renderStats();
    renderOrders();
    renderKitchenMenu();
    renderInsights();
    kEl.syncStatus.textContent = `Synced ${new Date().toLocaleTimeString()}`;
  } catch {
    kEl.syncStatus.textContent = 'Connection error — retrying';
  }
}

function startPolling() {
  clearInterval(kState.timer);
  if (kState.autoRefresh) {
    kState.timer = setInterval(loadDashboard, 5000);
  }
}

kEl.pinForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const pin = kEl.pinInput.value.trim();
  kEl.pinError.textContent = '';
  try {
    const res = await fetch('/api/kitchen/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin })
    });
    const data = await res.json();
    if (!res.ok || !data.authenticated) {
      kEl.pinError.textContent = data.error || 'Incorrect PIN';
      return;
    }
    kState.pin = pin;
    sessionStorage.setItem(PIN_STORAGE_KEY, pin);
    kEl.pinOverlay.hidden = true;
    kEl.pinInput.value = '';
    await loadDashboard();
  } catch {
    kEl.pinError.textContent = 'Unable to verify PIN right now.';
  }
});

document.querySelectorAll('.k-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    kState.activeTab = tab.dataset.tab;
    document.querySelectorAll('.k-tab').forEach((node) => {
      const active = node === tab;
      node.classList.toggle('active', active);
      node.setAttribute('aria-selected', String(active));
    });
    kEl.ordersPanel.hidden = kState.activeTab !== 'orders';
    kEl.menuPanel.hidden = kState.activeTab !== 'menu';
    kEl.insightsPanel.hidden = kState.activeTab !== 'insights';
  });
});

document.querySelectorAll('[data-view-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    kState.viewMode = btn.dataset.viewMode;
    document.querySelectorAll('[data-view-mode]').forEach((node) => {
      const active = node === btn;
      node.classList.toggle('active', active);
      node.setAttribute('aria-pressed', String(active));
    });
    renderOrders();
  });
});

kEl.orderSearch.addEventListener('input', (e) => {
  kState.searchQuery = e.target.value;
  renderOrders();
});

kEl.fulfillmentFilter.addEventListener('change', (e) => {
  kState.fulfillmentFilter = e.target.value;
  renderOrders();
});

kEl.paymentFilter.addEventListener('change', (e) => {
  kState.paymentFilter = e.target.value;
  renderOrders();
});

kEl.orderSort.addEventListener('change', (e) => {
  kState.sortBy = e.target.value;
  renderOrders();
});

kEl.orderFilters.addEventListener('click', (event) => {
  const btn = event.target.closest('[data-status-filter]');
  if (!btn) return;
  kState.statusFilter = btn.dataset.statusFilter;
  kEl.orderFilters.querySelectorAll('.k-filter').forEach((node) => {
    node.classList.toggle('active', node === btn);
  });
  renderOrders();
});

async function handleOrderActionClick(event) {
  if (event.target.closest('[data-seed-empty]')) {
    await createTestOrder();
    return;
  }

  const inspectBtn = event.target.closest('[data-inspect-order]');
  if (inspectBtn) {
    openOrderModal(inspectBtn.dataset.inspectOrder);
    return;
  }

  const statusBtn = event.target.closest('[data-set-status]');
  if (statusBtn) {
    const orderId = statusBtn.dataset.orderId;
    const status = statusBtn.dataset.setStatus;
    statusBtn.disabled = true;
    try {
      await patchOrder(orderId, { status }, `Order #${orderId} → ${status}`);
    } catch (err) {
      showToast(err.message);
      statusBtn.disabled = false;
    }
    return;
  }

  const paidBtn = event.target.closest('[data-mark-paid]');
  if (paidBtn) {
    const orderId = paidBtn.dataset.markPaid;
    paidBtn.disabled = true;
    try {
      await patchOrder(orderId, { paymentStatus: 'Paid' }, `Order #${orderId} marked Paid`);
    } catch (err) {
      showToast(err.message);
      paidBtn.disabled = false;
    }
    return;
  }

  const delBtn = event.target.closest('[data-delete-order]');
  if (delBtn) {
    const orderId = delBtn.dataset.deleteOrder;
    delBtn.disabled = true;
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
        method: 'DELETE',
        headers: authHeaders()
      });
      if (!res.ok) throw new Error('Delete failed');
      closeOrderModal();
      showToast(`Order #${orderId} deleted`);
      await loadDashboard();
    } catch (err) {
      showToast(err.message);
      delBtn.disabled = false;
    }
  }
}

kEl.ticketGrid.addEventListener('click', handleOrderActionClick);
kEl.orderTableBody.addEventListener('click', handleOrderActionClick);
kEl.orderModalFoot.addEventListener('click', async (event) => {
  if (event.target.closest('#printTicketBtn')) {
    window.print();
    return;
  }
  await handleOrderActionClick(event);
});

kEl.orderModalBody.addEventListener('submit', async (event) => {
  if (!event.target.matches('#adminNoteForm')) return;
  event.preventDefault();
  const input = document.querySelector('#adminNoteInput');
  if (!input || !kState.inspectedOrderId) return;
  try {
    await patchOrder(kState.inspectedOrderId, { adminNotes: input.value }, 'Staff note saved');
  } catch (err) {
    showToast(err.message);
  }
});

kEl.closeOrderModal.addEventListener('click', closeOrderModal);
kEl.orderModal.addEventListener('click', (event) => {
  if (event.target === kEl.orderModal) closeOrderModal();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !kEl.orderModal.hidden) closeOrderModal();
});

kEl.kitchenMenuList.addEventListener('click', async (event) => {
  const btn = event.target.closest('[data-toggle-dish]');
  if (!btn) return;
  const dishId = btn.dataset.toggleDish;
  const available = btn.dataset.nextAvail === 'true';
  btn.disabled = true;
  try {
    const res = await fetch(`/api/menu/${encodeURIComponent(dishId)}`, {
      method: 'PATCH',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ available })
    });
    if (!res.ok) throw new Error('Failed to update availability');
    showToast(available ? 'Marked In Stock' : 'Marked Sold Out');
    await loadDashboard();
  } catch (err) {
    showToast(err.message);
    btn.disabled = false;
  }
});

kEl.createDemoOrderBtn.addEventListener('click', () => {
  createTestOrder().catch((err) => showToast(err.message));
});
kEl.seedFromInsightsBtn.addEventListener('click', () => {
  createTestOrder().catch((err) => showToast(err.message));
});
kEl.exportCsvBtn.addEventListener('click', exportOrdersCsv);
kEl.refreshBtn.addEventListener('click', loadDashboard);
kEl.soundToggle.addEventListener('change', (e) => {
  kState.soundEnabled = e.target.checked;
  if (kState.soundEnabled) playNewOrderChime();
});
kEl.autoRefreshToggle.addEventListener('change', (event) => {
  kState.autoRefresh = event.target.checked;
  startPolling();
});

loadDashboard();
startPolling();
