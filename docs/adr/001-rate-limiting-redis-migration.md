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
