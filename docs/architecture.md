# BarakaUP / FoodGO — System Architecture & Technical Specifications

**Version:** 0.5.0 (Release-Ready MVP — Andijan Pilot)  
**Author:** BMad Software Engineering Team  
**Scope:** Architecture Spine, Invariants, Spatial Engine, State Machines, Payments & Infrastructure

---

## 1. System Overview & Technology Stack

BarakaUP is a modern, full-stack food surplus marketplace built for high resilience, zero inventory oversell, strict data residency compliance, and rapid offline-first PWA responsiveness.

```
                                  [ Users / Browsers / TMA ]
                                              │
                                              ▼
                             [ Caddy 2 Reverse Proxy (Auto-HTTPS) ]
                                              │
                      ┌───────────────────────┴───────────────────────┐
                      ▼                                               ▼
              [ Next.js 16 Web App ]                          [ Static / Uploads ]
            (App Router, Standalone)                          (/app/public/uploads)
                      │
        ┌─────────────┼─────────────┐
        ▼             ▼             ▼
  [ PostgreSQL ]  [ PostGIS ]  [ Sharp Engine ]
   (Relational)    (Spatial)    (WebP Optimizer)
```

- **Frontend & App Framework:** Next.js 16 (App Router, Turbopack, Standalone Output), React 19, Vanilla CSS + Tailwind tokens. Modern Outfit & Inter typography.
- **Geographic Information System (GIS):** MapLibre GL JS, OpenFreeMap vector tile service (`https://tiles.openfreemap.org`), PostgreSQL 16 + PostGIS 3.4 for spatial containment (`ST_Contains`, `ST_DWithin`, `ST_Point`).
- **Database & Persistence:** PostgreSQL 16 + PostGIS, Prisma ORM 6.4, connection pooling.
- **Image Processing & Storage:** `sharp` v0.35.5 (EXIF metadata stripping, WebP conversion, 1200x1200 max), local persistent volume abstraction with S3 compatibility.
- **Reverse Proxy & TLS:** Caddy 2 with automatic Let's Encrypt / ZeroSSL certificate management.

---

## 2. Core Architectural Invariants

### AD-1: Server-Calculated Pricing
- **Constraint:** All client pricing data is untrusted.
- **Rule:** `discountedPrice = Math.round(originalPrice * (1 - discountPercentage / 100))`.
- **Validation:** `originalPrice >= 1,000 UZS`, `discountPercentage in [30, 50]` (integer).

### AD-2: Atomic Concurrency-Safe Inventory & 10-Minute Hold
- **Constraint:** Zero overselling during simultaneous checkout drops.
- **Rule:** Decrement executed inside `prisma.$transaction`. Upon checkout initiation, inventory is placed on a 10-minute hold reservation (`expiresAt = now + 10m`).
- **Release:** Idempotent background cron worker (`/api/cron/release-holds`) releases uncompleted hold reservations automatically without race conditions.

### AD-3: Deterministic Order Lifecycle State Machine
- **Lifecycle:**
  `CREATED` ➔ `PAID` (or `CONFIRMED` for CASH) ➔ `READY_FOR_PICKUP` ➔ `COMPLETED`.
- **Terminal & Exceptional Branches:** `CANCELLED`, `EXPIRED`, `NO_SHOW`, `DISPUTED`.
- **Verification Rule:** Pickup verification (`QR` or `PIN`) is strictly forbidden unless the order is in `READY_FOR_PICKUP` or `PAID`/`CONFIRMED`.

### AD-4: Spatial Bounded Context & Launch Zone Enforcement
- **Constraint:** Businesses must be physically located within the active pilot launch zone (Andijan pilot).
- **Rule:** Seller registration triggers `ST_Contains(district.geom, ST_SetSRID(ST_Point(lng, lat), 4326))`. Registrations outside `isLaunchZone = true` are rejected with HTTP 400.

### AD-5: Dual QR + 4-Digit PIN Handover Protocol
- **QR Token:** Cryptographically signed HMAC-SHA256 token encoding `{orderId}.{timestamp}.{hmac}`. Decodable by camera scanner (`jsQR`) in the merchant dashboard.
- **4-Digit PIN:** Single-use fallback PIN. Enforces atomic lockout after 5 consecutive failed attempts (`failedPinAttempts = 5`, `MAX_PIN_ATTEMPTS = 5`) to prevent brute forcing.

---

## 3. Database Architecture (PostgreSQL + PostGIS)

```mermaid
erDiagram
    USER ||--o{ BUSINESS_PROFILE : owns
    USER ||--o{ ORDER : places
    USER ||--o{ AUDIT_LOG : generates
    BUSINESS_PROFILE ||--o{ LISTING : publishes
    BUSINESS_PROFILE ||--o{ ORDER : fulfills
    LISTING ||--o{ ORDER_ITEM : contains
    ORDER ||--|{ ORDER_ITEM : includes
    ORDER ||--o| PAYMENT_TRANSACTION : records
    ORDER ||--o| REVIEW : receives
    DISTRICT ||--o{ MAHALLA : divides
```

---

## 4. Payment Architecture

Supported payment methods: **Payme**, **Click**, **Uzum Pay**, and **Cash on Pickup**.

- **Payme:** Full JSON-RPC 2.0 protocol over HTTP Basic Auth (`CheckPerformTransaction`, `CreateTransaction`, `PerformTransaction`, `CancelTransaction`). Tiyin currency normalization (`1 UZS = 100 tiyin`).
- **Click:** Official Prepare & Complete protocol with MD5 signature validation:
  `MD5(click_trans_id + service_id + SECRET_KEY + merchant_trans_id + amount + action + sign_time)`.
- **Uzum Pay:** REST Webhook with HMAC-SHA256 signature verification over the raw JSON payload.
- **Cash on Pickup:** Instant reservation with anti-fraud no-show tracking. New users are restricted to 1 active reservation; 2 consecutive no-shows block cash payment privileges.

---

## 5. Security & Threat Model

- **Zero IDOR:** Strict multi-tenant data isolation on all customer orders, merchant listings, and review creation.
- **Role Escalation Protection:** Public registration permits only `CUSTOMER` and `SELLER`. `ADMIN` role creation is prohibited via public APIs.
- **Session Security:** `HttpOnly`, `SameSite=Lax`, and `Secure` cookies.
- **Image Upload:** Binary magic bytes inspection (rejects executable headers), EXIF metadata stripping, WebP re-encoding.
- **Security Headers:** Strict CSP, HSTS (2 years), X-Frame-Options: DENY, X-Content-Type-Options: nosniff.
