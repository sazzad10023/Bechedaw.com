# Bechedaw.com — Database Design (MongoDB & Mongoose)

## 1. Overview & Collection Strategy
The application uses **MongoDB** with **Mongoose** on the Express backend and **BetterAuth's MongoDB Adapter** on the Next.js auth layer against the **same MongoDB database**.

### Collections Inventory
1. **`users`** — All platform accounts (`admin`, `user`, `seller`), mapped to BetterAuth's `user` model via `additionalFields`.
2. **`categories`** — Product categories managed by Admin.
3. **`listings`** — Pre-owned product listings created by approved sellers.
4. **`orders`** — Purchase orders placed by buyers.
5. **`payments`** — Payment gateway transactions linked to orders.
6. **`reviews`** — Buyer ratings & comments for delivered orders.
7. **`sellerapplications`** — Seller upgrade/registration requests audited by Admin.
8. **`notifications`** *(Recommended addition for missing #7)* — Persistent in-app notifications for listing/seller approvals, orders, and payments.
9. **BetterAuth System Collections** — `session`, `account`, `verification`, `jwks` (managed automatically by BetterAuth).

---

## 2. Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ LISTINGS : "creates (sellerId)"
    USERS ||--o{ ORDERS : "places (buyerId)"
    USERS ||--o{ ORDERS : "fulfills (sellerId)"
    USERS ||--o{ REVIEWS : "writes (reviewerId)"
    USERS ||--o{ REVIEWS : "receives (sellerId)"
    USERS ||--o{ SELLER_APPLICATIONS : "submits (userId)"
    USERS ||--o{ NOTIFICATIONS : "receives (userId)"
    CATEGORIES ||--o{ LISTINGS : "categorizes (categoryId)"
    LISTINGS ||--o{ ORDERS : "purchased in (listingId)"
    LISTINGS ||--o{ REVIEWS : "reviewed in (listingId)"
    ORDERS ||--o{ PAYMENTS : "paid via (orderId)"
    ORDERS ||--o| REVIEWS : "has at most one (orderId)"
```

---

## 3. Collection Schemas & Indexes

### 3.1 `users`
| Field | Type | Constraints / Default | Notes |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | PK | Shared with BetterAuth `user.id` |
| `name` | `String` | Required, trimmed | Display name |
| `email` | `String` | Required, Unique, lowercase | Indexed unique |
| `emailVerified` | `Boolean` | Default `false` | Managed by BetterAuth |
| `image` / `profileImage` | `String` | Optional URL | Avatar URL (sync BetterAuth `image` ↔ `profileImage`) |
| `phone` | `String` | Optional | Contact number |
| `address` | `String` | Optional | Default shipping/pickup address |
| `role` | `String` | Enum: `admin \| user \| seller`, default `user` | RBAC role |
| `sellerStatus` | `String \| null` | Enum: `pending \| approved \| rejected \| null`, default `null` | Relevant when `role === "seller"` |
| `businessName` | `String` | Optional | Seller shop/business name |
| `businessDescription` | `String` | Optional | Seller bio |
| `isBanned` | `Boolean` | Default `false` | Blocks access when `true` |
| `wishlist` | `ObjectId[]` | Ref `Listing`, default `[]` | Saved listings |
| `createdAt`, `updatedAt` | `Date` | Mongoose `timestamps: true` | Audit timestamps |

**Indexes**: `{ email: 1 }` (unique), `{ role: 1, sellerStatus: 1 }`, `{ isBanned: 1 }`.

---

### 3.2 `categories`
| Field | Type | Constraints / Default |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | PK |
| `name` | `String` | Required, Unique, trimmed |
| `description` | `String` | Optional |
| `image` | `String` | Required (category icon/banner URL) |
| `isActive` | `Boolean` | Default `true` |
| `createdAt`, `updatedAt` | `Date` | `timestamps: true` |

**Indexes**: `{ name: 1 }` (unique), `{ isActive: 1 }`.

---

### 3.3 `listings`
| Field | Type | Constraints / Default |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | PK |
| `title` | `String` | Required, trimmed, maxlength 150 |
| `description` | `String` | Required, maxlength 5000 |
| `images` | `String[]` | Required, min 1 image URL |
| `price` | `Number` | Required, min `0` |
| `categoryId` | `ObjectId` | Ref `Category`, Required |
| `condition` | `String` | Enum: `new \| like-new \| used \| refurbished`, Required |
| `location` | `String` | Required, trimmed |
| `sellerId` | `ObjectId` | Ref `User`, Required |
| `status` | `String` | Enum: `pending \| approved \| rejected \| sold`, default `pending` |
| `rejectionReason` | `String` | Optional (admin feedback) |
| `isFeatured` | `Boolean` | Default `false` |
| `isDeleted` | `Boolean` | Default `false` (soft delete preserves historical orders) |
| `views` | `Number` | Default `0`, min `0` |
| `createdAt`, `updatedAt` | `Date` | `timestamps: true` |

**Indexes**:
- Text index: `{ title: "text", description: "text" }` (for Challenge 2 search)
- Compound public browse index: `{ status: 1, isDeleted: 1, categoryId: 1, condition: 1, price: 1 }`
- Featured & sorting indexes: `{ status: 1, isFeatured: 1, createdAt: -1 }`, `{ status: 1, views: -1 }`, `{ sellerId: 1, status: 1 }`

---

### 3.4 `orders`
| Field | Type | Constraints / Default |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | PK |
| `buyerId` | `ObjectId` | Ref `User`, Required |
| `sellerId` | `ObjectId` | Ref `User`, Required |
| `listingId` | `ObjectId` | Ref `Listing`, Required |
| `amount` | `Number` | Required, min `0` (copied from `listing.price` server-side) |
| `status` | `String` | Enum: `pending \| confirmed \| shipped \| delivered \| cancelled \| refunded`, default `pending` |
| `paymentStatus` | `String` | Enum: `unpaid \| paid \| failed \| refunded`, default `unpaid` |
| `shippingAddress` | `Object / String` | Required (`fullName`, `phone`, `addressLine`, `city`, `postalCode`) |
| `statusHistory` | `Array` | Optional `[{ status, changedAt, changedBy }]` for Order Timeline UI |
| `createdAt`, `updatedAt` | `Date` | `timestamps: true` |

**Indexes**: `{ buyerId: 1, createdAt: -1 }`, `{ sellerId: 1, createdAt: -1 }`, `{ listingId: 1 }`, `{ status: 1, paymentStatus: 1 }`.

---

### 3.5 `payments`
| Field | Type | Constraints / Default |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | PK |
| `orderId` | `ObjectId` | Ref `Order`, Required |
| `transactionId` | `String` | Required, Unique |
| `amount` | `Number` | Required, min `0` |
| `method` | `String` | Enum: `stripe \| sslcommerz`, Required |
| `status` | `String` | Enum: `pending \| paid \| failed \| refunded`, default `pending` |
| `gatewayResponse` | `Mixed` | Raw verified gateway payload (sanitized of secrets) |
| `createdAt`, `updatedAt` | `Date` | `timestamps: true` |

**Indexes**: `{ transactionId: 1 }` (unique), `{ orderId: 1 }`, `{ orderId: 1, status: 1 }` (prevents multiple `paid` records via application lock + check).

---

### 3.6 `reviews`
| Field | Type | Constraints / Default |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | PK |
| `orderId` | `ObjectId` | Ref `Order`, Required, Unique (enforces 1 review per order) |
| `reviewerId` | `ObjectId` | Ref `User`, Required |
| `sellerId` | `ObjectId` | Ref `User`, Required |
| `listingId` | `ObjectId` | Ref `Listing`, Required |
| `rating` | `Number` | Required, min `1`, max `5` |
| `comment` | `String` | Required, maxlength 1000 |
| `createdAt`, `updatedAt` | `Date` | `timestamps: true` |

**Indexes**: `{ orderId: 1 }` (unique), `{ sellerId: 1, createdAt: -1 }`, `{ reviewerId: 1 }`.

---

### 3.7 `sellerapplications`
| Field | Type | Constraints / Default |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | PK |
| `userId` | `ObjectId` | Ref `User`, Required |
| `businessName` | `String` | Required, trimmed |
| `businessDescription` | `String` | Required |
| `nidOrDocument` | `String` | Required (uploaded document URL) |
| `status` | `String` | Enum: `pending \| approved \| rejected`, default `pending` |
| `rejectionReason` | `String` | Optional |
| `reviewedBy` | `ObjectId` | Ref `User` (Admin), Optional |
| `reviewedAt` | `Date` | Optional |
| `createdAt`, `updatedAt` | `Date` | `timestamps: true` |

**Indexes**: `{ userId: 1, status: 1 }`, `{ status: 1, createdAt: -1 }`.

---

### 3.8 `notifications` *(Recommended Addition)*
| Field | Type | Constraints / Default |
| :--- | :--- | :--- |
| `_id` | `ObjectId` | PK |
| `userId` | `ObjectId` | Ref `User`, Required |
| `type` | `String` | `listing_status \| seller_application \| order_placed \| payment_success \| system` |
| `title` | `String` | Required |
| `message` | `String` | Required |
| `isRead` | `Boolean` | Default `false` |
| `link` | `String` | Optional deep-link route |
| `createdAt` | `Date` | `timestamps: true` |

**Indexes**: `{ userId: 1, isRead: 1, createdAt: -1 }`.

---

## 4. Data Integrity & Soft-Delete Rules
1. **Listing Deletion with Orders**: Never hard-delete a listing referenced by `orders`. Set `isDeleted: true` so buyer/seller order history, receipts, and reviews remain intact.
2. **Category Deletion Guard**: Before deleting a category, query `listings.countDocuments({ categoryId, isDeleted: false })`; reject with `409 Conflict` if `> 0`.
3. **Duplicate Payment Guard**: Reject payment initiation if `order.paymentStatus === "paid"` or `order.status === "cancelled"`.
4. **Duplicate Review Guard**: Unique index on `reviews.orderId` + service check verifying `order.status === "delivered"` and `order.buyerId === reviewerId`.
