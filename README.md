# FoodGO / BarakaUP — Food Surplus Marketplace for Uzbekistan 🇺🇿

**FoodGO (BarakaUP)** is a full-stack, production-engineered food-surplus marketplace tailored for Uzbekistan, with pilot deployment in **Andijan (Andijon viloyati)**.

Bakeries (nonvoyxonalar), cafes, restaurants, plov centers, and supermarkets sell safe-to-consume, unserved surplus food and **Surprise Boxes** at **30% to 50% discounts**. Customers discover nearby deals across districts and mahallas, reserve meals, pay online or with Cash on Delivery (under policy limits), and pick up their food at scheduled pickup windows using cryptographic **HMAC QR tokens** or a **4-digit verbal PIN**.

---

## ⚡ 5-Minute Setup from Scratch

Follow these steps to run the complete environment locally with PostgreSQL + PostGIS in under 5 minutes:

### 1. Prerequisites
- **Node.js**: `v20.x` or `v22+` (with npm)
- **Docker & Docker Compose**: installed and running

### 2. Clone and Install Dependencies
```bash
git clone https://github.com/mnike1402-afk/barakaup.git
cd barakaup
npm install
```

### 3. Configure Environment Variables
```bash
cp .env.example .env
```
*(The default `.env.example` comes pre-configured with localhost PostgreSQL connection, test keys, and mock payment gateway enabled).*

### 4. Start PostGIS Database Container
```bash
docker compose up -d
```
*Spins up PostgreSQL 16 with the PostGIS 3.4 spatial extension on port `5432` with an automated healthcheck.*

### 5. Apply Migrations & Seed Demo Data
```bash
# Run PostGIS database migrations
npx prisma migrate deploy

# Seed realistic Andijan venues, surplus drops, and demo accounts
npm run db:seed
```

### 6. Verify Zero Migration Drift
```bash
npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --exit-code
```

### 7. Run Test Suites & Start Dev Server
```bash
# Run Vitest test suites (concurrency, atomic inventory, pickup security, state machine)
npm test

# Launch Next.js dev server
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

## 🔑 Demo Seed Accounts

All demo accounts share the password: **`Password123!`**

| Role | Email | Password | Details |
|---|---|---|---|
| **Customer** | `customer@barakaup.uz` | `Password123!` | Sample consumer with active pickup orders |
| **Seller 1** | `seller@andijon-non.uz` | `Password123!` | Andijon Tandir Nonvoyxonasi (Andijon shahar) |
| **Seller 2** | `seller@bobur-plov.uz` | `Password123!` | Bobur Milliy Taomlar & Choyxona (Asaka tumani) |
| **Seller 3** | `seller@vodiysweets.uz` | `Password123!` | Vodiy Shirinliklari Bakery (Andijon shahar) |
| **Seller 4** | `seller@makro-andijon.uz` | `Password123!` | Makro Supermarket Surplus (Andijon shahar) |
| **Admin** | `admin@barakaup.uz` | `Password123!` | Platform Administrator & Moderation Console |

> 💡 **Quick Login Tip**: The `/login` page includes **1-Click Demo Buttons** that instantly fill credentials for Customer, Seller, and Admin.

---

## 🏗️ Architecture & Core Invariants

1. **PostgreSQL + PostGIS as the Single Database**:
   - Geodata stored as PostGIS geometries (`Point`, `MultiPolygon`, `MultiLineString` in `EPSG:4326`).
   - Spatial indexing using GiST indexes for millisecond point-in-polygon and `ST_DWithin` radius searches.
   - All spatial calculations are executed inside PostGIS; client-side mapping uses MapLibre GL JS.

2. **Atomic Inventory Concurrency (Zero Overselling Guarantee)**:
   - Decrement executes inside transaction using single SQL query:
     ```sql
     UPDATE "Listing"
     SET quantity = quantity - $qty,
         status = CASE WHEN (quantity - $qty) = 0 THEN 'SOLD_OUT' ELSE status END
     WHERE id = $id AND quantity >= $qty AND status = 'ACTIVE'
     RETURNING id, quantity, status;
     ```
   - Cancellation atomically updates Order status conditional on `status IN ('PENDING', 'CONFIRMED')` and restores inventory quantity without reactivating expired or admin-suspended items.

3. **Pickup Verification Security (QR + PIN)**:
   - **QR Code**: Cryptographically signed HMAC SHA-256 token (`<orderId>.<expiresAt>.<signature>`) verified in constant time (`crypto.timingSafeEqual`).
   - **4-Digit Verbal PIN**: Customer can read a 4-digit code verbally. Parallel brute-force attempts are throttled by an atomic `failedPinAttempts` SQL counter, locking out access after 5 attempts.

4. **Rate Limiting & Proxy Protection**:
   - In-memory sliding window rate limiter tracking both client IP and user account identifier.
   - `TRUST_PROXY="true"` configuration prevents `X-Forwarded-For` IP spoofing unless deployed behind a verified gateway.
   - Architectural migration path to Redis documented in `docs/adr/001-rate-limiting-redis-migration.md`.

5. **PII Masking Logger**:
   - Structured JSON logging stripping passwords, session tokens, phone numbers (`+998*********`), and emails (`u***@domain.com`) from both structured objects and free-form error texts.

6. **Payment Gateways & Sandbox Policy**:
   - **Payme**: VERIFIED JSON-RPC 2.0 integration ([Documentation](https://developer.help.paycom.uz/metody-merchant-api)).
   - **Click**: VERIFIED Prepare / Complete integration ([Documentation](https://docs.click.uz/click-api/)).
   - **Uzum Pay**: **UNVERIFIED** (Requires merchant agreement and private sandbox verification by team; see [docs/PAYMENTS-CHECKLIST.md](file:///c:/Users/Kiot/Documents/barakaUP/docs/PAYMENTS-CHECKLIST.md)).
   - **CASH / MOCK**: Active for demo mode and customer pickup in Andijan (strict anti-fraud limits: max 2 uncollected orders, locked after 2 no-shows).

---

## 🧪 Automated Testing Commands

```bash
# Run all unit, concurrency, security, and workflow tests
npm test

# Run ESLint check
npm run lint

# Run TypeScript typecheck
npm run typecheck

# Run production Next.js build
npm run build
```

---

## 📄 License
MIT License. Built for the BarakaUP / FoodGO initiative in Uzbekistan.
