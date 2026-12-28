# Bechedaw.com — Community Buy & Sell Marketplace

A full-stack, role-based community marketplace for pre-owned goods. Buyers discover
affordable second-hand products, verified sellers list items they no longer need, and
admins moderate sellers, listings, orders, and payments — with secure Stripe checkout,
buyer reviews, aggregation-powered analytics, and an AI shopping assistant
(**Bechedaw Assistant**) grounded in real platform listings.

## Live Site

- **Live URL:** https://bechedaw-web.vercel.app (API: https://bechedaw-api.vercel.app)
- **GitHub Repository:** https://github.com/sazzad10023/Bechedaw.com (monorepo: `apps/web` client + `apps/api` server)

## Key Features

- **Three roles with RBAC** — Admin, User (Buyer), Seller; seller accounts stay
  `pending` until an admin approves them, and pending sellers cannot create listings
  or use seller-only APIs.
- **Moderated marketplace** — seller listings are `pending` until admin approval,
  then appear publicly; admins can feature, reject, or remove listings.
- **Advanced discovery** — backend search (title/description), filters (category,
  price range, condition, location), sorting (newest, price, popularity), and
  pagination, all through MongoDB queries.
- **Stripe payments** — Stripe Checkout with server-side session/webhook
  verification, unique transaction IDs, duplicate-payment prevention, and amounts
  always read from the database (never trusted from the client).
- **Order lifecycle** — pending → confirmed (paid) → shipped → delivered, with
  cancellation, admin refunds, downloadable receipts, and one review per delivered
  order.
- **AI shopping assistant** — Gemini-powered chat routed through the backend,
  recommending only real approved listings; graceful deterministic fallback when no
  Gemini key is configured.
- **Dashboards & analytics** — separate User, Seller, and Admin dashboards with
  MongoDB aggregation pipelines (revenue trends, listing status distribution,
  popular categories, monthly orders).
- **Extras** — wishlist, in-app notifications, seller application flow, featured
  listings, testimonials, toasts, skeleton loaders, and fully responsive design.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui-style components, Framer Motion, Sonner, Lucide |
| Backend | Express.js, TypeScript, modular architecture (`src/modules/*`) |
| Database | MongoDB with Mongoose (8 collections: users, categories, listings, orders, payments, reviews, notifications, sellerApplications) |
| Auth | BetterAuth with MongoDB adapter + JWT plugin; Express verifies JWTs via JWKS (`jose`) with role middleware |
| Payment | Stripe Checkout + webhooks |
| AI | Google Gemini API (backend-only key) |

## npm Packages Used

**Web (`apps/web`):** `next`, `react`, `react-dom`, `better-auth`, `mongodb`,
`framer-motion`, `lucide-react`, `sonner`, `zod`, `clsx`, `tailwind-merge`,
`class-variance-authority`, `tailwindcss`, `@tailwindcss/postcss`, `typescript`,
`eslint`, `eslint-config-next`

**API (`apps/api`):** `express`, `mongoose`, `mongodb`, `cors`, `dotenv`, `zod`,
`jose`, `stripe`, `tsx`, `nodemon`, `typescript`, `eslint`, `typescript-eslint`

**Shared:** `@bechedaw/contracts` (shared types), `concurrently`, `prettier`

## Test Credentials

Seeded by `npm run seed --workspace=@bechedaw/api` (requires the web app running so
BetterAuth can create the accounts; override via `ADMIN_EMAIL` / `ADMIN_PASSWORD`,
`USER_EMAIL` / `USER_PASSWORD`, `SELLER_EMAIL` / `SELLER_PASSWORD`):

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@bechedaw.com` | `Admin123` |
| User (Buyer) | `user@bechedaw.com` | `User123` |
| Seller (approved) | `seller@bechedaw.com` | `Seller123` |

> Change these passwords immediately in any real deployment.

## Local Setup

```bash
npm install

# 1. Configure environment variables (see below)
cp apps/web/.env.example apps/web/.env.local
cp apps/api/.env.example apps/api/.env

# 2. Run web + API together
npm run dev          # web: http://localhost:3000  api: http://localhost:8000

# 3. Seed categories, test accounts, and demo listings (web must be running)
npm run seed --workspace=@bechedaw/api
```

Useful scripts: `npm run build`, `npm run typecheck`, `npm run lint`,
`npm run dev:web`, `npm run dev:api`.

## Environment Variables

**`apps/web/.env.local`**

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | Express API base URL (e.g. `http://localhost:8000`) |
| `NEXT_PUBLIC_APP_URL` | Web app URL (e.g. `http://localhost:3000`) |
| `BETTER_AUTH_SECRET` | Long random secret for BetterAuth |
| `BETTER_AUTH_URL` | Web app URL (same as `NEXT_PUBLIC_APP_URL`) |
| `MONGODB_URI` | MongoDB connection string (BetterAuth adapter) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Optional Google social login |

**`apps/api/.env`**

| Variable | Purpose |
| --- | --- |
| `PORT` | API port (default `8000`) |
| `DATABASE_URL` (or `MONGODB_URI`) | MongoDB connection string |
| `ALLOWED_ORIGINS` | Comma-separated CORS origins (web URL) |
| `BETTER_AUTH_JWKS_URL` | `<web-url>/api/auth/jwks` |
| `WEB_URL` | Web app URL (Stripe success/cancel redirects, seed sign-ups) |
| `STRIPE_SECRET_KEY` | Stripe secret key (`sk_test_...` for testing) |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret (`whsec_...`) |
| `STRIPE_CURRENCY` | Checkout currency (default `bdt`) |
| `GEMINI_API_KEY` | Google Gemini API key (optional; assistant falls back gracefully) |
| `GEMINI_MODEL` | Gemini model name (optional) |

Never commit real secrets — `.env` files are git-ignored; only `.env.example`
placeholders are tracked.

## Deployment

Two Vercel projects from this monorepo:

1. **API project** — Root Directory: `apps/api`. Uses `apps/api/vercel.json`
   (serverless Express). Set all API env vars above; `ALLOWED_ORIGINS` and
   `WEB_URL` point to the deployed web URL.
2. **Web project** — Root Directory: `apps/web`. Framework preset: Next.js.
   Set all web env vars; `NEXT_PUBLIC_API_BASE_URL` points to the deployed API,
   `BETTER_AUTH_URL` / `NEXT_PUBLIC_APP_URL` to the deployed web URL.
3. **Stripe webhook** — add an endpoint in the Stripe Dashboard pointing to
   `<api-url>/api/payments/webhook` for `checkout.session.completed`, and set
   `STRIPE_WEBHOOK_SECRET` from that endpoint. (Payment also verifies via the
   success-page session check, so checkout works even before the webhook is set.)
4. **MongoDB Atlas** — allow network access from Vercel and use the same database
   for web (BetterAuth) and API.
5. After deploying, run the seed script against production env values to create
   categories, test accounts, and demo listings, then update the Live URL above.

## Project Structure

```
apps/
  web/    Next.js client (public marketplace, dashboards, BetterAuth)
  api/    Express server (modular: user, category, listing, order, payment,
          review, sellerApplication, admin, analytics, ai, notification)
packages/
  contracts/  Shared TypeScript types
docs/     Architecture, API design, database design, roadmap
```
