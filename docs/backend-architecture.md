# Bechedaw.com — Backend Architecture (Express.js + TypeScript)

## 1. Architectural Pattern
The backend in `Bechedaw server/` uses a **Modular Layered Pattern** (Route → Middleware → Controller → Service → Model), keeping HTTP concerns, validation, business logic, and Mongoose queries cleanly separated.

---

## 2. Planned Folder Structure (`Bechedaw server/src/`)

```text
src/
├── config/
│   ├── db.ts                  # Mongoose connection & retry/graceful shutdown
│   ├── env.ts                 # Zod-validated environment variables
│   ├── gemini.ts              # Google Gemini client initialization
│   └── payment.ts             # Stripe / SSLCommerz configuration
├── middlewares/
│   ├── auth.middleware.ts      # verifyAuth (jose JWKS), requireRole, requireApprovedSeller
│   ├── validate.middleware.ts  # Zod request body/query/params validator
│   ├── error.middleware.ts     # Global error handler (Mongoose, Zod, AppError)
│   └── notFound.middleware.ts  # 404 JSON handler
├── utils/
│   ├── AppError.ts            # Operational HTTP error class
│   ├── catchAsync.ts          # Async controller wrapper
│   ├── sendResponse.ts        # Standardized { success, message, data, meta }
│   └── buildListingQuery.ts   # MongoDB filter/sort/pagination helper
├── modules/
│   ├── user/
│   │   ├── user.model.ts
│   │   ├── user.validation.ts
│   │   ├── user.service.ts
│   │   ├── user.controller.ts
│   │   └── user.route.ts
│   ├── category/
│   │   ├── category.model.ts
│   │   ├── category.validation.ts
│   │   ├── category.service.ts
│   │   ├── category.controller.ts
│   │   └── category.route.ts
│   ├── listing/
│   │   ├── listing.model.ts
│   │   ├── listing.validation.ts
│   │   ├── listing.service.ts
│   │   ├── listing.controller.ts
│   │   └── listing.route.ts
│   ├── order/
│   │   ├── order.model.ts
│   │   ├── order.validation.ts
│   │   ├── order.service.ts
│   │   ├── order.controller.ts
│   │   └── order.route.ts
│   ├── payment/
│   │   ├── payment.model.ts
│   │   ├── payment.validation.ts
│   │   ├── payment.service.ts
│   │   ├── payment.controller.ts
│   │   └── payment.route.ts
│   ├── review/
│   │   ├── review.model.ts
│   │   ├── review.validation.ts
│   │   ├── review.service.ts
│   │   ├── review.controller.ts
│   │   └── review.route.ts
│   ├── sellerApplication/
│   │   ├── sellerApplication.model.ts
│   │   ├── sellerApplication.validation.ts
│   │   ├── sellerApplication.service.ts
│   │   ├── sellerApplication.controller.ts
│   │   └── sellerApplication.route.ts
│   ├── analytics/
│   │   ├── analytics.service.ts   # MongoDB Aggregation Pipelines (User, Seller, Admin)
│   │   ├── analytics.controller.ts
│   │   └── analytics.route.ts
│   ├── ai/
│   │   ├── ai.validation.ts
│   │   ├── ai.service.ts          # Gemini + safe DB grounding
│   │   ├── ai.controller.ts
│   │   └── ai.route.ts
│   └── notification/
│       ├── notification.model.ts
│       ├── notification.service.ts
│       ├── notification.controller.ts
│       └── notification.route.ts
├── scripts/
│   └── seedAdmin.ts           # Idempotent admin & default categories seeder
├── app.ts                     # Express app, CORS, parsers, /api/v1 router, error middleware
└── server.ts                  # Entry point (connectDB -> app.listen)
```

---

## 3. Core Cross-Cutting Concerns

### 3.1 Standardized API Response Format
```json
{
  "success": true,
  "message": "Listings fetched successfully",
  "meta": { "page": 1, "limit": 12, "total": 28, "totalPages": 3 },
  "data": []
}
```
Errors return `{ success: false, message, errorSources?: [{ path, message }] }` without leaking stack traces in production.

### 3.2 Challenge 2: MongoDB Query Engine (`listing.service.ts`)
All search, filter, sort, and pagination execute on MongoDB:
- **Base constraint** (public): `{ status: "approved", isDeleted: false }`
- **Search (`q`)**: `$text: { $search: q }` or case-insensitive `$regex` on `title` and `description`.
- **Filters**: `categoryId`, `condition`, `location` (regex), `price` (`$gte: minPrice`, `$lte: maxPrice`).
- **Sorting**: `price_asc` (`{ price: 1 }`), `price_desc` (`{ price: -1 }`), `newest` (`{ createdAt: -1 }`), `popular` (`{ views: -1 }`).
- **Pagination**: `skip((page - 1) * limit).limit(limit)` + `countDocuments(filter)` in `Promise.all`.

### 3.3 Challenge 4: MongoDB Aggregation Pipelines (`analytics.service.ts`)
- **User Overview**: `$match` orders by `buyerId`, `$group` for `totalOrders` and `totalSpent` (where `paymentStatus: "paid"`), `$lookup` recent orders & reviews.
- **Seller Overview**: `$match` listings by `sellerId` → `$group` by `status` (`approved`, `pending`, `sold`); `$match` orders by `sellerId` → `$group` for `totalOrders`, `pendingShipments`, `totalRevenue`, and monthly revenue trends (`$dateToString` / `$month`).
- **Admin Overview**:
  - Users & Sellers counts by `role` and `sellerStatus`.
  - Listing status distribution (`$group` by `status`).
  - Popular categories (`$group` by `categoryId` + `$lookup` categories + `$sort` desc).
  - Monthly listing & order/revenue trends (`$group` by year-month + `$sort`).
  - Pending seller application counts & approval trends.

### 3.4 Challenge 1: Bechedaw AI Assistant (`ai.service.ts`)
1. Receive `{ message, history? }` from `POST /api/v1/ai/chat`.
2. Extract intent/keywords or use Gemini function-calling / structured extraction to query `ListingModel` (`status: "approved"`, `isDeleted: false`) and `CategoryModel` (`isActive: true`).
3. Project **only safe public fields**: `_id`, `title`, `price`, `condition`, `location`, `category`, `images[0]`, `description` (truncated). **Never pass seller/buyer emails, phones, or internal IDs.**
4. Instruct Gemini via system prompt: *"Recommend only from the provided database listings. Never invent products, prices, or availability. If no exact match exists, state that clearly and suggest closest categories/alternatives."*
5. Return `{ reply, recommendedListings }` so the frontend can render clickable product cards inside the chat.

### 3.5 CORS & Production Readiness
- Configure `cors({ origin: env.ALLOWED_ORIGINS.split(','), credentials: true })` so Vercel/production Next.js origins work without CORS errors.
- Expose `GET /health` for uptime checks and zero-downtime deployment verification.
