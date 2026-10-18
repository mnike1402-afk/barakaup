# BarakaUP / FoodGO — REST & Webhook API Reference

**Base URL:** `https://foodgo.uz` (or `http://localhost:3000` in local development)  
**Authentication:** Cookie-based JWT session (`barakaup_session`) or Bearer token header.

---

## 1. System & Observability

### `GET /api/health`
Health check and readiness probe for Docker / Kubernetes / Caddy monitoring.
- **Access:** Public
- **Response (200 OK):**
  ```json
  {
    "status": "ok",
    "service": "barakaup-foodgo-api",
    "timestamp": "2026-10-18T22:00:00.000Z",
    "uptimeSeconds": 1420,
    "latencyMs": 8,
    "database": {
      "status": "connected",
      "latencyMs": 8,
      "migrations": { "appliedCount": 1, "latest": "prisma-push-or-custom" }
    },
    "system": {
      "nodeVersion": "v22.14.0",
      "memoryUsage": { "heapUsedMb": 82, "heapTotalMb": 94, "rssMb": 612 }
    }
  }
  ```
- **Error Response (503 Service Unavailable):** Database connection failed or server degraded.

---

## 2. Authentication & Profile

### `POST /api/auth/register`
Register a new customer or merchant.
- **Body:**
  ```json
  {
    "email": "user@barakaup.uz",
    "password": "Password123!",
    "name": "Anvar Aliyev",
    "phone": "+998901234567",
    "role": "CUSTOMER"
  }
  ```
- **Merchant Fields (if `role: "SELLER"`):**
  `businessName`, `category`, `city`, `district`, `districtCode`, `mahallaId`, `mahallaName`, `address`, `latitude`, `longitude`.
- **Validation:** Bounded coordinates must fall inside active launch zone.

### `POST /api/auth/login`
Authenticate existing user and set `HttpOnly` session cookie.
- **Body:** `{ "email": "...", "password": "..." }`
- **Rate Limit:** 10 requests / min / IP, 5 failed attempts / 15 min / account.

### `POST /api/auth/logout`
Clears session cookie.

### `GET /api/auth/me`
Retrieves currently authenticated session.

---

## 3. Marketplace & Geographic Services

### `GET /api/listings`
Retrieve public active surplus listings with optional filters.
- **Query Params:**
  - `category`: string (Bakery, Restaurant, Cafe, etc.)
  - `district`: string or SOATO code
  - `mahalla`: SOATO code
  - `lat`, `lng`, `radius`: proximity search in meters (PostGIS `ST_DWithin`)
- **Response:** Array of active listings with business profile metadata.

### `GET /api/geo/districts`
List all districts with `isLaunchZone` flag and bounds.

### `GET /api/geo/mahallas`
List mahallas for a specific district.
- **Query Params:** `districtCode=1703401`

### `GET /api/geo/streets`
Autocomplete street names with prefix-first ranking.
- **Query Params:** `q=Navoiy&limit=10`

### `POST /api/geo/lookup`
Reverse-geocodes coordinates to identify district, mahalla, and launch zone eligibility.
- **Body:** `{ "latitude": 40.7825, "longitude": 72.3442 }`

---

## 4. Orders & Checkout

### `POST /api/orders`
Create an order and initiate inventory reservation hold (10-minute hold).
- **Body:**
  ```json
  {
    "businessId": "cmv...",
    "items": [{ "listingId": "cmv...", "quantity": 1 }],
    "paymentMethod": "PAYME"
  }
  ```
- **Response:** Created order with `pickupCode`, `pinCode`, `qrToken`, and payment redirect URL.

### `GET /api/orders/[id]`
Get order details. Protected by customer/seller ownership check.

### `POST /api/orders/[id]/cancel`
Cancel an order before pickup window starts and automatically restore stock.

### `POST /api/orders/[id]/review`
Submit a customer rating (1-5 stars) and review after pickup completion.

---

## 5. Seller Management & Fulfillment

### `GET /api/seller/listings`
Returns all listings for authenticated seller, including inactive and sold out items.

### `POST /api/seller/listings`
Create a new surplus drop.

### `GET / PATCH / DELETE /api/seller/listings/[id]`
Retrieve, update, or soft-delete a listing. IDOR protected.

### `POST /api/seller/listings/repeat-yesterday`
One-tap republication of previous day's items.

### `POST /api/seller/verify-code`
Scan QR code token or enter 4-digit PIN to verify pickup and complete order.
- **Body:** `{ "code": "..." }` or `{ "pinCode": "1234", "orderId": "..." }`
- **Security:** 5 failed PIN attempts triggers atomic lockout (MAX_PIN_ATTEMPTS = 5).

### `GET /api/seller/analytics`
Seller revenue, units saved, kg food rescued, and average rating.

---

## 6. Payment Webhooks

### `POST /api/payments/webhook/payme`
Payme JSON-RPC 2.0 endpoint (**Status: VERIFIED**).
- **Official Documentation:** https://developer.help.paycom.uz/metody-merchant-api
- **Header:** `Authorization: Basic base64("Paycom:" + KEY)`
- **Methods:** `CheckPerformTransaction`, `CreateTransaction`, `PerformTransaction`, `CancelTransaction`, `CheckTransaction`.
- **Currency Unit:** Tiyin (1 UZS = 100 tiyin).

### `POST /api/payments/webhook/click`
Click Prepare and Complete endpoint (**Status: VERIFIED**).
- **Official Documentation:** https://docs.click.uz/click-api/
- **Form / JSON Params:** `click_trans_id`, `service_id`, `merchant_trans_id`, `amount`, `action`, `sign_time`, `sign_string`.
- **Signature Algorithm:** `MD5(click_trans_id + service_id + SECRET_KEY + merchant_trans_id + amount + action + sign_time)`

### `POST /api/payments/webhook/uzum`
Uzum Pay endpoint (**Status: UNVERIFIED** — sandbox verification required; see [docs/PAYMENTS-CHECKLIST.md](file:///c:/Users/Kiot/Documents/barakaUP/docs/PAYMENTS-CHECKLIST.md)).
- **Partner Portal:** https://business.uzum.uz
- **Header:** `X-Signature` HMAC-SHA256 signature verification.

---

## 7. Media & Maintenance

### `POST /api/upload`
Upload image with magic byte verification and WebP optimization.
- **Limit:** 5MB.
- **Form Data:** `file: <binary>`

### `POST /api/cron/release-holds`
Idempotent background job to release expired 10-minute hold reservations.
- **Header:** `Authorization: Bearer <CRON_SECRET>`

### `POST /api/cron/cleanup`
Closes expired listings and marks uncollected orders as `NO_SHOW`.
- **Header:** `Authorization: Bearer <CRON_SECRET>`
