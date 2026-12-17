const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cmd-food-test-'));
process.env.DB_PATH = path.join(tempDir, 'db.json');

const { server, validateAndPriceOrder, validateCardDetails } = require('../server');

let baseUrl = '';

test.before(async () => {
  await new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  fs.rmSync(tempDir, { recursive: true, force: true });
});

test('validateAndPriceOrder computes server-side pricing, promo, delivery, and tip', () => {
  const result = validateAndPriceOrder({
    customerName: 'Adaeze Okafor',
    phone: '555-234-5678',
    mode: 'delivery',
    address: '248 Market St',
    tipRate: 0.1,
    promoCode: 'WELCOME10',
    items: [
      { id: 'nigerian-jollof', size: 'Large', spice: 'Extra Hot', addons: ['Fried Plantain'], qty: 2 }
    ]
  });

  assert.equal(result.error, undefined);
  assert.equal(result.data.subtotal, 36000);
  assert.equal(result.data.discount, 3600);
  assert.equal(result.data.deliveryFee, 2500);
  assert.equal(result.data.tipAmount, 3240);
  assert.equal(result.data.total, 38140);
});

test('validateCardDetails enforces Luhn check and valid expiry', () => {
  const invalid = validateCardDetails({ number: '4242 4242 4242 4241', expiry: '12/28', cvc: '424' });
  assert.ok(invalid.error);

  const valid = validateCardDetails({ number: '4242 4242 4242 4242', expiry: '12/28', cvc: '424' });
  assert.equal(valid.brand, 'Visa');
  assert.equal(valid.last4, '4242');
});

test('HTTP API supports menu, availability toggle, card order, status updates, and static security', async () => {
  const health = await fetch(`${baseUrl}/api/health`).then((r) => r.json());
  assert.equal(health.ok, true);

  const homeRes = await fetch(`${baseUrl}/`);
  assert.equal(homeRes.status, 200);

  const kitchenRes = await fetch(`${baseUrl}/kitchen`);
  assert.equal(kitchenRes.status, 200);

  const adminRes = await fetch(`${baseUrl}/admin`);
  assert.equal(adminRes.status, 200);

  const orderPageRes = await fetch(`${baseUrl}/order`);
  assert.equal(orderPageRes.status, 200);

  const imgRes = await fetch(`${baseUrl}/images/banga-soup.jpg`);
  assert.equal(imgRes.status, 200);

  const favRes = await fetch(`${baseUrl}/favicon.svg`);
  assert.equal(favRes.status, 200);

  // Private files must never be served statically
  const leaked = await fetch(`${baseUrl}/server.js`);
  assert.equal(leaked.status, 404);

  // Toggle banga-soup to sold out
  const patchMenu = await fetch(`${baseUrl}/api/menu/banga-soup`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ available: false })
  });
  assert.equal(patchMenu.status, 200);

  // Ordering sold-out dish must return 400
  const soldOutOrder = await fetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: 'Chidi Obi',
      phone: '555-888-9999',
      mode: 'pickup',
      items: [{ id: 'banga-soup', qty: 1 }]
    })
  });
  assert.equal(soldOutOrder.status, 400);

  // Re-enable banga-soup
  await fetch(`${baseUrl}/api/menu/banga-soup`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ available: true })
  });

  // Create card-paid pickup order
  const orderRes = await fetch(`${baseUrl}/api/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: 'Chidi Obi',
      phone: '555-888-9999',
      mode: 'pickup',
      paymentMethod: 'Pay online',
      paymentCard: { number: '4242 4242 4242 4242', expiry: '12/28', cvc: '424' },
      tipRate: 0.15,
      items: [{ id: 'puff-puff', qty: 2 }]
    })
  });
  assert.equal(orderRes.status, 201);
  const { order } = await orderRes.json();
  assert.equal(order.paymentStatus, 'Paid');
  assert.equal(order.paymentMethod, 'Visa •••• 4242');

  // Advance status and save staff note from admin console
  const patchOrder = await fetch(`${baseUrl}/api/orders/${order.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'Preparing', adminNotes: 'Extra napkins packed' })
  });
  assert.equal(patchOrder.status, 200);
  const updated = await patchOrder.json();
  assert.equal(updated.order.status, 'Preparing');
  assert.equal(updated.order.adminNotes, 'Extra napkins packed');

  // Verify enriched stats
  const ordersSnap = await fetch(`${baseUrl}/api/orders`).then((r) => r.json());
  assert.equal(ordersSnap.stats.paidRevenue > 0, true);
  assert.equal(ordersSnap.stats.topDishes[0].name, 'Puff Puff');

  // Verify optional KITCHEN_PIN enforcement
  process.env.KITCHEN_PIN = '4321';
  try {
    const unauth = await fetch(`${baseUrl}/api/orders`);
    assert.equal(unauth.status, 401);

    const badPin = await fetch(`${baseUrl}/api/kitchen/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: '0000' })
    });
    assert.equal(badPin.status, 401);

    const goodPin = await fetch(`${baseUrl}/api/kitchen/auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: '4321' })
    });
    assert.equal(goodPin.status, 200);

    const authedOrders = await fetch(`${baseUrl}/api/orders`, {
      headers: { 'x-kitchen-pin': '4321' }
    });
    assert.equal(authedOrders.status, 200);

    const delUnauth = await fetch(`${baseUrl}/api/orders/${order.id}`, { method: 'DELETE' });
    assert.equal(delUnauth.status, 401);

    const delAuthed = await fetch(`${baseUrl}/api/orders/${order.id}`, {
      method: 'DELETE',
      headers: { 'x-kitchen-pin': '4321' }
    });
    assert.equal(delAuthed.status, 200);
  } finally {
    delete process.env.KITCHEN_PIN;
  }
});
