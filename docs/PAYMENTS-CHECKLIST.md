# Payment Gateways Verification & Sandbox Checklist

This document provides complete instructions for human verification and sandbox testing of Uzbekistan payment provider integrations before live production rollout.

---

## 1. Gateway Status Overview

| Provider | Integration Type | Official Documentation | Status | Production Requirement |
| :--- | :--- | :--- | :--- | :--- |
| **Payme** | JSON-RPC 2.0 Webhook | [Paycom Merchant API Docs](https://developer.help.paycom.uz/metody-merchant-api) | **VERIFIED** | Signed Merchant Agreement + `PAYME_MERCHANT_ID` + `PAYME_KEY` |
| **Click** | Prepare / Complete (HTTP POST) | [Click API Documentation](https://docs.click.uz/click-api/) | **VERIFIED** | Signed Merchant Agreement + `CLICK_MERCHANT_ID` + `CLICK_SERVICE_ID` + `CLICK_SECRET_KEY` |
| **Uzum Pay** | Webhook / Redirect | [Uzum Business Partner Portal](https://business.uzum.uz) | **UNVERIFIED** | Merchant Agreement + Sandbox validation with Uzum partner engineer |
| **CASH** | Native Point-of-Sale | BarakaUP Anti-Fraud Policy | **ACTIVE** | Configurable via Admin PlatformSettings (Threshold: 2 no-shows) |
| **MOCK** | Simulation Gateway | Local Dev Engine | **ACTIVE** | Built-in sandbox for instant preview and demo orders |

---

## 2. Payme Integration (JSON-RPC 2.0)

### Documentation & Credentials
- **Official Docs:** https://developer.help.paycom.uz/metody-merchant-api
- **Sandbox Cabinet:** https://test.paycom.uz
- **Endpoint in BarakaUP:** `POST /api/webhooks/payme`
- **Required Env Variables:**
  ```env
  PAYME_MERCHANT_ID="your_merchant_id"
  PAYME_KEY="your_test_or_prod_secret_key"
  ```

### Key Technical Specifics
- **Currency:** All amounts are transmitted in **tiyin** (`1 UZS = 100 tiyin`).
- **Authentication:** HTTP Basic Auth header: `Authorization: Basic base64("Paycom:" + PAYME_KEY)`.
- **State Machine Methods Handled:**
  1. `CheckPerformTransaction` — validates that order exists and is ready for payment.
  2. `CreateTransaction` — registers atomic transaction record.
  3. `PerformTransaction` — marks order as `PAID`.
  4. `CancelTransaction` — handles refund/cancellation with reason codes.
  5. `CheckTransaction` — returns state of transaction.

### Sandbox Testing Checklist
1. [ ] Log in to `test.paycom.uz` with merchant credentials.
2. [ ] Enter Webhook URL: `https://<YOUR_DOMAIN>/api/webhooks/payme`.
3. [ ] Run automated Paycom merchant test suite (all tests must show green).
4. [ ] Perform a test checkout with a test UZCARD card (`8600...`).
5. [ ] Confirm order transitions from `PENDING` to `PAID` with dual pickup credentials (QR + 4-digit PIN) generated.

---

## 3. Click Evolution Integration (Prepare / Complete)

### Documentation & Credentials
- **Official Docs:** https://docs.click.uz/click-api/
- **Merchant Cabinet:** https://merchant.click.uz
- **Endpoints in BarakaUP:**
  - Prepare: `POST /api/webhooks/click/prepare`
  - Complete: `POST /api/webhooks/click/complete`
- **Required Env Variables:**
  ```env
  CLICK_MERCHANT_ID="your_merchant_id"
  CLICK_SERVICE_ID="your_service_id"
  CLICK_SECRET_KEY="your_secret_key"
  ```

### Signature Verification Algorithm
```
MD5(click_trans_id + service_id + CLICK_SECRET_KEY + merchant_trans_id + amount + action + sign_time)
```
- Action `0`: Prepare stage.
- Action `1`: Complete stage.
- Responses return JSON with `error: 0` for success, or negative error codes on failure.

### Sandbox Testing Checklist
1. [ ] Add BarakaUP webhook URLs in Click Merchant Cabinet under API Settings.
2. [ ] Initiate payment from BarakaUP checkout.
3. [ ] Verify Prepare webhook arrives and returns `error: 0`.
4. [ ] Complete test payment in Click test app.
5. [ ] Verify Complete webhook arrives, payment transaction is upserted, and order status transitions to `PAID`.

---

## 4. Uzum Pay Integration (Action Items for Human Tester)

> [!WARNING]
> **Status: UNVERIFIED**
> Uzum Pay's public specification requires private partner documentation and sandbox keys issued directly by Uzum Bank. Do NOT use in production until verified against a real sandbox environment.

### Steps for Legal & Technical Team:
1. [ ] Contact Uzum Business via https://business.uzum.uz to initiate merchant onboarding for BarakaUP LLC.
2. [ ] Request Uzum Pay Merchant API specification and test sandbox credentials.
3. [ ] Verify the exact webhook signature specification:
   - Header name: Is it `X-Signature`, `Digest`, or HMAC token?
   - Hash algorithm: HMAC-SHA256 vs RSA private/public key.
4. [ ] Test test payment flow using Uzum Bank test app.
5. [ ] Update `src/lib/payments/uzum.ts`:
   - Change `UZUM_ADAPTER_STATUS = 'VERIFIED'`.
6. [ ] Deploy updated build to production VPS.

---

## 5. CASH Anti-Fraud Policy & Offline Mode

- For customer demo and offline pickup in Andijan, the platform supports Cash on Delivery.
- To prevent merchant inventory hold-up and food waste:
  1. New users are restricted to maximum 2 active uncollected cash orders.
  2. Maximum cash order total is capped at 150,000 UZS.
  3. If a customer fails to collect their order within the pickup window, a `NO_SHOW` is recorded.
  4. After **2 no-shows**, cash payment is automatically locked for that customer account; subsequent orders require online prepayment (Payme / Click).
- Thresholds are dynamically manageable by platform admins in `/admin` (Tab: Settings).
