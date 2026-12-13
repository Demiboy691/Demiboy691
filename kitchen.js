const PIN_STORAGE_KEY = 'cmd-food-kitchen-pin';

const kState = {
  orders: [],
  menu: [],
  stats: { activeOrders: 0, preparingOrders: 0, readyOrders: 0, revenue: 0 },
  statusFilter: 'Active',
  activeTab: 'orders',
  autoRefresh: true,
  pin: sessionStorage.getItem(PIN_STORAGE_KEY) || '',
  timer: null,
  toastTimer: null
};

const kEl = {
  syncStatus: document.querySelector('#syncStatus'),
  autoRefreshToggle: document.querySelector('#autoRefreshToggle'),
  refreshBtn: document.querySelector('#refreshBtn'),
  statActive: document.querySelector('#statActive'),
  statPreparing: document.querySelector('#statPreparing'),
  statReady: document.querySelector('#statReady'),
  statRevenue: document.querySelector('#statRevenue'),
  ordersTabCount: document.querySelector('#ordersTabCount'),
  menuTabCount: document.querySelector('#menuTabCount'),
  ordersPanel: document.querySelector('#ordersPanel'),
  menuPanel: document.querySelector('#menuPanel'),
  orderFilters: document.querySelector('#orderFilters'),
  ticketGrid: document.querySelector('#ticketGrid'),
  kitchenMenuList: document.querySelector('#kitchenMenuList'),
  pinOverlay: document.querySelector('#pinOverlay'),
  pinForm: document.querySelector('#pinForm'),
  pinInput: document.querySelector('#pinInput'),
  pinError: document.querySelector('#pinError'),
  kToast: document.querySelector('#kToast')
};

const money = (n) => `$${Number(n || 0).toFixed(2)}`;

function escapeHtml(value) {
  return String(value)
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
  kState.toastTimer = setTimeout(() => kEl.kToast.classList.remove('show'), 2200);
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

function getFilteredOrders() {
  return kState.orders.filter((ord) => {
    const f = kState.statusFilter;
    if (f === 'All') return true;
    if (f === 'Active') return ord.status !== 'Cancelled' && ord.status !== 'Completed';
    if (f === 'Confirmed') return ord.status !== 'Cancelled' && ord.status !== 'Completed' && ord.stageIndex === 0;
    if (f === 'Preparing') return ord.status !== 'Cancelled' && ord.status !== 'Completed' && ord.stageIndex === 1;
    if (f === 'Ready') return ord.status !== 'Cancelled' && ord.status !== 'Completed' && ord.stageIndex === 2;
    return ord.status === f;
  });
}

function renderStats() {
  kEl.statActive.textContent = kState.stats.activeOrders;
  kEl.statPreparing.textContent = kState.stats.preparingOrders;
  kEl.statReady.textContent = kState.stats.readyOrders;
  kEl.statRevenue.textContent = money(kState.stats.revenue);
  kEl.ordersTabCount.textContent = kState.stats.activeOrders;
  kEl.menuTabCount.textContent = kState.menu.length;
}

function renderTickets() {
  const list = getFilteredOrders();

  if (!list.length) {
    kEl.ticketGrid.innerHTML = `
      <div class="k-empty">
        <strong>No orders in this queue</strong>
        <p>New orders placed on the storefront will appear here automatically.</p>
      </div>
    `;
    return;
  }

  kEl.ticketGrid.innerHTML = list.map((ord) => {
    const isCancelled = ord.status === 'Cancelled';
    const isCompleted = ord.status === 'Completed';
    const headClass = isCancelled
      ? 'is-cancelled'
      : ord.stageIndex === 2
        ? 'is-ready'
        : ord.stageIndex === 1
          ? 'is-preparing'
          : '';

    const actions = [];
    if (!isCancelled && !isCompleted) {
      if (ord.stageIndex === 0) {
        actions.push(`<button type="button" class="k-act-btn primary" data-set-status="Preparing" data-order-id="${escapeHtml(ord.id)}">Start Cooking</button>`);
      }
      if (ord.stageIndex <= 1) {
        actions.push(`<button type="button" class="k-act-btn" data-set-status="Ready" data-order-id="${escapeHtml(ord.id)}">Mark Ready</button>`);
      }
      if (ord.stageIndex === 2) {
        actions.push(`<button type="button" class="k-act-btn primary" data-set-status="Completed" data-order-id="${escapeHtml(ord.id)}">Complete Order</button>`);
      }
      if (ord.stageIndex < 2) {
        actions.push(`<button type="button" class="k-act-btn cancel" data-set-status="Cancelled" data-order-id="${escapeHtml(ord.id)}">Cancel</button>`);
      }
    }

    return `
      <article class="k-ticket">
        <div class="k-ticket-head ${headClass}">
          <span class="k-ticket-id">#${escapeHtml(ord.id)}</span>
          <span class="k-ticket-time">${escapeHtml(ord.statusLabel)} · ${formatAge(ord.createdAt)}</span>
        </div>
        <div class="k-ticket-body">
          <div class="k-customer-meta">
            <strong>${escapeHtml(ord.customerName)} · ${escapeHtml(ord.phone)}</strong>
            <span>${escapeHtml(ord.mode === 'pickup' ? 'Counter Pickup' : ord.address)}</span>
            ${ord.notes ? `<div>Note: ${escapeHtml(ord.notes)}</div>` : ''}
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
        </div>
        <div class="k-ticket-foot">
          <div class="k-ticket-total">
            <span>Total</span>
            <strong>${money(ord.total)}</strong>
          </div>
          ${actions.length ? `<div class="k-ticket-actions">${actions.join('')}</div>` : ''}
        </div>
      </article>
    `;
  }).join('');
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
    kState.orders = ordersRes.orders || [];
    kState.stats = ordersRes.stats || kState.stats;
    kState.menu = menuRes.items || [];

    renderStats();
    renderTickets();
    renderKitchenMenu();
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
  });
});

kEl.orderFilters.addEventListener('click', (event) => {
  const btn = event.target.closest('[data-status-filter]');
  if (!btn) return;
  kState.statusFilter = btn.dataset.statusFilter;
  kEl.orderFilters.querySelectorAll('.k-filter').forEach((node) => {
    node.classList.toggle('active', node === btn);
  });
  renderTickets();
});

kEl.ticketGrid.addEventListener('click', async (event) => {
  const btn = event.target.closest('[data-set-status]');
  if (!btn) return;
  const orderId = btn.dataset.orderId;
  const status = btn.dataset.setStatus;
  btn.disabled = true;
  try {
    const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
      method: 'PATCH',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ status })
    });
    if (!res.ok) throw new Error('Update failed');
    showToast(`Order #${orderId} → ${status}`);
    await loadDashboard();
  } catch (err) {
    showToast(err.message);
    btn.disabled = false;
  }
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

kEl.refreshBtn.addEventListener('click', loadDashboard);
kEl.autoRefreshToggle.addEventListener('change', (event) => {
  kState.autoRefresh = event.target.checked;
  startPolling();
});

loadDashboard();
startPolling();
