# ADR-005: Vercel Adaptation — Dual-Runtime Storage, Serverless Rate Limiting, and Lazy Expiration

**Status:** Accepted  
**Date:** 2026-10-18  
**Context:** FoodGO / BarakaUP (Food Surplus Marketplace in Andijan, Uzbekistan)

---

## 1. Context and Problem Statement
BarakaUP was architected to run on a dedicated Docker VPS in Uzbekistan to comply with local data residency legislation [ПРОВЕРИТЬ ЮРИСТОМ]. However, for rapid investor demos, stakeholder previews, and automated testing, the application must deploy seamlessly to Vercel without breaking the production VPS setup.

Vercel introduces distinct serverless constraints:
1. **Ephemeral Filesystem:** Read-only at runtime except for `/tmp`; local uploads in `public/uploads` are lost on function recycling.
2. **Stateless Functions:** In-memory state (such as Maps for rate limiting) is not shared across parallel serverless instances or regions.
3. **Cron Frequency Limits:** On Vercel Hobby (free) tier, crons run at most once every 24 hours. A system that relies solely on 1-minute cron intervals to expire 10-minute cart holds would fail.
4. **Connection Pooling:** Serverless functions exhaust PostgreSQL connection limits rapidly without connection pooling (e.g., PgBouncer / Neon connection pooler), but migrations require direct non-pooled connections.

---

## 2. Decision Drivers
- **Zero Breakage for VPS:** The standard Docker Compose + Caddy + local disk + internal Postgres setup must continue working seamlessly out of the box.
- **Environment-Driven Polymorphism:** Runtime behavior is determined strictly via environment variables (`STORAGE_DRIVER`, `DATABASE_URL`, `DIRECT_URL`, `UPSTASH_REDIS_REST_URL`, `BLOB_READ_WRITE_TOKEN`).
- **Resilient Expiration:** Business correctness must not depend on cron execution frequency.
- **Strict Data Residency Boundary:** Foreign cloud deployment (Vercel, Neon) is explicitly designated for synthetic demo data only [ПРОВЕРИТЬ ЮРИСТОМ].

---

## 3. Architecture Decisions

### A. Dual Database URLs (`DATABASE_URL` + `DIRECT_URL`)
- `DATABASE_URL`: Configured with pooled connection mode (e.g., `pgbouncer=true` or Neon pooled host) for high-concurrency API request handling.
- `DIRECT_URL`: Configured for direct unpooled database access, used exclusively by `prisma migrate deploy` and schema introspection.
- Singleton `PrismaClient` cached on Node global object to prevent connection leaks during serverless hot-reloads.

### B. Storage Abstraction (`StorageProvider`)
- **`LocalStorageProvider`:** Writes to persistent local disk `/app/public/uploads` on VPS / Docker.
- **`VercelBlobStorageProvider`:** Uploads to Vercel Blob cloud storage when `STORAGE_DRIVER="vercel-blob"` or when running on Vercel with `BLOB_READ_WRITE_TOKEN`.
- **`S3StorageProvider`:** S3-compatible driver for MinIO, Cloudflare R2, or AWS S3.
- Magic bytes verification (JPEG/PNG/WebP), EXIF stripping, and WebP compression remain active on all drivers.

### C. Rate Limiting Strategy
- **Production Mode:** Requires Redis (`UPSTASH_REDIS_REST_URL` or `REDIS_URL`). Application fails to start in production if Redis is missing, preventing distributed attack surface across serverless nodes.
- **Demo / Preview Mode:** When running in preview or `DEMO_MODE="true"`, falls back to in-memory sliding window limiter with a loud console warning and flags `/api/health` with `rateLimit: "memory-demo"`.

### D. Lazy Expiration on Read
- Because Vercel Hobby tier crons are limited to once per 24 hours (`0 20 * * *`), expiration correctness is guaranteed lazily:
  1. `/api/listings`: Automatically filters out listings where `pickupEnd <= NOW()`.
  2. `/api/listings/[id]`: Lazily transitions status to `EXPIRED` if `pickupEnd <= NOW()`.
  3. `/api/orders/[id]`: Lazily invokes `releaseExpiredCheckoutHolds()` if `heldUntil <= NOW()` on unpaid orders, releasing stock and transitioning status immediately upon read.

---

## 4. Consequences

### Positive
- Fully reproducible deployments to both Vercel serverless preview and Uzbekistan VPS production.
- Guaranteed inventory accuracy independent of cron schedule frequency.
- Transparent observability in `/api/health` disclosing database status, migration version, and rate limiting driver.

### Compliance Note [ПРОВЕРИТЬ ЮРИСТОМ]
- Deployment on Vercel is strictly for demo with mock merchant data. Production launch with real citizen data must reside on servers in Uzbekistan [ПРОВЕРИТЬ ЮРИСТОМ].
