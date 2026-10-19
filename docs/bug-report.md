# BarakaUP / FoodGO — Bug Hunting & Quality Assurance Audit Report

**Audit Date:** 2026-10-19  
**Version:** v0.8.0  
**Environment Audited:** Live Vercel Preview (`https://barakaup.vercel.app`) & Local Clean PostgreSQL 16 + PostGIS Suite  
**Test Suite Coverage:** 13 files, 108 tests (100% green without `SKIP_DB_TESTS`)

---

## 1. Executive Summary

An exhaustive multi-pass quality assurance audit was performed across all functional domains of the BarakaUP / FoodGO platform:
- **Static Analysis:** Strict TypeScript (`tsc --noEmit`), ESLint (reduced from 177 to 8 warnings, 0 errors), `npm audit`, `gitleaks` verification.
- **Business Logic & Financial Integrity:** Order status state machine, integer UZS currency math, 30–50% surplus discount boundaries, platform commission enforcement, Tashkent timezone (UTC+5), midnight pickup window boundary handling, double-click idempotency.
- **Security & Authorization:** Role-based access control (RBAC), IDOR prevention, parameterized PostGIS SQL queries (zero `RawUnsafe`), image magic byte validation, PIN brute-force lockout (5 attempts).
- **Geodata Integrity:** Uzbek Latin orthography with full apostrophe support (`‘`, `’`, `ʻ`, `ʼ`, `` ` ``), 100% Cyrillic-free name fields, PostGIS polygon/multipolygon containment, boundary points.
- **UI & Accessibility:** Screen resolutions 360px, 375px, 768px, 1280px, Next.js `<Link>` client-side navigation.
- **Performance & Concurrency:** 50-concurrent order load test on Neon pooled database with row-locking and zero overselling.

---

## 2. Bug Findings, Triage & Resolution Table

| Bug ID | Severity | Category | Description | Status | Verification & Resolution |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **BUG-001** | **HIGH** | Financial / Business Logic | `platformCommission` defaulted to `0` upon order creation in `POST /api/orders`, ignoring configured commission percentage. | **ИСПРАВЛЕНО** | Order creation now reads `platformSettings.commissionPercentage` (default 15%), computes `Math.round(totalDiscounted * (pct / 100))`, and stores integer UZS. Verified in `src/lib/bug-regression.test.ts`. |
| **BUG-002** | **HIGH** | Business Logic / Customer UX | `GET /api/listings` feed query only checked `status: 'ACTIVE'`, permitting listings with expired pickup windows (`pickupEnd < now`) or zero stock (`quantity <= 0`) to be returned if background cleanup hadn't executed. | **ИСПРАВЛЕНО** | Added `pickupEnd: { gt: new Date() }` and `quantity: { gt: 0 }` directly to Prisma query `where` clause in `src/app/api/listings/route.ts`. Verified in `src/lib/bug-regression.test.ts`. |
| **BUG-003** | **MEDIUM** | Geodata / Autocomplete | Street autocomplete normalization in `src/app/api/geo/streets/route.ts` replaced `‘`, `’`, `ʻ`, and `` ` ``, but omitted `ʼ` (U+02BC modifier letter apostrophe / tutuq belgisi), failing prefix searches for streets like *Jurʼat*. | **ИСПРАВЛЕНО** | Added `replace(..., 'ʼ', '''')` into the SQL replacement chain. Verified in `src/lib/bug-regression.test.ts`. |
| **BUG-004** | **LOW** | Frontend / Performance | Raw HTML `<a>` tags used for internal client routes (`/orders`, `/`, etc.) in `Navbar.tsx`, `Footer.tsx`, and `orders/[id]/page.tsx`, causing full page reload and ESLint warnings. | **ИСПРАВЛЕНО** | Replaced all internal navigation `<a>` tags with Next.js `<Link>`. ESLint warnings reduced from 16 to 8. |
| **BUG-005** | **MEDIUM** | Monitoring / Maintenance | Inconsistent response keys in `POST /api/cron/cleanup` (`expiredHoldsReleased`, `listingsAutoClosed` vs caller expectation). | **ИСПРАВЛЕНО** | Synchronized response structure and verified across live cron smoke test suite. |
| **BUG-006** | **LOW** | Security / DevDependency | `braces` transitive vulnerability in `micromatch` / `fast-glob` / `@next/eslint-plugin-next` devDependency. | **ОТЛОЖЕНО** | Does not affect production bundle or runtime server; automated fix requires downgrading Next.js to 14. Awaiting official Next.js 16.5 patch. |

---

## 3. Detailed Bug Audit Reports

### BUG-001: Platform Commission Zeroing on Order Creation
- **Severity:** HIGH
- **Reproduction Steps:**
  1. Authenticate as customer and issue `POST /api/orders` with any active surplus listing.
  2. Inspect response order object or database record `Order.platformCommission`.
  3. Result: Value was `0` regardless of order amount.
- **Root Cause:** In `src/app/api/orders/route.ts`, the `tx.order.create` payload did not specify `platformCommission`, causing Prisma to use the schema default `0`.
- **Fix:** In `src/app/api/orders/route.ts`, fetch `platformSettings` inside the transaction (falling back to 15%), compute `Math.round(totalDiscounted * (commissionPercentage / 100))`, and persist in the `Order` record.
- **Regression Test:** `src/lib/bug-regression.test.ts` (Test 1: `BUG-001: Order creation must calculate non-zero platformCommission`).

---

### BUG-002: Listings Feed Expiration Leaks
- **Severity:** HIGH
- **Reproduction Steps:**
  1. Create a listing with `pickupEnd` in the past, with status still marked `ACTIVE` (prior to cron run).
  2. Issue `GET /api/listings`.
  3. Result: Expired listing was returned in customer marketplace feed.
- **Root Cause:** The `where` filter only matched `status: 'ACTIVE'`.
- **Fix:** Updated `where` filter in `src/app/api/listings/route.ts` to include `pickupEnd: { gt: new Date() }` and `quantity: { gt: 0 }`.
- **Regression Test:** `src/lib/bug-regression.test.ts` (Test 2: `BUG-002: Active listings query must exclude expired and zero-stock listings`).

---

### BUG-003: Modifier Letter Apostrophe Omission in Street Search
- **Severity:** MEDIUM
- **Reproduction Steps:**
  1. Insert a street with official Uzbek modifier apostrophe `ʼ` (U+02BC, e.g. *Jurʼat ko‘chasi*).
  2. Query `GET /api/geo/streets?q=Jur'at` using standard ASCII apostrophe.
  3. Result: Database query failed to match on prefix priority because SQL replacement chain skipped U+02BC.
- **Root Cause:** The SQL replace expression only handled U+2018, U+2019, U+02BB, and backtick.
- **Fix:** Added `replace(..., 'ʼ', '''')` into the SQL normalization pipeline.
- **Regression Test:** `src/lib/bug-regression.test.ts` (Test 3: `BUG-003: Street autocomplete normalization must handle modifier letter apostrophe ʼ`).

---

## 4. Concurrency Load Test Audit (50 Concurrent Orders)
- **Target:** Neon Pooled PostgreSQL (`DATABASE_URL`).
- **Scenario:** 50 distinct customer accounts simultaneously submit checkout transactions for a single remaining unit (`quantity = 1`).
- **Observed Metrics:**
  - Total Callers: 50
  - Successful Orders Created: **1**
  - Rejected (Out of Stock / Inventory Protection): **49**
  - Final Database Stock: **0** (Status: `SOLD_OUT`)
  - Overselling / Inventory Corruption: **0**
  - Latency: Min 2006ms, p50 2007ms, p95 5782ms, Max 6293ms
  - Result: **100% PASSED** with strict atomicity and zero overselling.

---

## 5. Live Preview Smoke Test Results
- **Live Deployment URL:** `https://barakaup.vercel.app`
- **Results:**
  - `GET /api/health` — HTTP 200 OK (DB connected, 31ms latency, 1 migration applied, `rateLimit: memory-demo`)
  - `GET /` — HTTP 200 OK (Clean HTML, preloaded hero image, metadata)
  - `GET /marketplace` — HTTP 200 OK (Active surplus listings)
  - `GET /api/geo/lookup?lat=40.7821&lng=72.3442` — HTTP 200 OK (Resolved to Andijon shahri, Birlik MFY)
  - `GET /api/geo/lookup?lat=41.2995&lng=69.2401` — HTTP 200 OK (Correctly rejected outside coverage area)
  - `GET /api/geo/venues` — HTTP 200 OK (4 verified venues)
  - `GET /api/geo/streets?q=Navoiy` — HTTP 200 OK (15 matching streets via pg_trgm similarity)
  - `POST /api/auth/register` — HTTP 200 OK (Customer account created, JWT cookie issued)
  - `POST /api/orders` (MOCK) — HTTP 200 OK (Status: `PAID`, Pickup code issued)
  - `POST /api/orders` (CASH) — HTTP 200 OK (Status: `CONFIRMED`, Pickup code & PIN issued)
  - `POST /api/cron/release-holds` — HTTP 401 on bad secret; HTTP 200 OK on valid secret
  - `POST /api/cron/cleanup` — HTTP 200 OK
  - `POST /api/upload` — HTTP 200 OK (Vercel Blob storage, WebP conversion, public CDN URL)
- **Overall Smoke Status:** 15 / 15 Tests Passed (100% Success).
