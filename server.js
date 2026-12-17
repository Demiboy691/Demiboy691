const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {
  FREE_DELIVERY_THRESHOLD,
  DELIVERY_FEE,
  SIZE_EXTRAS,
  ADDON_PRICES,
  ALLOWED_SPICE,
  ALLOWED_TIP_RATES,
  PROMO_CODES,
  MENU_ITEMS
} = require('./data/menu');

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const IMAGES_DIR = path.join(ROOT, 'images');
const DEFAULT_FILE = 'index.html';
const BASE_PORT = Number(process.env.PORT) || 3000;
const MAX_BODY_BYTES = 1024 * 1024;

const PUBLIC_ROUTES = new Map([
  ['/', 'index.html'],
  ['/index.html', 'index.html'],
  ['/food mau.html', 'index.html'],
  ['/order', 'order.html'],
  ['/order.html', 'order.html'],
  ['/order.css', 'order.css'],
  ['/order.js', 'order.js'],
  ['/admin', 'kitchen.html'],
  ['/admin.html', 'kitchen.html'],
  ['/kitchen', 'kitchen.html'],
  ['/kitchen.html', 'kitchen.html'],
  ['/food-style.css', 'food-style.css'],
  ['/food-app.js', 'food-app.js'],
  ['/kitchen.css', 'kitchen.css'],
  ['/kitchen.js', 'kitchen.js'],
  ['/favicon.svg', 'favicon.svg']
]);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon'
};

const menuById = new Map(MENU_ITEMS.map((item) => [item.id, item]));

function getDbPath() {
  return process.env.DB_PATH ? path.resolve(process.env.DB_PATH) : path.join(DATA_DIR, 'db.json');
}

function readDb() {
  const dbPath = getDbPath();
  try {
    if (!fs.existsSync(dbPath)) {
      return { orders: [], availability: {} };
    }
    const raw = fs.readFileSync(dbPath, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      availability: parsed.availability && typeof parsed.availability === 'object' ? parsed.availability : {}
    };
  } catch {
    return { orders: [], availability: {} };
  }
}

function writeDb(db) {
  const dbPath = getDbPath();
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const tempPath = `${dbPath}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tempPath, dbPath);
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function parseJsonBody(req) {
  return new Promise((resolve, reject) => {
    let bytes = 0;
    const chunks = [];

    req.on('data', (chunk) => {
      bytes += chunk.length;
      if (bytes > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Request body too large'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (!chunks.length) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('Invalid JSON payload'), { statusCode: 400 }));
      }
    });

    req.on('error', (err) => reject(err));
  });
}

function passesLuhn(digits) {
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

function validateCardDetails(card) {
  if (!card || typeof card !== 'object') {
    return { error: 'Please enter your card details.' };
  }
  const digits = String(card.number || '').replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19 || !passesLuhn(digits)) {
    return { error: 'Please enter a valid card number.' };
  }

  const expiry = String(card.expiry || '').trim();
  const expMatch = expiry.match(/^(\d{2})\s*\/\s*(\d{2})$/);
  if (!expMatch) {
    return { error: 'Enter card expiry in MM/YY format.' };
  }
  const month = Number(expMatch[1]);
  const year = 2000 + Number(expMatch[2]);
  if (month < 1 || month > 12) {
    return { error: 'Invalid expiry month.' };
  }
  const now = new Date();
  const expDate = new Date(year, month, 0, 23, 59, 59);
  if (expDate < now) {
    return { error: 'This card has expired.' };
  }

  const cvc = String(card.cvc || '').replace(/\D/g, '');
  if (cvc.length < 3 || cvc.length > 4) {
    return { error: 'Enter a valid 3 or 4 digit CVC.' };
  }

  const brand = digits.startsWith('4')
    ? 'Visa'
    : /^5[1-5]/.test(digits)
      ? 'Mastercard'
      : digits.startsWith('34') || digits.startsWith('37')
        ? 'Amex'
        : 'Card';

  return {
    last4: digits.slice(-4),
    brand
  };
}

function getMenuWithAvailability(db) {
  const availability = db.availability || {};
  return MENU_ITEMS.map((item) => ({
    ...item,
    available: availability[item.id] !== false
  }));
}

function enrichOrder(order) {
  const stageNames = order.mode === 'pickup'
    ? ['Confirmed', 'Cooking', 'Ready for pickup']
    : ['Confirmed', 'Cooking', 'Out for delivery'];

  if (order.status === 'Cancelled') {
    return {
      ...order,
      stageIndex: -1,
      stageNames,
      statusLabel: 'Cancelled'
    };
  }

  let stageIndex;
  if (order.status === 'Ready' || order.status === 'Completed') {
    stageIndex = 2;
  } else if (order.status === 'Preparing') {
    stageIndex = 1;
  } else {
    const elapsedSec = Math.floor((Date.now() - order.createdAt) / 1000);
    stageIndex = elapsedSec > 45 ? 2 : elapsedSec > 12 ? 1 : 0;
  }

  return {
    ...order,
    stageIndex,
    stageNames,
    statusLabel: order.status === 'Completed' ? 'Completed' : stageNames[stageIndex]
  };
}

function computeOrderStats(orders) {
  let activeOrders = 0;
  let preparingOrders = 0;
  let readyOrders = 0;
  let completedOrders = 0;
  let revenue = 0;
  let paidRevenue = 0;
  let dueRevenue = 0;
  let validCount = 0;
  const dishCounts = new Map();

  for (const ord of orders) {
    if (ord.status !== 'Cancelled') {
      const total = Number(ord.total || 0);
      revenue += total;
      validCount += 1;
      if (ord.paymentStatus === 'Paid') {
        paidRevenue += total;
      } else {
        dueRevenue += total;
      }
      for (const line of ord.items || []) {
        const name = line.name || line.id;
        dishCounts.set(name, (dishCounts.get(name) || 0) + Number(line.qty || 1));
      }
    }
    if (ord.status === 'Completed') {
      completedOrders += 1;
    } else if (ord.status !== 'Cancelled') {
      activeOrders += 1;
      if (ord.stageIndex === 1) preparingOrders += 1;
      if (ord.stageIndex === 2) readyOrders += 1;
    }
  }

  const topDishes = [...dishCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, qty]) => ({ name, qty }));

  return {
    totalOrders: orders.length,
    activeOrders,
    preparingOrders,
    readyOrders,
    completedOrders,
    revenue: Number(revenue.toFixed(2)),
    paidRevenue: Number(paidRevenue.toFixed(2)),
    dueRevenue: Number(dueRevenue.toFixed(2)),
    averageOrderValue: validCount ? Number((revenue / validCount).toFixed(2)) : 0,
    topDishes
  };
}

function generateOrderId(existingIds) {
  for (let i = 0; i < 10; i += 1) {
    const candidate = `CMD-${crypto.randomInt(1000, 9999)}`;
    if (!existingIds.has(candidate)) return candidate;
  }
  return `CMD-${Date.now().toString().slice(-5)}`;
}

function validateAndPriceOrder(body, db = { availability: {} }) {
  if (!body || typeof body !== 'object') {
    return { error: 'Invalid order payload.' };
  }

  const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const mode = body.mode === 'pickup' ? 'pickup' : 'delivery';
  const address = typeof body.address === 'string' ? body.address.trim() : '';
  const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 200) : '';
  const timing = typeof body.timing === 'string' && body.timing.trim()
    ? body.timing.trim().slice(0, 60)
    : 'ASAP (20–30 min)';
  const paymentMethod = typeof body.paymentMethod === 'string' && body.paymentMethod.trim()
    ? body.paymentMethod.trim().slice(0, 60)
    : 'Pay at handoff';

  if (customerName.length < 2) {
    return { error: 'Please enter your full name.' };
  }
  if (phone.length < 5) {
    return { error: 'Please enter a valid phone number.' };
  }
  if (mode === 'delivery' && address.length < 4) {
    return { error: 'Please enter a street address for delivery.' };
  }
  if (!Array.isArray(body.items) || body.items.length === 0) {
    return { error: 'Your order must include at least one item.' };
  }

  let paymentStatus = 'Due at handoff';
  let paymentRef = null;
  let paymentLabel = paymentMethod;

  if (paymentMethod === 'Pay online' || paymentMethod === 'Card (Demo)') {
    const cardCheck = validateCardDetails(body.paymentCard);
    if (cardCheck.error) {
      return { error: cardCheck.error };
    }
    paymentStatus = 'Paid';
    paymentRef = `PAY-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    paymentLabel = `${cardCheck.brand} •••• ${cardCheck.last4}`;
  }

  const availability = db.availability || {};
  const tipRate = ALLOWED_TIP_RATES.has(Number(body.tipRate)) ? Number(body.tipRate) : 0;
  const normalizedItems = [];
  let subtotal = 0;

  for (const rawLine of body.items) {
    if (!rawLine || typeof rawLine !== 'object') {
      return { error: 'Invalid item in order.' };
    }
    const menuItem = menuById.get(rawLine.id);
    if (!menuItem) {
      return { error: `Unknown menu item: ${String(rawLine.id || '')}` };
    }
    if (availability[menuItem.id] === false) {
      return { error: `${menuItem.name} is currently sold out.` };
    }

    const qty = Number(rawLine.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
      return { error: `Invalid quantity for ${menuItem.name}.` };
    }

    const size = Object.prototype.hasOwnProperty.call(SIZE_EXTRAS, rawLine.size) ? rawLine.size : 'Regular';
    const spice = ALLOWED_SPICE.has(rawLine.spice) ? rawLine.spice : 'Medium';

    const rawAddons = Array.isArray(rawLine.addons) ? rawLine.addons : [];
    const addons = [];
    let addonsExtra = 0;
    for (const addon of rawAddons) {
      if (Object.prototype.hasOwnProperty.call(ADDON_PRICES, addon) && !addons.includes(addon)) {
        addons.push(addon);
        addonsExtra += ADDON_PRICES[addon];
      }
    }

    const unitPrice = Number((menuItem.price + SIZE_EXTRAS[size] + addonsExtra).toFixed(2));
    const note = typeof rawLine.note === 'string' ? rawLine.note.trim().slice(0, 120) : '';

    subtotal += unitPrice * qty;
    normalizedItems.push({
      id: menuItem.id,
      name: menuItem.name,
      size,
      spice,
      addons,
      note,
      qty,
      unitPrice
    });
  }

  subtotal = Number(subtotal.toFixed(2));

  const promoCodeInput = typeof body.promoCode === 'string' ? body.promoCode.trim().toUpperCase() : '';
  const promo = promoCodeInput && PROMO_CODES[promoCodeInput] ? PROMO_CODES[promoCodeInput] : null;
  const discount = promo && promo.type === 'percent'
    ? Number((subtotal * promo.value).toFixed(2))
    : 0;
  const discountedSubtotal = Math.max(0, Number((subtotal - discount).toFixed(2)));

  const freeByPromo = promo && promo.type === 'free-delivery';
  const deliveryFee = mode === 'pickup' || discountedSubtotal === 0 || freeByPromo || discountedSubtotal >= FREE_DELIVERY_THRESHOLD
    ? 0
    : DELIVERY_FEE;

  const tipAmount = Number((discountedSubtotal * tipRate).toFixed(2));
  const total = Number((discountedSubtotal + deliveryFee + tipAmount).toFixed(2));

  return {
    data: {
      customerName,
      phone,
      mode,
      address,
      notes,
      timing,
      paymentMethod: paymentLabel,
      paymentStatus,
      paymentRef,
      promoCode: promo ? promoCodeInput : null,
      subtotal,
      discount,
      deliveryFee,
      tipRate,
      tipAmount,
      total,
      items: normalizedItems
    }
  };
}

async function createStripeCheckoutSession(orderData, origin) {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) return null;

  const params = new URLSearchParams();
  params.set('mode', 'payment');
  params.set('success_url', `${origin}/?checkout=success`);
  params.set('cancel_url', `${origin}/?checkout=cancelled`);

  orderData.items.forEach((item, index) => {
    params.set(`line_items[${index}][price_data][currency]`, 'ngn');
    params.set(`line_items[${index}][price_data][product_data][name]`, `${item.name} (${item.size}, ${item.spice})`);
    params.set(`line_items[${index}][price_data][unit_amount]`, String(Math.round(item.unitPrice * 100)));
    params.set(`line_items[${index}][quantity]`, String(item.qty));
  });

  if (orderData.deliveryFee > 0) {
    const idx = orderData.items.length;
    params.set(`line_items[${idx}][price_data][currency]`, 'ngn');
    params.set(`line_items[${idx}][price_data][product_data][name]`, 'Local Delivery');
    params.set(`line_items[${idx}][price_data][unit_amount]`, String(Math.round(orderData.deliveryFee * 100)));
    params.set(`line_items[${idx}][quantity]`, '1');
  }

  const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: params.toString()
  });

  const session = await response.json();
  if (!response.ok) {
    throw new Error(session.error?.message || 'Stripe session failed');
  }
  return { id: session.id, url: session.url };
}

function isKitchenAuthorized(req) {
  const configuredPin = process.env.KITCHEN_PIN;
  if (!configuredPin) return true;
  const provided = String(req.headers['x-kitchen-pin'] || '');
  const a = Buffer.from(configuredPin, 'utf8');
  const b = Buffer.from(provided, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function requireKitchenAuth(req, res) {
  if (isKitchenAuthorized(req)) return true;
  sendJson(res, 401, { error: 'Kitchen PIN required' });
  return false;
}

async function handleApi(req, res, url) {
  const { pathname, searchParams } = url;

  if (req.method === 'GET' && pathname === '/api/kitchen/auth') {
    sendJson(res, 200, {
      required: Boolean(process.env.KITCHEN_PIN),
      authenticated: isKitchenAuthorized(req)
    });
    return true;
  }

  if (req.method === 'POST' && pathname === '/api/kitchen/auth') {
    const configuredPin = process.env.KITCHEN_PIN;
    if (!configuredPin) {
      sendJson(res, 200, { required: false, authenticated: true });
      return true;
    }
    const body = await parseJsonBody(req);
    const provided = String(body.pin || '');
    const a = Buffer.from(configuredPin, 'utf8');
    const b = Buffer.from(provided, 'utf8');
    const ok = a.length === b.length && crypto.timingSafeEqual(a, b);
    if (!ok) {
      sendJson(res, 401, { authenticated: false, error: 'Incorrect kitchen PIN' });
      return true;
    }
    sendJson(res, 200, { required: true, authenticated: true });
    return true;
  }

  if (req.method === 'GET' && pathname === '/api/health') {
    sendJson(res, 200, {
      ok: true,
      service: 'cmd-food-api',
      stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
      uptime: Math.round(process.uptime()),
      timestamp: new Date().toISOString()
    });
    return true;
  }

  if (req.method === 'GET' && pathname === '/api/menu') {
    const db = readDb();
    const category = searchParams.get('category');
    const q = (searchParams.get('q') || '').trim().toLowerCase();
    const tag = searchParams.get('tag');

    let items = getMenuWithAvailability(db);
    if (category && category !== 'All') {
      items = items.filter((item) => item.category === category);
    }
    if (tag) {
      items = items.filter((item) => item.tags.includes(tag));
    }
    if (q) {
      items = items.filter((item) => (
        `${item.name} ${item.description} ${item.category} ${item.badge}`.toLowerCase().includes(q)
      ));
    }

    sendJson(res, 200, {
      items,
      promos: Object.entries(PROMO_CODES).map(([code, details]) => ({ code, ...details })),
      config: {
        freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
        deliveryFee: DELIVERY_FEE,
        stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY)
      }
    });
    return true;
  }

  const menuPatchMatch = pathname.match(/^\/api\/menu\/([a-z0-9-]+)$/);
  if (menuPatchMatch && req.method === 'PATCH') {
    if (!requireKitchenAuth(req, res)) return true;
    const dishId = menuPatchMatch[1];
    if (!menuById.has(dishId)) {
      sendJson(res, 404, { error: 'Menu item not found' });
      return true;
    }
    const body = await parseJsonBody(req);
    if (typeof body.available !== 'boolean') {
      sendJson(res, 400, { error: 'Expected boolean "available" field.' });
      return true;
    }
    const db = readDb();
    db.availability[dishId] = body.available;
    writeDb(db);
    sendJson(res, 200, {
      item: { ...menuById.get(dishId), available: body.available }
    });
    return true;
  }

  if (req.method === 'POST' && pathname === '/api/promo/validate') {
    const body = await parseJsonBody(req);
    const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : '';
    if (!code || !PROMO_CODES[code]) {
      sendJson(res, 404, { valid: false, message: 'Code not recognized. Try WELCOME10 or FREEDEL.' });
      return true;
    }
    sendJson(res, 200, { valid: true, code, ...PROMO_CODES[code] });
    return true;
  }

  if (req.method === 'POST' && pathname === '/api/payments/stripe-session') {
    if (!process.env.STRIPE_SECRET_KEY) {
      sendJson(res, 501, { error: 'STRIPE_SECRET_KEY is not configured on the server.' });
      return true;
    }
    const body = await parseJsonBody(req);
    const db = readDb();
    const result = validateAndPriceOrder({ ...body, paymentMethod: 'Pay at handoff' }, db);
    if (result.error) {
      sendJson(res, 400, { error: result.error });
      return true;
    }
    const session = await createStripeCheckoutSession(result.data, url.origin);
    sendJson(res, 200, { session });
    return true;
  }

  if (req.method === 'GET' && pathname === '/api/orders') {
    const db = readDb();
    const idsParam = searchParams.get('ids');
    if (!idsParam && !requireKitchenAuth(req, res)) return true;
    let orders = db.orders.map(enrichOrder);

    if (idsParam) {
      const requested = new Set(idsParam.split(',').map((s) => s.trim()).filter(Boolean));
      orders = orders.filter((ord) => requested.has(ord.id));
    }

    sendJson(res, 200, {
      orders: orders.slice(0, 150),
      stats: computeOrderStats(orders)
    });
    return true;
  }

  if (req.method === 'POST' && pathname === '/api/orders') {
    const body = await parseJsonBody(req);
    const db = readDb();
    const result = validateAndPriceOrder(body, db);
    if (result.error) {
      sendJson(res, 400, { error: result.error });
      return true;
    }

    const existingIds = new Set(db.orders.map((ord) => ord.id));
    const order = {
      id: generateOrderId(existingIds),
      createdAt: Date.now(),
      status: 'Confirmed',
      ...result.data
    };

    db.orders.unshift(order);
    db.orders = db.orders.slice(0, 150);
    writeDb(db);

    sendJson(res, 201, { order: enrichOrder(order) });
    return true;
  }

  const orderMatch = pathname.match(/^\/api\/orders\/([A-Za-z0-9-]+)$/);
  if (orderMatch) {
    const orderId = orderMatch[1];
    const db = readDb();
    const index = db.orders.findIndex((ord) => ord.id === orderId);
    if (index === -1) {
      sendJson(res, 404, { error: 'Order not found' });
      return true;
    }

    if (req.method === 'GET') {
      sendJson(res, 200, { order: enrichOrder(db.orders[index]) });
      return true;
    }

    if (req.method === 'PATCH') {
      const body = await parseJsonBody(req);
      const allowedStatuses = new Set(['Confirmed', 'Preparing', 'Ready', 'Completed', 'Cancelled']);
      const allowedPayments = new Set(['Paid', 'Due at handoff']);

      const hasStatus = typeof body.status === 'string';
      const hasPayment = typeof body.paymentStatus === 'string';
      const hasAdminNotes = typeof body.adminNotes === 'string';

      if (!hasStatus && !hasPayment && !hasAdminNotes) {
        sendJson(res, 400, { error: 'Nothing to update.' });
        return true;
      }
      if (hasStatus && !allowedStatuses.has(body.status)) {
        sendJson(res, 400, { error: 'Invalid status. Allowed: Confirmed, Preparing, Ready, Completed, Cancelled.' });
        return true;
      }
      if (hasPayment && !allowedPayments.has(body.paymentStatus)) {
        sendJson(res, 400, { error: 'Invalid paymentStatus. Allowed: Paid, Due at handoff.' });
        return true;
      }

      const isCustomerCancelOnly = hasStatus && body.status === 'Cancelled' && !hasPayment && !hasAdminNotes;
      if (!isCustomerCancelOnly && !requireKitchenAuth(req, res)) {
        return true;
      }

      const next = {
        ...db.orders[index],
        updatedAt: Date.now()
      };
      if (hasStatus) next.status = body.status;
      if (hasPayment) next.paymentStatus = body.paymentStatus;
      if (hasAdminNotes) next.adminNotes = body.adminNotes.trim().slice(0, 300);

      db.orders[index] = next;
      writeDb(db);
      sendJson(res, 200, { order: enrichOrder(db.orders[index]) });
      return true;
    }

    if (req.method === 'DELETE') {
      if (!requireKitchenAuth(req, res)) return true;
      const [removed] = db.orders.splice(index, 1);
      writeDb(db);
      sendJson(res, 200, { deleted: removed.id });
      return true;
    }
  }

  if (pathname.startsWith('/api/')) {
    sendJson(res, 404, { error: 'API route not found' });
    return true;
  }

  return false;
}

function resolvePublicFile(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname || '/');
  } catch {
    return null;
  }

  if (PUBLIC_ROUTES.has(decoded)) {
    return path.join(ROOT, PUBLIC_ROUTES.get(decoded));
  }

  if (decoded.startsWith('/images/')) {
    const fileName = decoded.slice('/images/'.length);
    if (!fileName || fileName.includes('/') || fileName.includes('\\') || fileName.includes('..')) {
      return null;
    }
    const ext = path.extname(fileName).toLowerCase();
    if (!['.png', '.jpg', '.jpeg', '.webp', '.svg'].includes(ext)) {
      return null;
    }
    return path.join(IMAGES_DIR, fileName);
  }

  return null;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (url.pathname === '/favicon.ico') {
    const svgPath = path.join(ROOT, 'favicon.svg');
    if (fs.existsSync(svgPath)) {
      res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=86400' });
      fs.createReadStream(svgPath).pipe(res);
      return;
    }
    res.writeHead(204);
    res.end();
    return;
  }

  try {
    if (await handleApi(req, res, url)) {
      return;
    }
  } catch (err) {
    sendJson(res, err.statusCode || 500, { error: err.message || 'Internal server error' });
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method not allowed');
    return;
  }

  const filePath = resolvePublicFile(url.pathname);
  if (!filePath) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  fs.stat(filePath, (statErr, stats) => {
    if (statErr || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.png' || ext === '.jpg' ? 'public, max-age=86400' : 'no-cache'
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(filePath).pipe(res);
  });
});

function listenWithFallback(port) {
  server.once('error', (err) => {
    if (err.code === 'EADDRINUSE' && port < BASE_PORT + 10) {
      listenWithFallback(port + 1);
      return;
    }
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });

  server.listen(port, () => {
    console.log(`CMD Food server & API running at http://localhost:${port}/`);
  });
}

if (require.main === module) {
  listenWithFallback(BASE_PORT);
}

module.exports = {
  server,
  validateAndPriceOrder,
  validateCardDetails,
  enrichOrder,
  computeOrderStats
};
