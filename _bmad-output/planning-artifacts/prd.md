---
title: "BarakaUP — Product Requirements Document (PRD)"
status: "final"
version: "1.0.0"
date: "2026-10-17"
author: "BMad Software Team (John - Product Manager, Winston - Architect)"
---

# BarakaUP — Food-Surplus Marketplace for Uzbekistan

## 1. Executive Summary & Vision

**BarakaUP** is a two-sided food-surplus marketplace tailored for Uzbekistan. 
Restaurants, cafes, bakeries, supermarkets, and local shops list safe-to-consume unsold surplus food and Surprise Boxes at **30% to 50% discounts**. Customers discover nearby deals in Tashkent, Samarkand, and other Uzbek cities, reserve and pay through supported payment channels (Click, Payme, or development mock mode), and collect their orders during scheduled pickup windows.

### Core Value Proposition
- **For Customers**: High-quality, safe food from popular restaurants and bakeries at a 30–50% discount, budget-friendly and delicious.
- **For Sellers**: Turn potential food waste into recovered revenue, attract new loyal customers, and build an environmentally responsible brand.
- **For Uzbekistan**: Reduce environmental impact from municipal food waste while boosting community food security.

### Strict Food Safety Policy
- **Absolute Rule**: Never list food that has already been served to customers or left on dining tables.
- Only products that businesses can safely offer under applicable food-safety regulations (fresh surplus bakery items, end-of-day cafe prep, packaged supermarket items close to best-before date, unserved banquet portions safely chilled) are eligible.
- Every listing requires transparent expiration/use-by timestamps, storage instructions, and allergen warnings.

---

## 2. User Roles & Capabilities

### 2.1 Customer
- **Authentication**: Sign up, sign in, sign out, role-aware profile management.
- **Marketplace Browsing**:
  - Filter by City (Tashkent, Samarkand, Bukhara, etc.) and District/Neighborhood (Chilanzar, Mirzo Ulugbek, Yunusabad, etc.).
  - Search by title, business name, or tag.
  - Filter by category (Bakery, Meals, Surprise Box, Groceries, Desserts, Dairy).
  - Filter by discount tier (30% to 50%).
- **Product Details**:
  - Original price vs. discounted price (calculated strictly on server in Uzbek Som - UZS).
  - Discount percentage (30-50%).
  - Pickup window (Start Time - End Time).
  - Available stock / remaining quantity.
  - Seller business profile, address, pickup instructions, contact phone.
  - Allergen information and food safety details.
- **Cart & Checkout**:
  - Add single or multiple quantities of active listings.
  - Prevent adding expired or sold-out items.
  - Select payment method (Click, Payme, or Mock Dev Provider).
  - Complete checkout with real-time stock reservation.
- **Order Management & Collection**:
  - View real-time order status: `pending` -> `confirmed` -> `ready_for_pickup` -> `collected` (or `cancelled`).
  - View unique, tamper-proof 6-character Pickup Code (e.g., `BUP-7X9`).
  - Cancel orders while in `pending` or `confirmed` status before the pickup window starts, automatically restoring inventory.
  - Order history with complete itemized receipt and seller contact.

### 2.2 Seller (Merchant / Business Owner)
- **Onboarding & Business Profile**:
  - Register seller account and create Business Profile (business name, category, phone, city, district, street address, operating hours, bio/logo).
- **Inventory & Listing Management**:
  - Create regular surplus listings and "Surprise Box" bundles.
  - Set original price, discount percentage (30% - 50%), quantity, pickup window (`pickupStart`, `pickupEnd`), expiration time, allergen list, and dietary tags (Halal, Vegetarian, etc.).
  - Edit active listings or deactivate them.
  - Automated sold-out status when inventory hits 0.
- **Order Fulfillment**:
  - Real-time incoming orders dashboard with sound/badge cues.
  - Advance orders from `pending` -> `confirmed` -> `ready_for_pickup`.
  - Pickup Verification: Seller inputs or scans the customer's Pickup Code; system verifies validity, transitions status to `collected`, and records timestamp.
  - Rejection / prevention: A collected order can never be collected twice.
- **Sales Analytics**:
  - Total revenue recovered (in UZS), total surplus meals rescued, orders completed vs. cancelled, active inventory count.

### 2.3 Administrator
- **Admin Dashboard**:
  - Platform overview: Total platform GMV, active listings, registered businesses, total meals saved, orders processed.
  - Moderation: View, approve, or suspend fraudulent or non-compliant listings.
  - Seller Management: Review merchant profiles and verify credentials.
  - Order auditing: Trace any order lifecycle, pickup code verification audit log, and dispute resolution.

---

## 3. Core Functional Requirements (FR)

- **FR-1 [Pricing Engine]**:
  - All monetary amounts stored as integer UZS minor units (e.g., 25,000 UZS).
  - Server validates original price > 0 and discount percentage between 30% and 50%.
  - Server calculates `discountedPrice = Math.round(originalPrice * (1 - discountPercentage / 100))`.
  - Client-submitted prices are discarded and recalculations are verified on the backend.
- **FR-2 [Concurrency-Safe Inventory]**:
  - Database transactions guarantee `inventory.quantity >= order.quantity` at checkout.
  - Atomic decrement ensures no overselling occurs under parallel traffic.
  - If quantity reaches 0, listing status automatically updates to `SOLD_OUT`.
  - Cancellations atomically restore listing quantity and flip status back to `ACTIVE` if previously sold out.
- **FR-3 [Order State Machine]**:
  - Transitions:
    - `PENDING` -> `CONFIRMED` -> `READY_FOR_PICKUP` -> `COLLECTED`
    - `PENDING` / `CONFIRMED` -> `CANCELLED` (Customer or Seller)
    - `READY_FOR_PICKUP` / `PENDING` -> `EXPIRED` (System cron or end of pickup window)
  - Invalid transitions are strictly rejected by the backend state machine.
- **FR-4 [Pickup Verification]**:
  - Pickup codes generated using cryptographically random alphanumeric string (format: `BUP-XXXX`).
  - Code verification verifies order ID, seller ID, and status == `READY_FOR_PICKUP`.
  - Atomically marks order as `COLLECTED` and records `collectedAt` timestamp.
- **FR-5 [Surprise Box Support]**:
  - Special listing type `SURPRISE_BOX` containing varied daily surplus items.
  - Mandates explicit allergen warnings, general category description (e.g. "Mix of fresh croissants, sourdough loaves, and pastries"), and minimum guaranteed retail value.
- **FR-6 [Payment Abstraction Layer]**:
  - Unified interface: `createPaymentIntent()`, `verifyPayment()`, `refundPayment()`.
  - Provider adapters:
    - `MockPaymentProvider` (development mode with instant simulated success or failure).
    - `ClickPaymentProvider` (stubs for Click Merchant API).
    - `PaymePaymentProvider` (stubs for Payme Merchant API).

---

## 4. Non-Functional Requirements (NFR)

- **Security**:
  - Role-based authorization on all routes and server actions.
  - Passwords hashed using bcrypt/argon2.
  - HttpOnly secure cookies for session tokens.
  - No client-side price tampering or authorization bypass.
- **Performance**:
  - Fast page loads with server components and optimized relational indexing.
  - Paginated queries for listings and order histories.
- **Data Integrity**:
  - Strict foreign keys and cascading delete protections.
  - Relational transactions for order placement and cancellations.
- **Localization & UX**:
  - Formatted currency in Uzbek Som (`UZS` / `so'm`).
  - Uzbek geographic taxonomy (Tashkent districts: Chilanzar, Yunusabad, Mirabad, Mirzo Ulugbek, Yakkasaray, Shaykhontokhur, Yashnabad, Uchtepa, Almazar, Sergeli).
  - High accessibility, mobile-first responsive layout.
