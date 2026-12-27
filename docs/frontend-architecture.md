# Bechedaw.com — Frontend Architecture (Next.js App Router)

## 1. Tech Stack & Design System
- **Framework**: Next.js 16 (App Router) + TypeScript
- **Styling & UI**: Tailwind CSS v4 + **shadcn/ui** + Lucide Icons
- **Animations**: Framer Motion (`motion/react`) for smooth hero/section reveals and card hover states (restrained, no clutter)
- **Auth**: BetterAuth client (`better-auth/react`) + server helpers
- **Charts (Dashboards)**: Recharts (via shadcn/ui Chart components) for monthly revenue, order trends, and category breakdowns
- **Notifications**: `sonner` (toast notifications) + header notification bell

---

## 2. Folder Structure (`Bechedaw client/bechedaw.com/src/`)

```text
src/
├── app/
│   ├── (public)/                      # Public layout with Navbar & Footer
│   │   ├── layout.tsx
│   │   ├── page.tsx                   # Home Page (Hero, Featured, How It Works, Categories, Why Us, Testimonials, CTA)
│   │   ├── listings/
│   │   │   ├── page.tsx               # Browse Listings (Search, Filter, Sort, Pagination)
│   │   │   └── [id]/page.tsx          # Listing Details + Buy Now + Wishlist
│   │   ├── categories/
│   │   │   ├── page.tsx               # All Categories
│   │   │   └── [id]/page.tsx          # Category-filtered Listings
│   │   ├── about/page.tsx             # About Us
│   │   ├── contact/page.tsx           # Contact Page
│   │   └── terms/page.tsx             # Terms & Privacy
│   ├── (auth)/                        # Auth routes (clean centered layout)
│   │   ├── login/page.tsx
│   │   └── register/page.tsx          # Role selection: Buy (user) or Sell (seller)
│   ├── checkout/[listingId]/page.tsx  # Protected Checkout & Payment initiation
│   ├── payment/
│   │   ├── success/page.tsx           # Payment success confirmation
│   │   └── fail/page.tsx              # Payment failure/retry
│   ├── dashboard/                     # Protected Dashboard Layout (Sidebar + Header + Profile)
│   │   ├── layout.tsx                 # Auth guard + responsive sidebar + role-based nav
│   │   ├── user/
│   │   │   ├── page.tsx               # User Overview
│   │   │   ├── orders/
│   │   │   │   ├── page.tsx           # My Orders
│   │   │   │   └── [id]/page.tsx      # Order Details (Timeline, Deliver, Review, Receipt)
│   │   │   ├── wishlist/page.tsx      # Saved Listings
│   │   │   ├── reviews/page.tsx       # My Reviews
│   │   │   ├── become-seller/page.tsx # Seller Application Form / Status
│   │   │   └── profile/page.tsx       # Profile Management
│   │   ├── seller/
│   │   │   ├── page.tsx               # Seller Overview (or Pending/Rejected Status Gate)
│   │   │   ├── listings/
│   │   │   │   ├── page.tsx           # My Listings
│   │   │   │   ├── create/page.tsx    # Create Listing
│   │   │   │   └── [id]/edit/page.tsx # Edit Listing
│   │   │   ├── sales/page.tsx         # My Sales (Ship / Deliver)
│   │   │   ├── purchases/page.tsx     # Seller as Buyer (My Purchases)
│   │   │   └── profile/page.tsx       # Seller Business & Personal Profile
│   │   └── admin/
│   │       ├── page.tsx               # Admin Overview (Aggregation Charts & KPIs)
│   │       ├── users/page.tsx         # Manage Users (Search, Ban, Promote)
│   │       ├── sellers/page.tsx       # Manage Sellers & Applications
│   │       ├── listings/page.tsx      # Manage & Moderate Listings
│   │       ├── categories/page.tsx    # Category CRUD
│   │       ├── orders/page.tsx        # Manage Orders & Refunds
│   │       ├── transactions/page.tsx  # Payment Transactions & Revenue
│   │       └── reviews/page.tsx       # Moderate Reviews
│   ├── api/auth/[...all]/route.ts     # BetterAuth Next.js Route Handler
│   ├── unauthorized/page.tsx          # Custom 403 Unauthorized Page
│   ├── not-found.tsx                  # Custom 404 Page
│   ├── layout.tsx                     # Root Layout (Fonts, Theme, Toaster, AI Assistant Widget)
│   └── globals.css
├── components/
│   ├── ui/                            # shadcn/ui primitives (Button, Card, Table, Dialog, Skeleton, Badge...)
│   ├── layout/
│   │   ├── Navbar.tsx                 # Logo, nav links, search bar, auth buttons / profile dropdown, mobile drawer
│   │   ├── Footer.tsx                 # Logo, quick links, X (new logo) & social links, newsletter UI
│   │   └── DashboardShell.tsx         # Responsive sidebar, header, notification bell, user menu
│   ├── listings/
│   │   ├── ListingCard.tsx            # Equal-height/width card with image, title, price, category, condition, location
│   │   ├── ListingCardSkeleton.tsx
│   │   └── ListingFilters.tsx         # Search, category, price range, condition, location, sort
│   ├── ai/
│   │   └── BechedawAssistant.tsx      # Floating / drawer conversational AI shopping assistant
│   ├── dashboard/
│   │   ├── StatCard.tsx
│   │   ├── RevenueChart.tsx
│   │   └── ConfirmDialog.tsx          # Confirmation modal for delete/cancel/ban actions
│   └── shared/
│       └── EmptyState.tsx
├── lib/
│   ├── auth.ts                        # Server-side BetterAuth instance (MongoDB adapter + jwt plugin)
│   ├── auth-client.ts                 # Client-side BetterAuth hooks + token()
│   ├── api-client.ts                  # Typed fetch wrapper attaching BetterAuth JWT to Express calls
│   └── utils.ts                       # cn(), currency formatting (BDT), date helpers
├── types/
│   └── index.ts                       # Shared TS interfaces (User, Listing, Order, Category, Review, Analytics)
└── middleware.ts                      # Edge route protection (checks session cookie without breaking SSR refresh)
```

---

## 3. Key Frontend Architectural Rules
1. **Equal Card Dimensions**: All `ListingCard` and category cards use fixed aspect-ratio image containers (`aspect-[4/3]`) and flex-column layouts (`h-full`) so grid rows align uniformly.
2. **Route Protection & Refresh Persistence**:
   - `middleware.ts` checks for the BetterAuth session cookie on `/dashboard/*` and `/checkout/*`.
   - `dashboard/layout.tsx` and role layouts (`/dashboard/admin/*`, `/dashboard/seller/*`) verify the session & role via BetterAuth. While session is loading on client hydration, render a skeleton instead of redirecting—preventing false redirects to `/login` on page refresh.
   - Wrong-role access (e.g., `user` visiting `/dashboard/admin`) redirects to `/unauthorized`.
   - Pending sellers visiting `/dashboard/seller` see a dedicated **Application Pending / Rejected** status view and cannot access listing creation routes.
3. **API Communication**: Client components and Server Actions/Components call Express via `apiClient`, which fetches a fresh/cached JWT via `authClient.token()` and sends `Authorization: Bearer <token>`.
4. **Loading & Error States**: Every data-fetching view implements `loading.tsx` or skeleton loaders, empty states, and `sonner` toast feedback for mutations.
