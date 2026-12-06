# Forever: clothing store (MERN + Stripe) with admin panel

[![CI](https://github.com/OsamaIbrahim1/forever-ecommerce/actions/workflows/ci.yml/badge.svg)](https://github.com/OsamaIbrahim1/forever-ecommerce/actions/workflows/ci.yml)

A complete online clothing shop: customers browse, search and filter products, keep a cart, and pay by **card (Stripe)** or **cash on delivery**; a separate **admin panel** manages products and moves orders through their lifecycle.

| App | Stack |
|---|---|
| `backend/` | Node.js, Express 4, MongoDB (Mongoose), JWT, Joi, Stripe, Cloudinary, Swagger UI, Vitest + Supertest |
| `frontend/` | React 18, Vite, React Router 6, Context API, Tailwind CSS, Axios, react-toastify |
| `admin/` | React 18, Vite, Tailwind CSS (dashboard, products, orders, customers) |

> Interactive API docs: run the backend and open **http://localhost:4000/docs**.

## Screenshots

| Storefront | Dark mode |
|---|---|
| ![Home](docs/screenshots/home.png) | ![Dark mode](docs/screenshots/home-dark.png) |
| ![Collection with filters](docs/screenshots/collection.png) | ![Product with reviews](docs/screenshots/product.png) |

| Wishlist | Admin dashboard |
|---|---|
| ![Wishlist](docs/screenshots/wishlist.png) | ![Admin dashboard](docs/screenshots/admin-dashboard.png) |
| ![Admin products](docs/screenshots/admin-products.png) | ![Admin orders](docs/screenshots/admin-orders.png) |

API documentation (Swagger UI at `/docs`):

![Swagger UI](docs/screenshots/swagger.png)


## Highlights

**Shop**
- Server-side **search, filters (category, sub category, size, price, in stock) and pagination**, kept in the URL so a filtered page can be shared.
- **Stock tracking**: stock is reserved atomically when an order is placed, so the last unit can never be sold twice; it returns when an order is cancelled or a Stripe checkout is abandoned (a background job cancels unpaid checkouts after `STRIPE_ORDER_TTL_MINUTES`).
- **Reviews and ratings**, only from customers whose order was delivered; one review per product, averages recomputed server-side.
- **Wishlist**, related products, order cancellation (while still "Order Placed"), dark mode.

**Security**
- **The server decides the price.** The browser sends only product id, size and quantity; names, prices and images come from the database.
- **Payments that cannot be faked.** The server asks Stripe whether the Checkout Session is really paid; a **signature-verified, idempotent webhook** confirms payments even if the tab is closed.
- **Role-based tokens** (7 days / 12 hours), constant-time admin check, **login lockout** (5 wrong passwords lock the account for 15 minutes: `429`, `ACCOUNT_LOCKED`, `Retry-After`) and the same answer for unknown e-mails and wrong passwords.
- `helmet`, CORS allow-list, rate limiting, body-size limit, upload type/size limits, env validation at boot, one error handler without stack traces.

**Admin panel**
- Dashboard with daily revenue/orders charts (plain SVG, no chart library), top products, order status breakdown and **low-stock alerts**.
- Product editing (every field, stock, add/remove images), paginated orders with status filter, customer list.

**Operations**
- Structured **JSON logs** with secret redaction and a request id per request, **Prometheus `/metrics`** (route patterns, not raw URLs), `/health` and `/health/ready`, optional **Sentry**.
- **Caching** of the catalogue: in memory, or Redis when `REDIS_URL` is set; cleared automatically after every successful write.
- OpenAPI 3 spec at `/docs`; integration tests on a real MongoDB; browser tests with Playwright; GitHub Actions runs everything.

## Run locally

Requirements: Node 18+ and Docker (for MongoDB).

```bash
docker compose up -d mongo

cd backend
cp .env.example .env        # set JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD (+ Cloudinary / Stripe if you need them)
npm install
npm run dev                 # http://localhost:4000  ·  docs at /docs

cd ../frontend && cp .env.example .env && npm install && npm run dev   # http://localhost:5173
cd ../admin    && cp .env.example .env && npm install && npm run dev   # http://localhost:5174
```

Product images need Cloudinary credentials in production. In development without them, images (max 1 MB) are stored inside the product document so the panel works offline.

### Demo data

```bash
cd backend
npm run seed:data     # 45 products with generated images, a demo customer and 46 orders over 30 days
npm run seed:reset    # wipe products/orders/reviews and seed again
```

Demo customer: `demo@example.com` / `Demo@1234`. The admin logs in with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from your `.env`. The seed refuses to run in production.

**Upgrading an existing database:** products created before stock tracking have no `stock` and cannot be sold. Run `npm run backfill:stock` once (optional argument: units, default 20).

### Try Stripe locally

```bash
stripe listen --events checkout.session.completed --forward-to localhost:4000/api/order/webhook
# put the printed whsec_... in STRIPE_WEBHOOK_SECRET and restart the API; test card 4242 4242 4242 4242
```

## Tests

```bash
cd backend && docker compose -f ../docker-compose.yml up -d mongo && npm test
cd frontend && npm test
cd admin && npm test

# browser tests (API running with seeded data on :4000)
cd backend && npm run seed:data && npm start
cd frontend && npx playwright install chromium && npm run test:e2e
```

The API suite covers authentication and the login lockout, role enforcement, expired/forged tokens, price tampering, validation, the atomic cart, **stock reservation (including two customers buying the last unit at once)**, cancellation and the abandoned-checkout job, search/filter/sort/pagination, product editing and images, reviews (delivered-only, one per customer, rating recomputed), wishlist, dashboard statistics, caching and its invalidation, metrics, and forged / replayed Stripe webhooks. The test setup blanks the Cloudinary, Redis and Sentry variables so a real `.env` can never leak into a test run.

## API overview

| Area | Endpoints |
|---|---|
| Users | register, login (with lockout), forgot / reset password, admin login, customer list (admin) |
| Products | list, search, related, single; add, update, add/remove images, remove (admin) |
| Cart | get, add, update (out-of-stock products are refused) |
| Orders | place (COD), pay with Stripe, verify, webhook, my orders, cancel; paginated list, status, dashboard stats (admin) |
| Reviews | list, eligibility, create/edit, delete |
| Wishlist | list, ids, add, remove |
| System | `/health`, `/health/ready`, `/metrics`, `/docs` |

Full schemas, access rules and error codes: `/docs`.

## Configuration

Everything is in `backend/.env.example`. The optional parts (Stripe, Cloudinary, Redis, Sentry, metrics token) are off when their variable is empty.

## Password reset

`POST /api/user/forgot-password` e-mails a link (`/reset-password?token=...`, valid 30 minutes, single use). The token is random, only its SHA-256 is stored, and the answer is identical whether or not the e-mail has an account. A successful reset also clears a login lockout.

Without SMTP the link is printed in the API console, which is enough for development. For real e-mails: `npm install nodemailer` in `backend/` and set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` (see `.env.example`).

## Limitations / next steps

- Tokens are stored in `localStorage` (simple, but exposed to XSS); httpOnly cookies are the next step.
- Stock is one counter per product (shared by all sizes); per-size stock would need a schema change.
- Stock reservation uses atomic single-document updates instead of transactions, so it works on a standalone MongoDB; a crash between "reserve" and "create order" could leak a unit (the order service rolls back on every handled error).
- Order e-mails (confirmation, shipping) are not implemented.

## License

MIT, see [LICENSE](LICENSE).
