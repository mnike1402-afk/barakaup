# ADR 003: Progressive Web App (PWA) & Telegram Mini App (TMA) Architecture

- **Status:** Accepted
- **Date:** 2026-10-19
- **Deciders:** BarakaUP Core Engineering & Architecture Team
- **Context:** Uzbekistan Mobile E-commerce & Food Surplus Ecosystem

---

## 1. Context and Problem Statement

In the Uzbekistan consumer market, Telegram is the primary digital communication and services super-app with over 25+ million monthly active users. Concurrently, mobile web traffic over 4G/LTE mobile networks experiences intermittent coverage in suburban and bazaar areas of Andijan.

To maximize customer conversion and operational efficiency, BarakaUP requires:
1. **PWA offline resilience:** Customers at cashiers and pickup counters must be able to view their pickup QR passes, PIN codes, and receipt details even if mobile cellular connectivity drops at the moment of collection.
2. **Telegram Mini App (TMA) compatibility:** Seamless single-tap opening from Telegram channels and bots without mandatory separate app store downloads.

---

## 2. Decision

We establish a unified, dual-mode client deployment:

### A. PWA Implementation
1. **Web App Manifest (`public/manifest.json`):**
   - Configured with `display: "standalone"`, `theme_color: "#1E3A2F"`, and orientation locks.
   - Branded specifically for the Andijan surplus food pilot.
2. **Service Worker (`public/sw.js`):**
   - Cache-first strategy for precached static assets (`/`, `/offline`, `/manifest.json`).
   - Stale-while-revalidate for client-side bundle chunks.
   - Dedicated fallback to `/offline` for failed navigation requests.
   - Cached order credentials remain visible in offline mode via local storage hydration.

### B. Telegram Mini App (TMA) Authentication Strategy
1. **Cryptographic Validation (`src/lib/tma.ts`):**
   - Official Telegram HMAC-SHA256 verification algorithm:
     - `secret_key = HMAC_SHA256("WebAppData", BOT_TOKEN)`
     - `hash = HMAC_SHA256(secret_key, data_check_string)`
   - Constant-time string comparison (`crypto.timingSafeEqual`) prevents timing attack vulnerabilities.
   - Strict timestamp expiration check (`auth_date <= 86400 seconds / 24 hours`).
2. **Post-MVP Transition Path:**
   - **MVP:** Web app runs as responsive PWA and is directly embeddable as TMA via `window.Telegram.WebApp`.
   - **Post-MVP:** Dedicated notification bot (`@BarakaUPBot`) for flash deals, order status updates, and 1-tap geo-sharing.

---

## 3. Security Considerations

1. **Bot Token Isolation:**
   - `TELEGRAM_BOT_TOKEN` is strictly held on the server environment and never exposed to the client bundle.
2. **Anti-Replay Protection:**
   - WebApp query parameters older than 24 hours are rejected.
3. **Session Binding:**
   - Once `initData` is validated, a secure, HttpOnly session cookie (`barakaup_session`) is issued conforming to the existing unified authentication system.

---

## 4. Consequences & Trade-Offs

- **Positive:**
  - Zero app store friction; users in Telegram channels can instantly open the menu and reserve bags.
  - Cashier verification never fails due to sudden network loss at restaurant doorways.
  - Consistent codebase: standard Next.js React components serve both mobile browser users, desktop users, and Telegram Mini App webviews.
- **Negative:**
  - Requires maintaining WebApp viewport synchronization (`expand()`) when inside Telegram webviews.
