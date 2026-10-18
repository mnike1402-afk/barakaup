---
title: "BarakaUP — Architecture Spine & System Design"
status: "final"
version: "1.0.0"
date: "2026-10-17"
author: "BMad Software Team (Winston - System Architect)"
---

# BarakaUP — Technical Architecture & Invariants Spine

## 1. System Paradigm & Bounded Contexts

BarakaUP is designed as a modular, type-safe Next.js full-stack application using the App Router, Prisma ORM, and Tailwind CSS.

### Invariants & Architectural Decisions (AD)
- **AD-1 [Server-Calculated Pricing]**:
  - `Binds`: All listing creation, cart updates, and order placement.
  - `Prevents`: Client-side price manipulation or invalid discount exploits.
  - `Rule`: Original price is validated >= 1,000 UZS. Discount percentage must be integer in `[30, 50]`. `discountedPrice` is calculated using `Math.round(originalPrice * (1 - discountPercentage / 100))`.
- **AD-2 [Atomic Concurrency-Safe Inventory]**:
  - `Binds`: `createOrder` and `cancelOrder` mutations.
  - `Prevents`: Overselling stock during high-traffic pickup drops.
  - `Rule`: Every stock alteration executes inside `prisma.$transaction`. An order check validates `listing.quantity >= requestedQuantity` and conditionally decrements. If `newQuantity === 0`, status becomes `SOLD_OUT`.
- **AD-3 [Deterministic Order State Transitions]**:
  - `Binds`: Order lifecycle state machine.
  - `Prevents`: Skipping fulfillment steps or claiming orders multiple times.
  - `Rule`:
    - `PENDING` -> `CONFIRMED` -> `READY_FOR_PICKUP` -> `COLLECTED`
    - `CANCELLED` permitted only from `PENDING` or `CONFIRMED`.
    - Verification of pickup code is only permitted when order status is `READY_FOR_PICKUP`.
- **AD-4 [Dual-Mode Database Portability]**:
  - `Binds`: Database connection and ORM setup.
  - `Rule`: Prisma schema designed with standard relational types and indexes. Local development and automated tests run seamlessly on SQLite (`file:./dev.db`), while production configurations connect to PostgreSQL via `DATABASE_URL=postgresql://...`.
- **AD-5 [Payment Abstraction Layer]**:
  - `Binds`: Checkout flow and payment processing.
  - `Rule`: `PaymentProvider` interface decoupling marketplace logic from third-party PSPs (Click, Payme, and Local Mock). Payment records store provider name, external transaction ID, and status (`PENDING`, `COMPLETED`, `FAILED`, `REFUNDED`).

---

## 2. Relational Data Schema

```prisma
// High-level Entity Relationship Outline
User {
  id: String (cuid/uuid)
  email: String (unique)
  name: String
  phone: String
  role: Enum (CUSTOMER | SELLER | ADMIN)
  passwordHash: String
  createdAt: DateTime
  businessProfile: BusinessProfile?
  orders: Order[]
}

BusinessProfile {
  id: String
  userId: String (unique FK -> User)
  businessName: String
  category: String // Bakery, Cafe, Restaurant, Supermarket, Pastry
  city: String // Tashkent, Samarkand, etc.
  district: String // Chilanzar, Yunusabad, etc.
  address: String
  phone: String
  bio: String?
  bannerImage: String?
  isVerified: Boolean
  listings: Listing[]
}

Listing {
  id: String
  businessId: String (FK -> BusinessProfile)
  title: String
  description: String
  listingType: Enum (STANDARD | SURPRISE_BOX)
  category: String
  originalPrice: Int // in UZS
  discountPercentage: Int // 30 - 50%
  discountedPrice: Int // in UZS
  quantity: Int
  pickupStart: DateTime
  pickupEnd: DateTime
  expiryDate: DateTime
  allergens: String?
  dietaryTags: String? // Halal, Vegetarian, Vegan, etc.
  imageUrl: String?
  status: Enum (ACTIVE | SOLD_OUT | EXPIRED | INACTIVE)
  orderItems: OrderItem[]
}

Order {
  id: String
  orderNumber: String (unique e.g. BUP-2026-0001)
  customerId: String (FK -> User)
  businessId: String (FK -> BusinessProfile)
  totalOriginal: Int
  totalDiscounted: Int
  status: Enum (PENDING | CONFIRMED | READY_FOR_PICKUP | COLLECTED | CANCELLED | EXPIRED)
  pickupCode: String (unique e.g. BUP-8K2)
  pickupStart: DateTime
  pickupEnd: DateTime
  paymentMethod: String // CLICK | PAYME | MOCK
  paymentStatus: Enum (PENDING | PAID | REFUNDED | FAILED)
  collectedAt: DateTime?
  cancelledAt: DateTime?
  cancellationReason: String?
  orderItems: OrderItem[]
  paymentTransaction: PaymentTransaction?
}

OrderItem {
  id: String
  orderId: String (FK -> Order)
  listingId: String (FK -> Listing)
  title: String
  quantity: Int
  pricePerUnit: Int // in UZS
  totalPrice: Int // in UZS
}

PaymentTransaction {
  id: String
  orderId: String (unique FK -> Order)
  provider: String
  providerTxId: String
  amount: Int
  status: String
  createdAt: DateTime
}
```

---

## 3. Security & Access Control

- **Session Management**: Secure HttpOnly cookies containing signed JWT sessions with user ID, email, role, and business ID.
- **Role Guards**:
  - `requireCustomer()`: Enforces logged-in customer role.
  - `requireSeller()`: Enforces logged-in seller role and resolves business profile.
  - `requireAdmin()`: Restricts access strictly to platform administrators.
- **Cross-Tenant Isolation**:
  - Sellers can only view, mutate, or verify orders directed to their own `businessId`.
  - Customers can only query their own orders.
  - Tamper attempts return HTTP 403 Forbidden.

---

## 4. UI/UX Component System

- **Design Tokens**:
  - Primary: Emerald / Forest Fresh Green (`#059669` / `#10B981` / `#047857`).
  - Warm neutral backgrounds (`#F9FAFB` / `#F3F4F6` / `#FFFFFF`).
  - Dark slate for high-contrast typography (`#0F172A`, `#334155`).
  - Accent Badges for discount levels (e.g. `30% OFF`, `40% OFF`, `50% OFF` in vibrant badges).
- **Key Modules**:
  - Navigation bar with role-aware profile menu, cart count badge, location switcher.
  - Marketplace grid with instant category filter, neighborhood selector, and search bar.
  - Listing Card with pickup countdown timer, discount tag, and business details.
  - Seller Order Kanban / Table with quick transition buttons (`Confirm`, `Ready for Pickup`, `Verify Code`).
  - Admin Panel with platform metrics, listing moderation switch, and user accounts table.
