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
const DB_PATH = path.join(DATA_DIR, 'db.json');
const DEFAULT_FILE = 'food mau.html';
const BASE_PORT = Number(process.env.PORT) || 3000;
const MAX_BODY_BYTES = 1024 * 1024;

const PUBLIC_FILES = new Set([
  'food mau.html',
  'food-style.css',
  'food-app.js'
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

function readDb() {
  try {
    if (!fs.existsSync(DB_PATH)) {
      return { orders: [] };
    }
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      orders: Array.isArray(parsed.orders) ? parsed.orders : []
    };
  } catch {
    return { orders: [] };
  }
}

function writeDb(db) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tempPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tempPath, DB_PATH);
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
  if (order.status === 'Ready') {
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
    statusLabel: stageNames[stageIndex]
  };
}

function generateOrderId(existingIds) {
  for (let i = 0; i < 10; i += 1) {
    const candidate = `CMD-${crypto.randomInt(1000, 9999)}`;
    if (!existingIds.has(candidate)) return candidate;
  }
  return `CMD-${Date.now().toString().slice(-5)}`;
}

function validateAndPriceOrder(body) {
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
      paymentMethod,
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

async function handleApi(req, res, url) {
  const { pathname, searchParams } = url;

  if (req.method === 'GET' && pathname === '/api/health') {
    sendJson(res, 200, {
      ok: true,
      service: 'cmd-food-api',
      uptime: Math.round(process.uptime()),
      timestamp: new Date().toISOString()
    });
    return true;
  }

  if (req.method === 'GET' && pathname === '/api/menu') {
    const category = searchParams.get('category');
    const q = (searchParams.get('q') || '').trim().toLowerCase();
    const tag = searchParams.get('tag');

    let items = MENU_ITEMS;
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
        deliveryFee: DELIVERY_FEE
      }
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

  if (req.method === 'GET' && pathname === '/api/orders') {
    const db = readDb();
    const idsParam = searchParams.get('ids');
    let orders = db.orders;

    if (idsParam) {
      const requested = new Set(idsParam.split(',').map((s) => s.trim()).filter(Boolean));
      orders = orders.filter((ord) => requested.has(ord.id));
    }

    sendJson(res, 200, {
      orders: orders.slice(0, 20).map(enrichOrder)
    });
    return true;
  }

  if (req.method === 'POST' && pathname === '/api/orders') {
    const body = await parseJsonBody(req);
    const result = validateAndPriceOrder(body);
    if (result.error) {
      sendJson(res, 400, { error: result.error });
      return true;
    }

    const db = readDb();
    const existingIds = new Set(db.orders.map((ord) => ord.id));
    const order = {
      id: generateOrderId(existingIds),
      createdAt: Date.now(),
      status: 'Confirmed',
      ...result.data
    };

    db.orders.unshift(order);
    db.orders = db.orders.slice(0, 100);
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
      const allowedStatuses = new Set(['Confirmed', 'Preparing', 'Ready', 'Cancelled']);
      if (!allowedStatuses.has(body.status)) {
        sendJson(res, 400, { error: 'Invalid status. Allowed: Confirmed, Preparing, Ready, Cancelled.' });
        return true;
      }
      db.orders[index] = {
        ...db.orders[index],
        status: body.status,
        updatedAt: Date.now()
      };
      writeDb(db);
      sendJson(res, 200, { order: enrichOrder(db.orders[index]) });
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

  const relative = decoded === '/' ? DEFAULT_FILE : decoded.replace(/^\/+/, '');
  if (!PUBLIC_FILES.has(relative)) {
    return null;
  }
  return path.join(ROOT, relative);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (url.pathname === '/favicon.ico') {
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
      'Cache-Control': 'no-cache'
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

module.exports = { server, validateAndPriceOrder, enrichOrder };
