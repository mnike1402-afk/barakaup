# BarakaUP — Food Surplus Marketplace for Uzbekistan 🇺🇿

**BarakaUP** is a full-stack, production-minded food-surplus marketplace tailored for Uzbekistan. 
Restaurants, cafes, bakeries, and supermarkets sell safe-to-consume unserved surplus food and **Surprise Boxes** at **30% to 50% discounts**. Customers discover nearby drops across Tashkent and other Uzbek regions, reserve deals, pay online (Click, Payme, or Mock Dev Gateway), and collect their orders at scheduled pickup times using tamper-proof **Pickup Codes**.

---

## 🌟 Key Features

1. **Mandated 30%–50% Surplus Discounts**:
   - Server-calculated pricing in integer Uzbek Som (`UZS` / `so'm`).
   - Client-submitted prices are discarded and recalculations verified on the backend.
   - Transparent savings displayed on all cards and itemized receipts.

2. **Strict Food Safety Policy**:
   - Strictly fresh commercial kitchen surplus.
   - **Never table scraps or food that has been served to dining customers**.
   - Transparent allergen warnings, dietary tags (Halal, Vegetarian, Vegan), and use-by timestamps.

3. **Surprise Box Bundles**:
   - Bundles of daily surplus items (e.g. assorted croissants, breads, pastries) at up to 50% discount with mandatory allergen disclosures.

4. **Concurrency-Safe Atomic Inventory**:
   - Database transactions (`prisma.$transaction`) ensure zero overselling under high concurrency.
   - Real-time stock decrement on checkout; listings auto-update to `SOLD_OUT` at 0 stock.
   - Eligible order cancellations atomically restore inventory and flip status back to `ACTIVE`.

5. **Deterministic Order State Machine**:
   - `PENDING` ➔ `CONFIRMED` ➔ `READY_FOR_PICKUP` ➔ `COLLECTED` (or `CANCELLED` / `EXPIRED`).
   - Generates unique cryptographically random 6-character Pickup Codes (e.g. `BUP-7M4Q`).
   - **Single-Collection Guarantee**: Once collected, an order can never be collected again.

6. **Payment Abstraction Layer**:
   - Unified interface supporting **Click Uzbekistan**, **Payme Uzbekistan**, and **Development Mock Gateway**.
   - No payment secrets or card numbers stored on server.

7. **Multi-Role Portal (RBAC)**:
   - **Customer**: Browse deals, filter by district, persistent cart, checkout, view pickup codes, cancel eligible orders.
   - **Seller**: Manage surplus drops, create Surprise Boxes, order fulfillment Kanban, customer pickup code verification desk, revenue analytics.
   - **Admin**: Platform GMV and rescued meals KPI overview, listing moderation with audit logging, users & merchants directory.

---

## 🛠️ Technology Stack

- **Framework**: [Next.js](https://nextjs.org) (App Router, Server Actions & API Routes, TypeScript)
- **Styling**: Tailwind CSS with custom emerald & warm stone palette
- **ORM & Database**: [Prisma](https://www.prisma.io) with dual support:
  - **SQLite** (`file:./dev.db`) for zero-dependency local development and automated testing out of the box.
  - **PostgreSQL** (`prisma/schema.postgresql.prisma`) for production deployments with `DATABASE_URL`.
- **Validation**: [Zod](https://zod.dev)
- **Authentication**: Signed JWT session cookies (`HttpOnly`, `SameSite=Lax`) & `bcryptjs` password hashing.
- **Testing**: [Vitest](https://vitest.dev) for unit, integration, and E2E workflow testing.
- **Icons**: [Lucide React](https://lucide.dev)

---

## 🚀 Quickstart & Installation

### 1. Prerequisites
- Node.js `v18.x` or `v20.x` or `v22+`
- npm `v9+` or `v10+`

### 2. Install Dependencies
```bash
npm install
```

### 3. Setup Database & Seed Demo Data
```bash
# Push schema to SQLite dev database
npm run db:push

# Seed realistic businesses, surplus items, and accounts
npm run db:seed
```

### 4. Run Development Server
```bash
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

## 🔑 Demo Seed Accounts

All demo accounts share the password: **`Password123!`**

| Role | Email | Password | Details |
|---|---|---|---|
| **Customer** | `customer@barakaup.uz` | `Password123!` | Sample consumer with active pickup orders |
| **Seller 1** | `seller@safia.uz` | `Password123!` | Safia Bakery & Cafe (Mirabad District) |
| **Seller 2** | `seller@breadly.uz` | `Password123!` | Breadly Artisan Bakery (Yakkasaray District) |
| **Seller 3** | `seller@chustiy.uz` | `Password123!` | Chustiy Osh & Milliy Taomlar (Chilanzar District) |
| **Seller 4** | `seller@korzinka.uz` | `Password123!` | Korzinka Supermarket Surplus (Mirzo Ulugbek) |
| **Admin** | `admin@barakaup.uz` | `Password123!` | Platform Administrator Console |

> 💡 **Quick Login Tip**: The `/login` page has **1-Click Demo Buttons** that instantly pre-fill Customer, Seller, and Admin credentials.

---

## 🧪 Automated Testing

Run the Vitest test suites covering pricing validation, inventory concurrency, pickup codes, order state transitions, and full E2E acceptance criteria:

```bash
# Run Vitest test suite
npm test
```

### Live HTTP Verification Script
Run the automated end-to-end integration check against the running server (`http://localhost:3000`):
```bash
npx tsx scripts/verify-api.ts
```

### Actual Test Results
```
 ✓ src/lib/pricing.test.ts (6 tests)
 ✓ src/lib/order-state.test.ts (6 tests)
 ✓ src/lib/pickup.test.ts (4 tests)
 ✓ src/lib/inventory.test.ts (4 tests)
 ✓ src/lib/e2e-workflow.test.ts (4 tests)

 Test Files  5 passed (5)
      Tests  24 passed (24)
   Start at  15:57:59
   Duration  598ms
```

---

## 🗺️ Project Structure

```
barakaUP/
├── _bmad-output/
│   └── planning-artifacts/
│       ├── prd.md                    # Product Requirements Document
│       ├── architecture.md           # Architecture Spine & Invariants
│       └── implementation-plan.md    # Acceptance criteria checklist
├── prisma/
│   ├── schema.prisma                 # SQLite relational schema
│   ├── schema.postgresql.prisma      # PostgreSQL production schema reference
│   └── seed.ts                       # Realistic Uzbek seed data generator
├── scripts/
│   └── verify-api.ts                 # Live HTTP integration test script
├── src/
│   ├── app/
│   │   ├── api/                      # 18 REST endpoints (auth, listings, orders, seller, admin)
│   │   ├── marketplace/              # Customer discovery & filtering catalog
│   │   ├── listing/[id]/             # Product details & food safety pledge
│   │   ├── checkout/                 # Shopping cart & payment provider selection
│   │   ├── orders/                   # Customer order history & pickup codes
│   │   ├── orders/[id]/              # Order status tracker & pickup code display
│   │   ├── seller/                   # Seller overview, orders Kanban & inventory
│   │   ├── admin/                    # Admin statistics & moderation console
│   │   ├── login/ & register/        # Authentication views
│   │   ├── globals.css               # Design system tokens & Tailwind CSS
│   │   └── layout.tsx                # App layout with Navbar & Footer
│   ├── components/
│   │   ├── Navbar.tsx                # Navigation with city/district selector
│   │   └── Footer.tsx                # Food safety charter & regional links
│   ├── context/
│   │   ├── AuthContext.tsx           # Authentication session state
│   │   └── CartContext.tsx           # Persistent shopping cart state
│   └── lib/
│       ├── auth.ts                   # JWT tokens & role guards
│       ├── pricing.ts                # 30-50% discount engine & UZS minor units
│       ├── inventory.ts              # Concurrency-safe atomic reservations
│       ├── order-state.ts            # State machine & transition rules
│       ├── pickup.ts                 # Unique pickup code generation & validation
│       └── payments/                 # Click, Payme, and Mock provider adapters
├── .env.example                      # Configuration template
├── vitest.config.ts                  # Test configuration
└── package.json
```

---

## 💳 Payment Providers & External Services

| Provider | Purpose | Status in Local Dev | Production Setup Required |
|---|---|---|---|
| **Development Mock Gateway** | Testing & local validation | Active by default | Zero credentials needed |
| **Click Merchant API** | Uzbekistan card payments | Mock mode active | Set `CLICK_MERCHANT_ID`, `CLICK_SERVICE_ID`, `CLICK_SECRET_KEY` |
| **Payme Merchant API** | Uzbekistan card payments | Mock mode active | Set `PAYME_MERCHANT_ID`, `PAYME_SECRET_KEY` |
| **PostgreSQL** | Production Database | Running SQLite locally | Set `DATABASE_URL="postgresql://..."` in `.env` and run `npx prisma db push` |

---

## 📋 Acceptance Criteria Verification Matrix

| # | Acceptance Requirement | Implemented | Automated Test Coverage |
|---|---|:---:|---|
| 1 | Customer registration and sign in | ✅ | `src/lib/e2e-workflow.test.ts` & `src/lib/auth.ts` |
| 2 | Seller business profile creation | ✅ | `src/lib/e2e-workflow.test.ts` & `/api/auth/register` |
| 3 | Seller publishes listing with 30–50% discount | ✅ | `src/lib/pricing.test.ts` & `src/lib/e2e-workflow.test.ts` |
| 4 | Customer discovers listing with correct price | ✅ | `src/lib/e2e-workflow.test.ts` & `/api/listings` |
| 5 | Customer places an order | ✅ | `src/lib/e2e-workflow.test.ts` & `/api/orders` |
| 6 | Concurrency-safe inventory decrement without overselling | ✅ | `src/lib/inventory.test.ts` |
| 7 | Seller confirms order and marks ready for pickup | ✅ | `src/lib/order-state.test.ts` & `/api/seller/orders` |
| 8 | Customer sees real-time order status | ✅ | `src/app/orders/[id]/page.tsx` |
| 9 | Seller verifies pickup code | ✅ | `src/lib/pickup.test.ts` & `src/lib/e2e-workflow.test.ts` |
| 10 | Collected order cannot be collected twice | ✅ | `src/lib/order-state.test.ts` & `scripts/verify-api.ts` |
| 11 | Eligible cancellations restore inventory | ✅ | `src/lib/inventory.test.ts` & `src/lib/e2e-workflow.test.ts` |
| 12 | Customer private order isolation (cannot view others) | ✅ | `src/lib/e2e-workflow.test.ts` & `/api/orders/[id]` |
| 13 | Customers cannot access seller or admin functions | ✅ | `src/lib/auth.ts` role guards (`requireSeller`, `requireAdmin`) |
| 14 | Responsive UI across mobile and desktop | ✅ | Tailwind mobile-first responsive layouts |
| 15 | Installed and started with documented commands | ✅ | Complete scripts in `package.json` |

---

## 📄 License
MIT License. Built for the BarakaUP initiative in Uzbekistan.
