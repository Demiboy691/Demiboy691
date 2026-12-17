# CMD Food — Nigerian & Contemporary Kitchen

Zero-dependency full-stack restaurant storefront, dish customizer, checkout flow, and live Kitchen Display & Menu Control board.

## Quick Start

```bash
npm run dev
```

- **Customer Storefront:** `http://localhost:3000/`
- **Dedicated Order & Checkout Page:** `http://localhost:3000/order`
- **Admin Orders & Kitchen Console:** `http://localhost:3000/admin` (or `/kitchen`)

## Automated Tests

```bash
npm test
```

## Features

- **Editorial Storefront (`index.html`, `food-style.css`, `food-app.js`):**
  - Live search, category counts, multi-tag filters (`Spicy`, `Chef's Pick`, `Under 15 min`, `Plant-Forward`, `Saved`), and sorting.
  - Dish customization modal (portion size, spice level, add-ons, kitchen notes, quantity) with live price updates.
  - Slide-over bag & checkout drawer with delivery/pickup toggle, free-delivery progress bar, promo codes (`WELCOME10`, `FREEDEL`), tip selector, Luhn-validated card checkout (`Use test card` helper), and live order status tracker.
- **Kitchen Board (`/kitchen`):**
  - Live auto-refreshing ticket queue (`Confirmed` → `Preparing` → `Ready` → `Completed` / `Cancelled`) and gross sales summary.
  - One-click dish availability toggles (`In Stock` / `Sold Out`) synced directly to the customer menu.
- **Node.js Backend (`server.js`, `data/menu.js`):**
  - Authoritative server-side pricing, promo validation, card validation, and atomic JSON persistence (`data/db.json`).
  - Optional Stripe Checkout integration: set `STRIPE_SECRET_KEY` in the environment to enable `POST /api/payments/stripe-session`.

## API Endpoints

- `GET /api/health` — Server status and Stripe configuration flag
- `GET /api/menu` — Menu catalog with live availability
- `PATCH /api/menu/:id` — Toggle dish availability (`{ "available": boolean }`)
- `POST /api/promo/validate` — Validate promo code
- `POST /api/orders` — Create and price an order
- `GET /api/orders` — List orders and kitchen stats
- `GET /api/orders/:id` — Fetch single order
- `PATCH /api/orders/:id` — Update kitchen status
- `POST /api/payments/stripe-session` — Create a Stripe Checkout session when `STRIPE_SECRET_KEY` is set

## Deployment

A `Dockerfile` is included for container hosts (Render, Railway, Fly.io). Set:
- `DB_PATH` to a mounted persistent volume path so `db.json` survives restarts.
- `KITCHEN_PIN` to protect `/kitchen` and staff order/menu endpoints behind a PIN prompt.
- `STRIPE_SECRET_KEY` (optional) to enable Stripe Checkout sessions.
