# Bechedaw.com — REST API Design

**Base URL**: `/api/v1` (Express Backend)  
**Auth Header**: `Authorization: Bearer <BetterAuth_JWT>` for all protected routes.  
**Auth Routes**: `/api/auth/*` (Handled by BetterAuth on Next.js App Router).

---

## 1. Public & Marketplace Endpoints

### Categories
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/categories` | Public | List all active categories (`isActive: true`) |
| `GET` | `/categories/:id` | Public | Get single category details |

### Listings (Challenge 2)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/listings` | Public | Search & filter approved listings (`q`, `category`, `minPrice`, `maxPrice`, `condition`, `location`, `sort=price_asc\|price_desc\|newest\|popular`, `page`, `limit`, `featured`) |
| `GET` | `/listings/:id` | Public | Get approved listing details + seller summary + seller rating; increments `views` |
| `GET` | `/reviews/seller/:sellerId` | Public | Get public reviews & average rating for a seller |
| `GET` | `/reviews/featured` | Public | Get recent high-rating testimonials for Home Page |

### AI Shopping Assistant (Challenge 1)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/ai/chat` | Public | Send `{ message, history? }` → returns `{ reply, recommendedListings }` |

---

## 2. Authenticated User (Buyer & Shared) Endpoints

### Profile & Wishlist
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/users/me` | Auth | Get current user's full profile |
| `PATCH` | `/users/me` | Auth | Update `name`, `profileImage`, `phone`, `address` (and `businessName`/`businessDescription` for sellers) |
| `GET` | `/users/wishlist` | Auth | Get populated wishlist listings |
| `POST` | `/users/wishlist/:listingId` | Auth | Toggle listing in `users.wishlist` |

### Seller Application (Become a Seller)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/seller-applications/me` | User | Get current user's latest seller application & status |
| `POST` | `/seller-applications` | User | Submit application (`businessName`, `businessDescription`, `nidOrDocument`) |

### Orders & Payments (Buyer Flow)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/orders` | Auth (not banned) | Create order `{ listingId, shippingAddress }` — **amount fetched from DB** |
| `GET` | `/orders/my-orders` | Auth | List orders placed by `req.user.id` (`page`, `status`) |
| `GET` | `/orders/:id` | Owner (Buyer/Seller) or Admin | Get full order details, timeline, and payment info |
| `PATCH` | `/orders/:id/deliver` | Buyer (owner) | Mark `shipped` order as `delivered` |
| `PATCH` | `/orders/:id/cancel` | Buyer (owner) | Cancel `unpaid` / `pending` order |
| `POST` | `/payments/initiate` | Buyer (owner) | Initiate Stripe Checkout / SSLCommerz session for `orderId` |
| `POST` | `/payments/webhook/stripe` | Gateway (Signed) | Verify Stripe webhook signature & mark order `paid` + `confirmed` |
| `POST` | `/payments/sslcommerz/success` | Gateway Callback | Server-side SSLCommerz validation API check → mark `paid` + `confirmed` |
| `POST` | `/payments/sslcommerz/fail` | Gateway Callback | Record failed payment attempt |
| `POST` | `/payments/sslcommerz/cancel` | Gateway Callback | Handle cancelled payment |
| `GET` | `/payments/my-payments` | Auth | Buyer's payment transaction history |

### Reviews & Notifications
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/reviews` | Buyer (owner) | Submit `{ orderId, rating, comment }` (only if `order.status === "delivered"`, 1 per order) |
| `GET` | `/reviews/my-reviews` | Auth | List reviews written by `req.user.id` |
| `GET` | `/notifications` | Auth | Get current user's notifications |
| `PATCH` | `/notifications/:id/read` | Owner | Mark notification as read |

---

## 3. Approved Seller Endpoints (`role === "seller" && sellerStatus === "approved"`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/seller/listings` | Approved Seller | Get all listings created by this seller (filter by `status`) |
| `POST` | `/seller/listings` | Approved Seller | Create new listing (saved with `status: "pending"`) |
| `PATCH` | `/seller/listings/:id` | Owner (Approved Seller) | Update listing details/images (blocked if confirmed/paid order exists) |
| `DELETE` | `/seller/listings/:id` | Owner (Approved Seller) | Soft-delete listing (`isDeleted: true`) without breaking order history |
| `GET` | `/seller/sales` | Approved Seller | List all orders received for seller's listings |
| `PATCH` | `/seller/orders/:id/ship` | Owner (Seller) | Mark `confirmed` order as `shipped` |
| `PATCH` | `/seller/orders/:id/deliver` | Owner (Seller) | Optional seller delivery confirmation |
| `GET` | `/analytics/seller` | Approved Seller | Aggregation stats: listing counts, orders, revenue, pending shipments, monthly revenue |

---

## 4. User Dashboard Analytics
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/analytics/user` | Auth | Aggregation stats: total orders, total spent, wishlist count, recent orders & reviews |

---

## 5. Admin Endpoints (`role === "admin"`)

### Analytics
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/admin/analytics` | Aggregation pipelines: total users, sellers, listings by status, orders, revenue, popular categories, monthly listing/order trends, seller application trends |

### User & Seller Management
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/admin/users` | List & search users (`q`, `isBanned`, `page`) |
| `GET` | `/admin/users/:id` | Get user details & order history |
| `PATCH` | `/admin/users/:id/ban` | Toggle `isBanned` |
| `PATCH` | `/admin/users/:id/promote` | Promote `user` → `seller` (`sellerStatus: "approved"`) |
| `GET` | `/admin/sellers` | List sellers filtered by `sellerStatus` (`pending \| approved \| rejected`) |
| `GET` | `/admin/seller-applications` | List seller applications (`status`) |
| `PATCH` | `/admin/seller-applications/:id` | Approve or reject seller application (updates user & sends notification) |
| `PATCH` | `/admin/sellers/:id/suspend` | Suspend/ban or reinstate an approved seller |

### Listing, Category, Order, Payment & Review Moderation
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/admin/listings` | Search, filter, sort all platform listings (including `pending`, `rejected`, `sold`) |
| `PATCH` | `/admin/listings/:id/status` | Approve or reject pending listing (notifies seller) |
| `PATCH` | `/admin/listings/:id/feature` | Toggle `isFeatured` |
| `DELETE` | `/admin/listings/:id` | Remove/soft-delete inappropriate listing |
| `POST` | `/admin/categories` | Create category |
| `PATCH` | `/admin/categories/:id` | Update category |
| `DELETE` | `/admin/categories/:id` | Delete category (blocked with `409` if active listings exist) |
| `GET` | `/admin/orders` | Search/filter all orders (`orderId`, `user`, `status`, `paymentStatus`, `date`) |
| `PATCH` | `/admin/orders/:id/refund` | Process refund status on order & payment |
| `GET` | `/admin/transactions` | List all payment transactions & platform revenue |
| `GET` | `/admin/reviews` | List all reviews |
| `DELETE` | `/admin/reviews/:id` | Remove abusive/fraudulent review |

---

## Implemented Additions (Stripe, AI, Wishlist, Notifications)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/orders` | Create order from DB listing price (buyer; blocks own/sold/duplicate active orders) |
| `PATCH` | `/orders/:id/cancel` | Cancel pending unpaid order (buyer owner or admin) |
| `POST` | `/payments/checkout` | Create Stripe Checkout session for an order (503 if Stripe not configured) |
| `GET` | `/payments/verify/:sessionId` | Verify Stripe session server-side and finalize payment idempotently |
| `POST` | `/payments/webhook` | Stripe webhook (raw body, signature verified) for `checkout.session.completed` |
| `GET` | `/payments/my` | Buyer payment history |
| `GET` | `/payments/seller-sales` | Approved seller payment history |
| `POST` | `/ai/chat` | Bechedaw Assistant: Gemini reply grounded in real approved listings, deterministic fallback without a key |
| `GET` | `/users/me/wishlist` | Saved listings (populated) |
| `POST` | `/users/me/wishlist` / `/users/me/wishlist/:listingId` | Add to wishlist (idempotent) |
| `DELETE` | `/users/me/wishlist/:listingId` | Remove from wishlist |
| `GET` | `/notifications` | Own notifications + unread count |
| `PATCH` | `/notifications/:id/read`, `/notifications/read-all` | Mark notification(s) read |
