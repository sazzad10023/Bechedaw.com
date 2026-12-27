# Bechedaw.com — Phase-by-Phase Development Roadmap

> **Commit Target**: Maintain clean, descriptive commits throughout—at least **20 meaningful commits on the client** and **12 meaningful commits on the server**.

---

## Phase 1: Foundation, Database & Authentication
**Goal**: Working Express + Mongoose core, BetterAuth + MongoDB Adapter + JWT plugin, and Express JWKS verification.
1. **Backend**:
   - Configure Zod-validated `env.ts`, `db.ts`, `AppError`, `catchAsync`, `sendResponse`, `error.middleware.ts`, and `GET /health`.
   - Define Mongoose models (`User`, `Category`, `Listing`, `Order`, `Payment`, `Review`, `SellerApplication`, `Notification`).
   - Implement `verifyAuth` (`jose` JWKS), `requireRole`, and `requireApprovedSeller` middlewares.
   - Build `seedAdmin.ts` script for initial Admin account + starter categories.
2. **Frontend**:
   - Install & configure `shadcn/ui`, Tailwind theme tokens, `sonner`, and Framer Motion.
   - Configure BetterAuth (`src/lib/auth.ts`, `/api/auth/[...all]/route.ts`, `src/lib/auth-client.ts`) with `mongodbAdapter`, `jwt()`, and `additionalFields` (`role`, `sellerStatus`, etc.).
   - Build `/login`, `/register` (Buy/Sell role selector + password rules), `/unauthorized`, and `/not-found`.
   - Set up `api-client.ts` with automatic JWT attachment and refresh-safe route protection.

---

## Phase 2: Public Marketplace, Search & Listing Details (Challenge 2)
**Goal**: Complete public browsing experience backed by MongoDB queries.
1. **Backend**:
   - Category public endpoints (`GET /categories`, `GET /categories/:id`).
   - Listing public endpoints (`GET /listings` with text search, category, min/max price, condition, location, sort, pagination; `GET /listings/:id` with view increment & seller rating).
   - Public seller reviews & featured testimonials endpoints.
2. **Frontend**:
   - Build `Navbar` (logo, links, search bar, auth buttons / profile dropdown, mobile drawer) and `Footer` (new X logo, newsletter UI).
   - Build **Home Page** (Hero, Featured Listings with skeletons, How It Works, Popular Categories, Why Choose Bechedaw.com, Testimonials, CTA).
   - Build **Browse Listings** (`/listings`), **Category Page** (`/categories/[id]`), **Listing Details** (`/listings/[id]`), **About Us**, and **Contact**.

---

## Phase 3: Seller Lifecycle & Listing Management
**Goal**: Full seller onboarding, approval workflow, and listing CRUD.
1. **Backend**:
   - `sellerApplication` module (apply, view own status).
   - Seller listing endpoints (`POST`, `GET`, `PATCH`, `DELETE` soft-delete) gated by `requireApprovedSeller` + ownership checks.
   - Image upload integration (Cloudinary / UploadThing — confirm provider before implementation).
2. **Frontend**:
   - **Become a Seller** (`/dashboard/user/become-seller`) form & status tracker.
   - **Seller Dashboard Shell** (`/dashboard/seller`) with Pending/Rejected status gate.
   - **My Listings**, **Create Listing**, **Edit Listing**, and **Seller Profile** pages.

---

## Phase 4: Orders, Checkout & Payment Integration
**Goal**: Secure end-to-end purchase, server-side payment verification, and fulfillment.
1. **Backend**:
   - `order` module: server-side price lookup from `Listing`, create order, buyer/seller status transitions (`pending` → `confirmed` → `shipped` → `delivered`), cancel unpaid order.
   - `payment` module: Stripe or SSLCommerz session initiation, server-side webhook/callback verification, unique `transactionId`, duplicate payment prevention, `listing.status = "sold"` update, and notification triggers.
   - `review` module: 1 review per delivered order (`orderId` unique).
2. **Frontend**:
   - **Checkout Page** (`/checkout/[listingId]`) + `/payment/success` & `/payment/fail`.
   - **User Dashboard**: My Orders, Order Details (timeline, Mark as Delivered, Leave Review, Download PDF Receipt), Wishlist, My Reviews, User Profile.
   - **Seller Dashboard**: My Sales (Mark Shipped/Delivered) & My Purchases.

---

## Phase 5: Admin Moderation & Aggregation Analytics (Challenge 4)
**Goal**: Complete Admin control center and MongoDB Aggregation dashboards for all 3 roles.
1. **Backend**:
   - `analytics` module: MongoDB Aggregation Pipelines (`$match`, `$group`, `$project`, `$lookup`, `$sort`) for User, Seller, and Admin overviews & monthly trends.
   - Admin endpoints: Manage Users (ban/unban, promote), Manage Sellers & Applications (approve/reject/suspend), Manage Listings (approve/reject/feature/remove), Manage Categories (CRUD + delete guard), Manage Orders & Refunds, Manage Transactions, Manage Reviews.
2. **Frontend**:
   - **Admin Dashboard** (`/dashboard/admin`) with Recharts visualizations.
   - All Admin management pages (`/users`, `/sellers`, `/listings`, `/categories`, `/orders`, `/transactions`, `/reviews`) with confirmation dialogs, search, and filters.
   - Connect User & Seller Overview pages to `/analytics/user` and `/analytics/seller`.

---

## Phase 6: AI Shopping Assistant (Challenge 1) & Distinction Features
**Goal**: Mandatory Gemini AI assistant + optional distinction polish.
1. **Backend**:
   - `ai` module: Gemini integration (`GEMINI_API_KEY` server-only), safe DB listing grounding, FAQ handling, graceful error fallback.
   - Notification triggers & optional email notifications / PDF invoice endpoint.
2. **Frontend**:
   - **Bechedaw Assistant** conversational chat widget with loading indicators, clickable recommended listing cards, and error handling.
   - Polish animations (Framer Motion), responsive tables on mobile, and empty/loading states.

---

## Phase 7: Testing, Documentation & Production Deployment
1. **Verification**:
   - Test all 3 roles, pending seller restrictions, IDOR prevention, duplicate payment/review blocks, and route refresh persistence.
   - Verify zero CORS, 404, or 504 errors in production.
2. **Deployment & Submission**:
   - Deploy Express backend (e.g., Render / Railway / Vercel) and Next.js frontend (Vercel) with production env vars & JWKS URLs.
   - Write comprehensive `README.md` (live URL, features, npm packages, test credentials for Admin, Seller, User).
   - Final audit of commit counts (≥ 20 client, ≥ 12 server) and submission links.
