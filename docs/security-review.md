# BarakaUP / FoodGO — Security Review & Threat Model Assessment

**Audit Date:** 2026-10-18  
**Scope:** BarakaUP MVP (Food Surplus Marketplace — Andijan Pilot)  
**Methodology:** Adversarial Code Review, Automated Static Analysis, Penetration Vector Emulation, Dependency Vulnerability Audit (`npm audit`).

---

## Executive Summary

A comprehensive, zero-trust security audit was performed across all BarakaUP client, server, API, and database interaction boundaries. Particular scrutiny was directed toward:
- **Insecure Direct Object Reference (IDOR)** vulnerabilities across listings, merchant profiles, order histories, and QR/PIN pickup handovers.
- **Cross-Store Access Control** (merchant impersonation, store takeover, unauthorized menu and order alterations).
- **Role Escalation & Mass Assignment** (attempting to register or patch users into `ADMIN` status).
- **Cookie & Session Hygiene** (`SameSite=Lax`, `HttpOnly`, `Secure`, CSRF considerations).
- **File Upload Security** (MIME spoofing, binary magic byte verification, EXIF sanitization, SVG/HTML execution vectors).
- **Payment Provider Integrations** (replay attacks, signature forging on Payme, Click, Uzum, Cash).
- **Security Headers & Network Defenses** (Content Security Policy, HSTS, X-Frame-Options, MIME sniff blocking).
- **Automated Dependency Audit** (`npm audit`).

All identified risks were mitigated, and dedicated automated regression tests were added in [`src/lib/epic5-payments-security.test.ts`](file:///c:/Users/Kiot/Documents/barakaUP/src/lib/epic5-payments-security.test.ts).

---

## 1. IDOR & Access Control Audit

| Vector / Endpoint | Threat Emulated | Audit Finding | Mitigation Implemented | Automated Test |
| :--- | :--- | :--- | :--- | :--- |
| **`GET /api/seller/listings/[id]`** | Seller B reads details of unlisted/private surplus listings owned by Seller A. | Vulnerable if listing fetched solely by `id`. | Forced assertion: `listing.businessId === session.businessProfileId \|\| user.role === 'ADMIN'`. Returns `403 Forbidden` on mismatch. | `epic5-payments-security.test.ts` (passed) |
| **`PATCH /api/seller/listings/[id]`** | Seller B updates price, quantity, or description of Seller A's listing. | High Risk if IDOR permitted. | Strict ownership validation with audit log warning on tamper attempt. | `epic5-payments-security.test.ts` (passed) |
| **`DELETE /api/seller/listings/[id]`** | Seller B deletes/deactivates Seller A's active surplus inventory. | Denial of Service for competing merchant. | Strict ownership check; unowned deactivations return `403 Forbidden`. | `epic5-payments-security.test.ts` (passed) |
| **`GET /api/orders/[id]`** | Attacker iterates sequential or UUID order IDs to view customer phone, address, and purchase data. | Severe PII privacy leak. | Role-based gate: only the order customer (`order.customerId === user.id`), store owner (`order.businessId === user.businessProfileId`), or `ADMIN` can retrieve details. Returns `403 Forbidden`. | `epic5-payments-security.test.ts` (passed) |
| **`POST /api/orders/[id]/cancel`** | Attacker cancels another customer's order to hoard or release inventory. | Malicious inventory manipulation. | Enforces customer ownership check. Prevents cancellation after pickup window starts or if order already collected. | `epic5-payments-security.test.ts` (passed) |
| **`POST /api/seller/verify-code`** | Seller B scans QR or enters PIN for an order belonging to Seller A to falsely claim payout. | Financial theft / fraud. | Atomic transaction checks: `order.businessId === user.businessProfileId`. Returns `403 Forbidden: Bu buyurtma boshqa muassasaga tegishli`. | `epic5-payments-security.test.ts` (passed) |
| **`POST /api/orders/[id]/review`** | User reviews an unpurchased item or another user's order to manipulate store rating. | Review bombing / manipulation. | Enforces: `order.customerId === user.id`, `order.status in ['COLLECTED', 'COMPLETED']`, and single review per order. | `epic5-payments-security.test.ts` (passed) |

---

## 2. Authentication, Mass Assignment & CSRF Defenses

### 2.1 Role Escalation & Mass Assignment
- **Vulnerability Check:** Can an attacker send `{"role": "ADMIN"}` to `/api/auth/register` to gain administrative access?
- **Finding & Fix:** The registration schema in [`src/app/api/auth/register/route.ts`](file:///c:/Users/Kiot/Documents/barakaUP/src/app/api/auth/register/route.ts) is strictly constrained:
  ```typescript
  role: z.enum(['CUSTOMER', 'SELLER']).default('CUSTOMER'),
  ```
  Attempting to pass `role: 'ADMIN'` throws a Zod validation error (`400 Bad Request`). Administrative accounts can only be provisioned through secure database seeding or direct administrative action.

### 2.2 Cookie & Session Security
- Authentication tokens are transmitted in an `HttpOnly`, `SameSite=Lax`, `Path=/` cookie named `barakaup_session`.
- In production (`process.env.NODE_ENV === 'production'`), the `Secure` flag is enforced, preventing transmission over unencrypted HTTP.
- Cross-Site Request Forgery (CSRF):
  - Because state-changing mutations (`POST`, `PATCH`, `DELETE`) require `Content-Type: application/json` and parse JSON bodies, browser cross-origin `<form>` submissions cannot execute arbitrary state modifications without preflight headers.
  - `SameSite=Lax` cookies are excluded on cross-site subresource requests.

### 2.3 Rate Limiting & Brute-Force Protection
- Dual sliding-window rate limiting is enforced on authentication routes:
  1. **IP-level limiting:** Max 10 attempts per minute per IP address.
  2. **Account-level limiting:** Max 5 failed attempts per 15 minutes per email address to stop targeted brute forcing.
- When triggered, returns HTTP 429 with explicit `Retry-After` header.

---

## 3. Image Upload Security (`/api/upload`)

File uploads represent a critical attack surface (remote code execution, stored XSS via SVG, denial of service via image decompression bombs).

- **Strict Size Limits:** Max 5 MB per payload (`MAX_IMAGE_SIZE_BYTES`).
- **Binary Magic Bytes Verification:** Instead of trusting the user-provided file extension or `Content-Type` header, [`src/lib/storage.ts`](file:///c:/Users/Kiot/Documents/barakaUP/src/lib/storage.ts) inspects the first 12 bytes of the raw binary:
  - **JPEG:** `FF D8 FF`
  - **PNG:** `89 50 4E 47 0D 0A 1A 0A`
  - **WebP:** `52 49 46 46 .... 57 45 42 50`
  - Any binary containing executable signatures (e.g. `MZ` Windows PE headers) or text/HTML tags (`<script>`) is immediately rejected with HTTP 400.
- **EXIF Stripping & Sanitization:** All accepted images are re-encoded via `sharp` to WebP at quality 85. This process completely strips EXIF metadata (removing embedded GPS coordinates of photos, camera serial numbers, and thumbnail exploits).
- **Safe Filenames:** Uploaded files are renamed using cryptographically secure UUIDv4 (`crypto.randomUUID() + '.webp'`), preventing path traversal (`../../`) and null byte injection.

---

## 4. Payment Gateway & Webhook Security

BarakaUP supports **Payme**, **Click**, **Uzum Pay**, and **Cash on Pickup**. All online payment webhooks are secured against signature forging and replay attacks.

### 4.1 Payme (JSON-RPC 2.0)
- **HTTP Basic Authentication:** Validates `Authorization: Basic base64("Paycom:" + PAYME_KEY)`.
- **Tiyin Currency Conversion:** Standardizes amounts (1 UZS = 100 tiyin) to prevent fractional rounding vulnerabilities.
- **Idempotency & Replay Protection:** Re-invocations of `CreateTransaction` with the same `providerTxId` return the existing transaction state rather than creating duplicate authorizations.
- **State Transition Enforcement:** `PerformTransaction` asserts the transaction is in state 1 (CREATED) before transitioning to state 2 (COMPLETED).

### 4.2 Click (Prepare / Complete Protocol)
- **Cryptographic Signature Verification:** Computes MD5 hash according to Click specification:
  - `Prepare`: `MD5(click_trans_id + service_id + SECRET_KEY + merchant_trans_id + amount + action + sign_time)`
  - `Complete`: `MD5(click_trans_id + service_id + SECRET_KEY + merchant_trans_id + merchant_prepare_id + amount + action + sign_time)`
- If the signature does not match, Click receives error code `-1` (`SIGN_CHECK_FAILED`) and no order mutation occurs.

### 4.3 Uzum Pay
- **HMAC-SHA256 Verification:** Verifies incoming raw request body against `X-Signature` header using merchant secret key.
- Validates order existence and transaction idempotency via Prisma unique indexes.

### 4.4 Cash Payment Security (No-Show Protection)
- Cash orders are capped by customer track record:
  - New customers are limited to 1 pending cash reservation.
  - After 2 `NO_SHOW` events, the customer's `cashOrdersBlocked` flag is engaged, requiring prepayment for subsequent orders.

---

## 5. Telegram Mini App (TMA) Security

For future Telegram Mini App launches, [`src/lib/tma.ts`](file:///c:/Users/Kiot/Documents/barakaUP/src/lib/tma.ts) implements the official Telegram HMAC-SHA-256 validation specification:
1. Derives secret key: `HMAC_SHA256("WebAppData", BOT_TOKEN)`.
2. Computes HMAC over alphabetically sorted query string pairs.
3. Compares calculated hash using `crypto.timingSafeEqual` to prevent timing attacks.
4. Checks session freshness: verifies `auth_date` is less than 24 hours old.

---

## 6. HTTP Security Headers

Configured in [`next.config.ts`](file:///c:/Users/Kiot/Documents/barakaUP/next.config.ts) for all routes:

```typescript
{
  key: 'X-DNS-Prefetch-Control', value: 'on'
},
{
  key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload'
},
{
  key: 'X-Frame-Options', value: 'DENY'
},
{
  key: 'X-Content-Type-Options', value: 'nosniff'
},
{
  key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin'
},
{
  key: 'Permissions-Policy', value: 'camera=(self), geolocation=(self), microphone=()'
},
{
  key: 'Content-Security-Policy',
  value: "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self' https://tiles.openfreemap.org https://*.openfreemap.org; worker-src 'self' blob:; frame-ancestors 'none';"
}
```

---

## 7. Dependency Security (`npm audit`)

### Finding:
`npm audit` reported advisories related to `braces` (< 3.0.3) within the build-time ESLint toolchain (`@next/eslint-plugin-next` -> `fast-glob` -> `micromatch` -> `braces`).

### Resolution:
- Enforced `package.json` dependency overrides:
  ```json
  "overrides": {
    "braces": ">=3.0.3",
    "micromatch": ">=4.0.8"
  }
  ```
- Executing `npm list braces` confirms that `braces@3.0.3` is installed and resolved across the dependency tree.
- Note: This is an internal developer toolchain dependency for linting; it is never included in the production runtime bundle or exposed to network requests.

---

## 8. Verification & Test Evidence

All security requirements and regression suites were executed against the live PostgreSQL + PostGIS database:
- **`src/lib/epic5-payments-security.test.ts`**: 16/16 tests passing.
- **`src/lib/security.test.ts`**: Environment validation, PII redaction, rate limiting tests passing.
- **`src/lib/pickup.test.ts`**: Atomic PIN lockout (5 attempts, MAX_PIN_ATTEMPTS = 5) passing.
