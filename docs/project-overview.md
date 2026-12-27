# Bechedaw.com — Project Overview & Requirements Analysis

## 1. Executive Summary
**Bechedaw.com** is a full-stack, role-based community buy-and-sell marketplace for pre-owned goods. It replaces informal, unverified social-media buy/sell groups with a centralized, moderated, and searchable platform featuring verified sellers, admin-moderated listings, secure online payments, buyer reviews, MongoDB aggregation analytics, and a Gemini-powered AI shopping assistant (**Bechedaw Assistant**).

### Current Workspace Baseline
- **Frontend**: `Bechedaw client/bechedaw.com` (Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4)
- **Backend**: `Bechedaw server` (Node.js, Express 5, TypeScript, MongoDB, Mongoose 9, modular `src/modules/*` structure)

---

## 2. Core Functional Requirements

### 2.1 Public Marketplace & Discovery
- **Home Page**: Hero banner with primary/secondary CTAs ("Start Selling", "Explore Listings"), dynamic Featured Listings grid with skeleton loaders and empty state, "How Bechedaw.com Works" (4 steps), Popular Categories, "Why Choose Bechedaw.com?", dynamic customer testimonials (if available), CTA banner, and Framer Motion / Motion animations.
- **Browse Listings (Challenge 2)**: Backend-driven search (title & description), filtering (category, price min/max, condition, location), sorting (price asc/desc, newest, popularity/views), and pagination (minimum 2 pages) using MongoDB query operators.
- **Listing Details**: Full product view, image gallery, seller info & trust/rating summary, view counter increment, Wishlist toggle, and "Buy Now" action.
- **Category Pages, About Us, Contact, Custom 404, Unauthorized (403)**.

### 2.2 AI-Powered Shopping Assistant — *Bechedaw Assistant* (Challenge 1 — Mandatory)
- Conversational chat UI on the frontend with loading indicators and graceful error handling.
- Routed **exclusively through the Express backend** using `GEMINI_API_KEY` (never exposed to the client).
- Parses natural-language queries (e.g., *"I need a used iPhone under 30,000 BDT in Dhaka"*), queries safe public platform data (`listings` with `status: "approved"`/`"active"` and `categories`), and recommends only real, available listings.
- Answers platform FAQs (buying, selling, payments, reviews, conditions) without inventing listings, prices, or availability.

### 2.3 Order, Payment & Review Lifecycle
1. Buyer selects a listing → clicks **Buy Now** → confirms shipping address on Checkout.
2. Backend creates an order (`status: "pending"`, `paymentStatus: "unpaid"`) using **database-fetched listing price** (never trusting client-supplied amounts).
3. Buyer completes payment via **Stripe** or **SSLCommerz**.
4. Backend verifies payment server-side via callback/webhook → creates a `payments` record with a unique `transactionId` → updates order to `paymentStatus: "paid"`, `status: "confirmed"`.
5. Duplicate payments and payments on cancelled/invalid orders are blocked.
6. Seller marks order `shipped` (and can update delivery status) → Buyer marks order `delivered` → Buyer can leave **one review** (`rating` 1–5, `comment`) per delivered order.

### 2.4 Dashboards & Analytics (Challenge 4)
All dashboard statistics are computed on the backend via **MongoDB Aggregation Pipelines** (`$match`, `$group`, `$project`, `$lookup`, `$sort`):
- **User (Buyer) Dashboard** (`/dashboard/user`): Overview metrics, My Orders, Order Details (with receipt download & review/delivery actions), Wishlist, My Reviews, Become a Seller, Profile Management.
- **Seller Dashboard** (`/dashboard/seller`): Accessible only when `role === "seller"` AND `sellerStatus === "approved"` (pending/rejected sellers see a status screen). Overview metrics, My Listings (CRUD), My Sales (mark shipped/delivered), My Purchases (buyer capabilities), Profile Management.
- **Admin Dashboard** (`/dashboard/admin`): Platform-wide stats & monthly trends, Manage Users (search, ban/unban, promote to seller), Manage Sellers (approve/reject applications, suspend/ban), Manage Listings (approve/reject, feature/unfeature, remove), Manage Categories (CRUD, block deletion if listings exist), Manage Orders (search, filter, refunds), Manage Transactions, Manage Reviews.

### 2.5 Optional Distinction Features (Recommended Selection)
- **Wishlist / Save for Later** (already referenced in `users.wishlist` and User Dashboard).
- **PDF Invoice / Receipt Generation** (referenced in User Orders / Order Details).
- **Featured Listings** (`isFeatured` flag already in `listings` schema).
- **In-app / Email Notifications** (status updates for listings, seller applications, orders, payments).

---

## 3. Stakeholders, Roles & Permissions Matrix

| Capability / Resource | Visitor (Unauthenticated) | User (`role: "user"`) | Pending/Rejected Seller (`role: "seller"`, `sellerStatus != "approved"`) | Approved Seller (`role: "seller"`, `sellerStatus: "approved"`) | Admin (`role: "admin"`) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Browse approved listings, categories, reviews | Yes | Yes | Yes | Yes | Yes |
| Use Bechedaw AI Assistant | Yes | Yes | Yes | Yes | Yes |
| Register (Buy or Sell) / Login / Logout | Yes | Yes | Yes | Yes | Yes |
| Manage own profile & wishlist | No | Yes | Yes | Yes | Yes |
| Purchase listings, pay, mark delivered, review | No | Yes | Yes | Yes | Yes |
| Apply to Become a Seller | No | Yes | View Status | N/A | N/A |
| Access `/dashboard/user/*` | No | Yes | Yes (or purchases) | Via My Purchases | No |
| Access `/dashboard/seller` (full) | No | No | Status Page Only | Yes | No |
| Create / Edit / Delete own listings | No | No | **Blocked (403)** | Yes | Yes (moderate) |
| Manage sales & mark orders shipped | No | No | **Blocked (403)** | Yes (own sales) | Yes |
| Approve/reject sellers & listings | No | No | No | No | Yes |
| Ban/unban users, promote user to seller | No | No | No | No | Yes |
| Category CRUD, refunds, remove reviews | No | No | No | No | Yes |
| Platform-wide aggregation analytics | No | No | No | No | Yes |

> **Ban Enforcement**: Any user or seller with `isBanned: true` must be blocked from protected actions (and optionally login/API access) with a clear error response.

---

## 4. Security Requirements Summary
1. **Environment Isolation**: `MONGODB_URI`, `BETTER_AUTH_SECRET`, `GEMINI_API_KEY`, and payment gateway secrets (`STRIPE_SECRET_KEY` / `SSLCOMMERZ_STORE_PASSWD`) stored strictly in backend/server `.env` files—never in `NEXT_PUBLIC_*`.
2. **Stateless JWT Verification**: BetterAuth issues JWTs on the frontend auth server; Express verifies every protected request via JWKS/JWT middleware and re-validates `role`, `sellerStatus`, and `isBanned` against MongoDB (or fresh claims) to prevent stale/tampered privilege escalation.
3. **IDOR Prevention**: Every user/seller endpoint (`orders`, `listings`, `reviews`, `profile`) verifies resource ownership (`order.buyerId === req.user.id`, `listing.sellerId === req.user.id`) on the backend.
4. **Server-Side Price & Payment Integrity**: Order totals are read from `listings.price` in MongoDB; payment status transitions happen only after cryptographic webhook/IPN or server-side gateway verification.
5. **AI Data Guardrails**: Only sanitized public listing/category fields are passed to Gemini; no user PII, secrets, or unapproved listings are included in prompts.
6. **Production Deployment**: Proper CORS allowlist for the deployed Next.js origin, SPA/App Router refresh support without 404s, and private route persistence across reloads.

---

## 5. Missing, Ambiguous, or Conflicting Requirements (Action Items)

| # | Area | Finding in Specification | Architectural Recommendation |
| :-: | :--- | :--- | :--- |
| 1 | **Collection Count** | Page 3 states *"8 MongoDB collections"*, but Page 4 lists 7 (`1. users` through `6. reviews`, then `8. sellerApplications`—skipping #7). | Clarify whether #7 was `notifications` or BetterAuth's `sessions`/`accounts` collections. Add a `notifications` collection to cleanly support Page 13 notification requirements. |
| 2 | **Dashboard Section Gaps** | User Dashboard jumps from `C. Order Details` to `E. My Reviews` (missing `D`). Admin Dashboard jumps from `G. Manage Transactions` to `I. Manage Reviews` (missing `H`). | Map User `D.` to **Wishlist** (`/dashboard/user/wishlist`) since `users.wishlist` and `Wishlist Count` are required. Map Admin `H.` to **Platform Analytics / Reports** or **Notifications**. |
| 3 | **Listing Status Enum** | Page 4 defines `status (pending \| approved \| rejected \| sold \| active)`. Elsewhere, listings go `pending` → `approved` (visible on marketplace) or `sold`. | Standardize: `pending` (awaiting admin), `approved` (published & buyable; treat `active` as synonymous or omit `active` in favor of `approved`), `rejected`, `sold`. |
| 4 | **BetterAuth vs. `users` Schema** | PDF `users` schema includes `password` directly on `users`, whereas BetterAuth stores credentials in its `account` collection and manages `user`, `session`, `account`, `verification`, `jwks`. | Use BetterAuth's MongoDB adapter with `user` mapped to `users` and extend `additionalFields` (`role`, `sellerStatus`, `businessName`, `businessDescription`, `phone`, `address`, `profileImage`, `isBanned`, `wishlist`). Do not store duplicate plaintext/hashed passwords manually. |
| 5 | **Payment Gateway Selection** | PDF says *"Stripe or SSLCommerz"*, while AI prompt example uses **BDT** (`30,000 BDT`). | Choose **SSLCommerz** (native BDT sandbox) or **Stripe** (cards/USD/BDT). Architecture supports a `PaymentProvider` abstraction; confirm primary choice before Phase 5. |
| 6 | **Media / File Upload Storage** | `profileImage`, `listings.images[]`, and `sellerApplications.nidOrDocument` require file uploads, but no storage service is specified. | Use **Cloudinary** (signed uploads or backend Multer → Cloudinary) or **UploadThing** so URLs are persisted in MongoDB. Confirm before Phase 3. |
| 7 | **Admin Account Provisioning** | Registration only offers `Buy` (`user`) or `Sell` (`seller`), yet Admin credentials are required for submission. | Create an idempotent CLI seed script (`npm run seed:admin`) reading `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env`. |
| 8 | **Order Status & Listing `sold`** | A listing has `status: sold`, and an order can be `cancelled`/`refunded`. | Mark listing `sold` only when payment is confirmed (`paid`), and revert listing to `approved` if an order is `cancelled` or `refunded` before fulfillment. |
