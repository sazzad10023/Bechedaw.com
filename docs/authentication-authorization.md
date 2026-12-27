# Bechedaw.com — Authentication & Authorization Architecture

## 1. Overview
Authentication and authorization follow **Challenge 3**:
- **BetterAuth** (with **MongoDB Adapter** and **JWT Plugin**) runs in the Next.js App Router (`/api/auth/[...all]`) as the Identity & Session Provider.
- **Express.js Backend** verifies BetterAuth-issued JWTs statelessly via **JWKS** (`jose` library) and enforces **Role-Based Access Control (RBAC)**, `sellerStatus` gates, `isBanned` checks, and resource ownership.

---

## 2. End-to-End Auth & Token Flow

```mermaid
sequenceDiagram
    participant C as Next.js Client
    participant BA as Next.js BetterAuth (/api/auth/*)
    participant DB as MongoDB (users, session, jwks)
    participant EX as Express API (/api/v1/*)

    C->>BA: Sign Up / Sign In (email, password, roleIntent)
    BA->>DB: Create/Verify user + account + session
    BA-->>C: HttpOnly Session Cookie

    C->>BA: GET /api/auth/token (or authClient.token())
    BA-->>C: Short-lived signed JWT (EdDSA / RS256)

    C->>EX: API Request + Authorization: Bearer <JWT>
    EX->>BA: Fetch/Cache public keys from GET /api/auth/jwks
    EX->>EX: Verify JWT signature, iss, aud, exp
    EX->>DB: Load fresh user status (role, sellerStatus, isBanned)
    EX->>EX: Run RBAC & ownership middleware
    EX-->>C: 200 OK / 401 / 403
```

---

## 3. BetterAuth Configuration (Next.js Side)
- **Database**: `mongodbAdapter(client.db())` pointing to the shared `MONGODB_URI`.
- **User Collection Mapping**: Map BetterAuth's `user` model to `users` (`modelName: "users"`) or keep `additionalFields` synchronized so both BetterAuth and Mongoose read the same `users` collection.
- **Additional User Fields**:
  - `role`: `"user" | "seller" | "admin"` (default `"user"`, `input: true` for `"user" | "seller"` only — **never allow `"admin"` from public registration!**)
  - `sellerStatus`: `"pending" | "approved" | "rejected" | null` (default `null`; if user registers with `role: "seller"`, server hook forces `sellerStatus = "pending"`)
  - `profileImage`, `phone`, `address`, `businessName`, `businessDescription`, `isBanned` (`default: false`, `input: false`), `wishlist` (`default: []`, `input: false`).
- **Plugins**:
  - `jwt()` — Exposes `/api/auth/jwks` (public keys) and `/api/auth/token` (issues JWTs for Express API calls).
  - Optional Google OAuth (`socialProviders.google`) — defaults new OAuth users to `role: "user"`.
- **Registration Validation Hook**:
  - Password: minimum 6 characters, at least 1 uppercase letter, at least 1 lowercase letter.
  - Reject any client attempt to pass `role: "admin"` or `sellerStatus: "approved"` during signup (`databaseHooks.user.create.before`).

---

## 4. Session Persistence & Refresh Behavior (Deployment Requirement)
- **Requirement**: *"Logged-in users must not be redirected to the login page when refreshing a private route."*
- **Solution**:
  - BetterAuth stores session in an `HttpOnly`, `SameSite=Lax` (or `None; Secure` if cross-domain) cookie.
  - Next.js Middleware (`src/middleware.ts`) checks session cookie presence for fast edge redirects, while Server Components / Auth Context hydrate the full session via `auth.api.getSession()` or `authClient.useSession()` before rendering private routes (showing a loading skeleton instead of prematurely redirecting to `/login`).

---

## 5. Express Backend JWT & RBAC Middleware

### 5.1 `verifyAuth` Middleware
1. Extract `Bearer <token>` from `Authorization` header. Return `401 Unauthorized` if missing.
2. Verify JWT signature and claims (`issuer`, `audience`, `exp`) using `jose`'s `createRemoteJWKSet(new URL(env.BETTER_AUTH_JWKS_URL))` (cached automatically by `jose`).
3. Query `UserModel.findById(payload.sub).select("role sellerStatus isBanned email name")` from MongoDB:
   - Why query DB? If an Admin bans a user, promotes a user, or approves/suspends a seller, the change takes effect **immediately** without waiting for JWT expiration.
4. If user not found → `401`. If `user.isBanned` → `403 Forbidden ("Account is suspended/banned")`.
5. Attach `req.user = { id, email, name, role, sellerStatus }` to the request.

### 5.2 Role & Status Guards
- `requireRole(...allowedRoles)`: Checks `allowedRoles.includes(req.user.role)`. Returns `403` otherwise.
- `requireApprovedSeller`: Requires `req.user.role === "seller"` **AND** `req.user.sellerStatus === "approved"`. Returns `403 Forbidden ("Seller account pending approval")` for pending/rejected sellers.
- **Resource Ownership Checks** (inside service/controller layer):
  - Listings edit/delete: `listing.sellerId.equals(req.user.id)` (unless `req.user.role === "admin"`).
  - Order details / mark delivered / review: `order.buyerId.equals(req.user.id)`.
  - Seller mark shipped: `order.sellerId.equals(req.user.id)`.

---

## 6. Become a Seller (Upgrade Flow)
1. Logged-in `user` visits `/dashboard/user/become-seller` and submits `businessName`, `businessDescription`, and `nidOrDocument`.
2. Express `POST /api/v1/seller-applications` validates no `pending` application already exists for `userId` and creates a `sellerapplications` document (`status: "pending"`).
3. Admin reviews via `PATCH /api/v1/admin/seller-applications/:id`:
   - **Approve**: Updates application (`status: "approved"`, `reviewedBy`, `reviewedAt`), updates `users` (`role: "seller"`, `sellerStatus: "approved"`, `businessName`, `businessDescription`), and creates a `notification`.
   - **Reject**: Updates application (`status: "rejected"`, `rejectionReason`, `reviewedBy`, `reviewedAt`), keeps `users.role === "user"`, and creates a `notification`.
