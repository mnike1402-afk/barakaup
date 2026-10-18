# ADR 001: Rate Limiting Architecture — In-Memory for MVP and Redis Migration Plan

- **Status:** Accepted
- **Date:** 2026-10-19
- **Deciders:** BMAD Architect, Lead Developer, Security Team

## Context
FoodGO (BarakaUP) requires rate limiting across public entry points:
- `/api/auth/login`: prevents brute force credential stuffing against IP and account.
- `/api/auth/register`: prevents automated bot registration floods.
- `/api/orders`: prevents order spam and inventory exhaustion attempts.
- `/api/seller/orders/verify-pickup`: prevents PIN brute force attacks.

For MVP deployment on a single container / instance, in-memory sliding window rate limiting is implemented with zero external infrastructure overhead and microsecond latency.

## Decision
1. **MVP Phase (Current):**
   - Use in-memory sliding window tracker (`src/lib/rate-limit.ts`) keyed by client IP and account identifier.
   - Guard against `X-Forwarded-For` header spoofing via `TRUST_PROXY` configuration: only trust proxy headers if `TRUST_PROXY=true`.
   - Automatic cleanup of stale window entries every 5 minutes to prevent memory leaks.
2. **Horizontal Scaling Phase (Post-MVP Backlog):**
   - Migrate to Redis (Upstash Redis or self-hosted Redis container).
   - Use atomic sliding window via Redis sorted sets (`ZADD`, `ZREMRANGEBYSCORE`, `ZCARD`) or token bucket.
   - Share rate limit state across multiple Next.js serverless / edge / container instances.

## Consequences
- **Positive:** No external Redis dependency required for local developer setup and initial pilot launch in Andijan. Zero network latency for rate limit checks.
- **Trade-off:** Rate limits reset on server process restart and are per-instance in multi-replica deployments. Acceptable for single-instance pilot MVP.

## Account Lockout Denial-of-Service (DoS) Risks & Mitigations

### The Risk
When rate limiting is enforced per account identifier (e.g., target email), a malicious actor knowing a user's email address could deliberately send 5 failed login attempts to lock out the legitimate user from logging in for the duration of the rate-limit window.

### Implemented & Planned Mitigations
1. **Short Sliding Window (5 Minutes)**:
   - Account lockout is temporary (sliding window of 5 minutes), never a permanent account freeze or database-level lock.
2. **Prior IP Rate Limiting Gate**:
   - The IP rate limit (5 attempts/min) executes *before* the account rate limit check. A single attacker cannot rapidly flood requests across multiple accounts without their IP being throttled first.
3. **Password Reset Bypass**:
   - Legitimate users locked out by an attacker can immediately regain access through the password reset email flow or magic SMS link (Telegram bot), bypassing the login attempt rate limit.
4. **Post-MVP Backlog (Epic 5)**:
   - Introduce CAPTCHA challenges (Cloudflare Turnstile) after 3 failed attempts instead of an immediate hard 429 block.
   - Progressive exponential backoff delay (1s, 2s, 4s, 8s) per account rather than complete denial.

---

## Backlog Tasks for Epic 4 (Business Logic & FSM)

1. **Unified Order Status Finite State Machine (FSM)**:
   - Standardize all order statuses to the canonical specification:
     `CREATED` ➔ `PAID` ➔ `READY_FOR_PICKUP` ➔ `COLLECTED`
     along with terminal / exception states:
     `CANCELLED`, `NO_SHOW`, `DISPUTED`, `EXPIRED`.
   - Align legacy `PENDING` and `CONFIRMED` statuses into this unified schema across Prisma models, API routes, and UI trackers.
2. **Paid Order Cancellation & Automated Refund Policy**:
   - Customer cancellation before merchant preparation window: trigger payment gateway refund (reverse transaction in Click/Payme/Uzum) and restore inventory atomically.
   - Merchant cancellation: 100% full automatic refund to customer + notification via SMS/Telegram.
   - Cash on Delivery (CASH) cancellation: zero monetary movement, but auto-increment user's `noShowCount` if uncollected past the pickup window. Two no-shows permanently disables Cash payments for that account.

